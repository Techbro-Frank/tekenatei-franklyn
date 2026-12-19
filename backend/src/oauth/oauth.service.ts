import { HttpException, Inject, Injectable } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { and, asc, count, desc, eq, gt, lt, notExists } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { oauthClients, oauthCodes, oauthTokens, users } from '../db/schema.js';

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
const token = (prefix: string) => `${prefix}_${randomBytes(32).toString('base64url')}`;
const HOUR = 3_600_000;
const ACCESS_TTL = HOUR;
const REFRESH_TTL = 60 * 24 * HOUR;
const CODE_TTL = 5 * 60_000;
const MAX_CLIENTS = 100;

/** An error in the shape OAuth clients expect: {error, error_description}. */
export class OAuthError extends HttpException {
  constructor(error: string, description: string, status = 400) {
    super({ error, error_description: description }, status);
  }
}

/** Where approved apps may send the owner back to: Claude, plus localhost for testing. */
function allowedRedirect(uri: string) {
  let url: URL;
  try {
    url = new URL(uri);
  } catch {
    return false;
  }
  const extra = (process.env.OAUTH_REDIRECT_HOSTS ?? '').split(',').map((h) => h.trim()).filter(Boolean);
  if (url.protocol === 'http:') return url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:') return false;
  return ['claude.ai', 'claude.com', ...extra].some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
}

export interface AuthorizeParams {
  response_type?: string;
  client_id?: string;
  redirect_uri?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  state?: string;
}

/**
 * A small OAuth 2.1 server (authorization code + PKCE, dynamic client
 * registration, refresh-token rotation) so Claude can connect to The Office as
 * a custom connector. The owner approves each app on the website.
 */
@Injectable()
export class OAuthService {
  constructor(@Inject(DB) private readonly db: Database) {}

  async register(body: { client_name?: unknown; redirect_uris?: unknown }) {
    const uris = body.redirect_uris;
    if (!Array.isArray(uris) || !uris.length || uris.length > 5 || !uris.every((u) => typeof u === 'string' && u.length < 500))
      throw new OAuthError('invalid_redirect_uri', 'Give one to five redirect_uris.');
    if (!uris.every((u: string) => allowedRedirect(u))) throw new OAuthError('invalid_redirect_uri', 'Only Claude (claude.ai / claude.com) can connect to this server.');
    const name = typeof body.client_name === 'string' && body.client_name.trim() ? body.client_name.trim().slice(0, 100) : 'MCP client';

    // Tidy up registrations that were never approved, and cap the total.
    await this.db
      .delete(oauthClients)
      .where(and(lt(oauthClients.createdAt, new Date(Date.now() - 24 * HOUR)), notExists(this.db.select().from(oauthTokens).where(eq(oauthTokens.clientId, oauthClients.id)))));
    const [{ n }] = await this.db.select({ n: count() }).from(oauthClients);
    if (n >= MAX_CLIENTS) throw new OAuthError('temporarily_unavailable', 'Too many apps are registered. Remove some in Settings.', 429);

    const id = `mcp_${randomBytes(16).toString('base64url')}`;
    await this.db.insert(oauthClients).values({ id, name, redirectUris: uris as string[] });
    return {
      client_id: id,
      client_name: name,
      redirect_uris: uris,
      token_endpoint_auth_method: 'none',
      grant_types: ['authorization_code', 'refresh_token'],
      response_types: ['code'],
      client_id_issued_at: Math.floor(Date.now() / 1000),
    };
  }

  /** Checks an authorization request and returns the app's name. */
  async check(p: AuthorizeParams) {
    if (!p.client_id) throw new OAuthError('invalid_request', 'client_id is missing.');
    const [client] = await this.db.select().from(oauthClients).where(eq(oauthClients.id, p.client_id));
    if (!client) throw new OAuthError('invalid_client', 'This app is not registered. Try connecting again from Claude.');
    if (!p.redirect_uri || !client.redirectUris.includes(p.redirect_uri)) throw new OAuthError('invalid_request', 'redirect_uri does not match the registered app.');
    if (p.response_type !== 'code') throw new OAuthError('unsupported_response_type', 'Only response_type=code is supported.');
    if (!p.code_challenge || p.code_challenge_method !== 'S256') throw new OAuthError('invalid_request', 'PKCE with S256 is required.');
    return { name: client.name, redirectHost: new URL(p.redirect_uri).host };
  }

