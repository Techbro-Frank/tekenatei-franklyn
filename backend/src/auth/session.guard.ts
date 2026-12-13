import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { SESSION_COOKIE } from './auth.constants.js';
import { AuthService, type PublicUser } from './auth.service.js';

export type AuthedRequest = Request & { user: PublicUser & { sessionId: string } };

/** Put @UseGuards(SessionGuard) on any route that only the signed-in owner may use. */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const user = await this.auth.userForToken(req.cookies?.[SESSION_COOKIE]);
    if (!user) throw new UnauthorizedException('Please sign in.');
    req.user = user;
    return true;
  }
}
