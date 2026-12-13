import { createHash, randomBytes } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { and, eq, gt, ne } from 'drizzle-orm';
import { DB, type Database } from '../db/database.module.js';
import { sessions, users, type User } from '../db/schema.js';
import { LOCK_MINUTES, MAX_FAILED_ATTEMPTS, SESSION_DAYS } from './auth.constants.js';
import { dummyHash, hashPassword, verifyPassword } from './password.js';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** What the website is allowed to know about the signed-in user. */
export type PublicUser = Pick<User, 'id' | 'email' | 'name'>;
const toPublic = (u: User): PublicUser => ({ id: u.id, email: u.email, name: u.name });

@Injectable()
export class AuthService {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Checks the email and password. Returns a new session token on success. */
  async login(email: string, password: string, userAgent?: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    const invalid = new UnauthorizedException("That email and password don't match.");

    if (!user) {
      await verifyPassword(await dummyHash(), password);
      throw invalid;
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new HttpException(
        `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (!(await verifyPassword(user.passwordHash, password))) {
      const attempts = user.failedAttempts + 1;
      const lock = attempts >= MAX_FAILED_ATTEMPTS;
      await this.db
        .update(users)
        .set({
          failedAttempts: lock ? 0 : attempts,
          lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
        })
        .where(eq(users.id, user.id));
      throw invalid;
    }

    await this.db.update(users).set({ failedAttempts: 0, lockedUntil: null }).where(eq(users.id, user.id));
    return { token: await this.createSession(user.id, userAgent), user: toPublic(user) };
  }

  async createSession(userId: string, userAgent?: string) {
    const token = randomBytes(32).toString('base64url');
    await this.db.insert(sessions).values({
      id: sha256(token),
      userId,
      userAgent: userAgent?.slice(0, 300) ?? null,
      expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
    });
    return token;
  }

  /** Returns the user for a session token, or null if it's missing, unknown or expired. */
  async userForToken(token: string | undefined): Promise<(PublicUser & { sessionId: string }) | null> {
    if (!token) return null;
    const id = sha256(token);
    const [row] = await this.db
      .select({ user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())))
      .limit(1);
    return row ? { ...toPublic(row.user), sessionId: id } : null;
  }

  async logout(token: string | undefined) {
    if (token) await this.db.delete(sessions).where(eq(sessions.id, sha256(token)));
  }

  /** Changes the password and signs out every other browser. */
  async changePassword(userId: string, sessionId: string, current: string, next: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user || !(await verifyPassword(user.passwordHash, current))) {
      throw new UnauthorizedException('Your current password is not correct.');
    }
    await this.db
      .update(users)
      .set({ passwordHash: await hashPassword(next), updatedAt: new Date() })
      .where(eq(users.id, userId));
    await this.db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.id, sessionId)));
  }
}
