import { Body, Controller, Delete, ForbiddenException, Get, Header, HttpCode, Param, ParseUUIDPipe, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { SessionGuard, type AuthedRequest } from '../auth/session.guard.js';
import { type AuthorizeParams, OAuthService } from './oauth.service.js';

/** This API's public address, e.g. https://api.tekenateifranklyn.tech. */
export function baseUrl(req: Request) {
  if (process.env.API_URL) return process.env.API_URL.replace(/\/$/, '');
  const proto = (req.headers['x-forwarded-proto'] as string | undefined)?.split(',')[0] ?? req.protocol;
  return `${proto}://${String(req.headers['x-forwarded-host'] ?? req.headers.host)}`;
}
const site = () => (process.env.SITE_URL ?? 'https://tekenateifranklyn.tech').replace(/\/$/, '');

const pick = (q: Record<string, unknown>): AuthorizeParams => {
  const s = (k: string) => (typeof q[k] === 'string' ? (q[k] as string) : undefined);
  return {
    response_type: s('response_type'),
    client_id: s('client_id'),
    redirect_uri: s('redirect_uri'),
    code_challenge: s('code_challenge'),
    code_challenge_method: s('code_challenge_method'),
    state: s('state'),
  };
};

/** OAuth endpoints and discovery documents for the Claude connector. */
@Controller()
export class OAuthController {
  constructor(private readonly oauth: OAuthService) {}

  @Get(['.well-known/oauth-protected-resource', '.well-known/oauth-protected-resource/mcp'])
  resource(@Req() req: Request) {
    const base = baseUrl(req);
    return { resource: `${base}/mcp`, authorization_servers: [base], bearer_methods_supported: ['header'], resource_name: 'The Office' };
  }

  @Get('.well-known/oauth-authorization-server')
  metadata(@Req() req: Request) {
    const base = baseUrl(req);
    return {
      issuer: base,
      authorization_endpoint: `${base}/oauth/authorize`,
      token_endpoint: `${base}/oauth/token`,
      registration_endpoint: `${base}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'],
      scopes_supported: ['office'],
    };
  }

  @Post('oauth/register')
  @HttpCode(201)
  register(@Body() body: Record<string, unknown>) {
    return this.oauth.register(body);
  }

  /** Sends the owner to the website to sign in (if needed) and approve the app. */
  @Get('oauth/authorize')
  async authorize(@Query() query: Record<string, unknown>, @Res() res: Response) {
    const params = pick(query);
    await this.oauth.check(params);
    const qs = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    res.redirect(302, `${site()}/office/connect?${qs.toString()}`);
  }

  /** For the approval page: which app is asking. */
  @Get('oauth/request')
  @UseGuards(SessionGuard)
  request(@Query() query: Record<string, unknown>) {
    return this.oauth.check(pick(query));
  }

  @Post('oauth/approve')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  approve(@Req() req: AuthedRequest, @Body() body: Record<string, unknown>) {
    // Only the owner in a browser can approve apps, not another connected app.
    if (req.user.sessionId.startsWith('oauth:')) throw new ForbiddenException('Approve apps from the website.');
    return this.oauth.approve(req.user.id, pick(body));
  }

  @Post('oauth/token')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  token(@Body() body: Record<string, unknown>) {
    return this.oauth.token(body);
  }

  @Get('oauth/connections')
  @UseGuards(SessionGuard)
  async connections() {
    return { connections: await this.oauth.connections() };
  }

  @Delete('oauth/connections/:id')
  @UseGuards(SessionGuard)
  async revoke(@Param('id', new ParseUUIDPipe()) id: string) {
    await this.oauth.revoke(id);
    return { ok: true };
  }
}
