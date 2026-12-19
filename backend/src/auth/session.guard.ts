import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SESSION_COOKIE } from './auth.constants.js';
import { AuthService, type PublicUser } from './auth.service.js';
import { OAuthService } from '../oauth/oauth.service.js';

export type AuthedRequest = Request & { user: PublicUser & { sessionId: string } };

/** Put @UseGuards(SessionGuard) on any route that only the signed-in owner (or an app they approved) may use. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly oauth: OAuthService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    // A browser session cookie, or an access token from a connected app (Claude).
    const bearer = /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1];
    const user = bearer ? await this.oauth.userForAccessToken(bearer) : await this.auth.userForToken(req.cookies?.[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException('Please sign in.');
    req.user = user;
    return true;
  }
}