  /** The owner said yes: issue a one-time code and say where to send the browser. */
  async approve(userId: string, p: AuthorizeParams) {
    await this.check(p);
    const code = token('code');
    await this.db.insert(oauthCodes).values({
      codeHash: sha256(code),
      clientId: p.client_id!,
      userId,
      redirectUri: p.redirect_uri!,
      codeChallenge: p.code_challenge!,
      expiresAt: new Date(Date.now() + CODE_TTL),
    });
    const url = new URL(p.redirect_uri!);
    url.searchParams.set('code', code);
    if (p.state) url.searchParams.set('state', p.state);
    return { redirect: url.toString() };
  }

  private async issue(clientId: string, userId: string, existingId?: string) {
    const access = token('tfa');
    const refresh = token('tfr');
    const values = {
      accessHash: sha256(access),
      refreshHash: sha256(refresh),
      accessExpiresAt: new Date(Date.now() + ACCESS_TTL),
      refreshExpiresAt: new Date(Date.now() + REFRESH_TTL),
    };
    if (existingId) await this.db.update(oauthTokens).set(values).where(eq(oauthTokens.id, existingId));
    else await this.db.insert(oauthTokens).values({ clientId, userId, ...values });
    return { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TTL / 1000, refresh_token: refresh };
  }

  async token(body: Record<string, unknown>) {
    const str = (k: string) => (typeof body[k] === 'string' ? (body[k] as string) : undefined);
    const grant = str('grant_type');
    const clientId = str('client_id');
    if (grant === 'authorization_code') {
      const code = str('code');
      const verifier = str('code_verifier');
      if (!code || !verifier) throw new OAuthError('invalid_request', 'code and code_verifier are required.');
      const [row] = await this.db.delete(oauthCodes).where(eq(oauthCodes.codeHash, sha256(code))).returning();
      if (!row || row.expiresAt < new Date()) throw new OAuthError('invalid_grant', 'The code is invalid or has expired.');
      if ((clientId && clientId !== row.clientId) || (str('redirect_uri') && str('redirect_uri') !== row.redirectUri))
        throw new OAuthError('invalid_grant', 'The code was issued to a different app.');
      if (createHash('sha256').update(verifier).digest('base64url') !== row.codeChallenge) throw new OAuthError('invalid_grant', 'PKCE verification failed.');
      return this.issue(row.clientId, row.userId);
    }
    if (grant === 'refresh_token') {
      const refresh = str('refresh_token');
      if (!refresh) throw new OAuthError('invalid_request', 'refresh_token is required.');
      const [row] = await this.db.select().from(oauthTokens).where(eq(oauthTokens.refreshHash, sha256(refresh)));
      if (!row || row.refreshExpiresAt < new Date() || (clientId && clientId !== row.clientId)) throw new OAuthError('invalid_grant', 'The refresh token is invalid or has expired.');
      return this.issue(row.clientId, row.userId, row.id);
    }
    throw new OAuthError('unsupported_grant_type', 'Use authorization_code or refresh_token.');
  }

  /** The owner behind a valid access token, or null. */
  async userForAccessToken(access: string) {
    const [row] = await this.db
      .select({ user: users, tokenId: oauthTokens.id, lastUsedAt: oauthTokens.lastUsedAt })
      .from(oauthTokens)
      .innerJoin(users, eq(users.id, oauthTokens.userId))
      .where(and(eq(oauthTokens.accessHash, sha256(access)), gt(oauthTokens.accessExpiresAt, new Date())));
    if (!row) return null;
    if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 5 * 60_000)
      await this.db.update(oauthTokens).set({ lastUsedAt: new Date() }).where(eq(oauthTokens.id, row.tokenId));
    return { id: row.user.id, email: row.user.email, name: row.user.name, sessionId: `oauth:${row.tokenId}` };
  }

  /** Connected apps, for Settings. */
  connections() {
    return this.db
      .select({ id: oauthTokens.id, app: oauthClients.name, createdAt: oauthTokens.createdAt, lastUsedAt: oauthTokens.lastUsedAt })
      .from(oauthTokens)
      .innerJoin(oauthClients, eq(oauthClients.id, oauthTokens.clientId))
      .where(gt(oauthTokens.refreshExpiresAt, new Date()))
      .orderBy(desc(oauthTokens.lastUsedAt), asc(oauthTokens.createdAt));
  }

  async revoke(id: string) {
    await this.db.delete(oauthTokens).where(eq(oauthTokens.id, id));
  }
}
