import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { SESSION_COOKIE, SESSION_DAYS } from './auth.constants.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto, LoginDto } from './dto/login.dto.js';
import { SessionGuard, type AuthedRequest } from './session.guard.js';

/**
 * The cookie is httpOnly (JavaScript can't read it) and, in production, Secure
 * and scoped to .tekenateifranklyn.tech so the website and api.* share it.
 */
function cookieOptions(): CookieOptions {
  const prod = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: prod,
    sameSite: 'lax',
    path: '/',
    domain: process.env.COOKIE_DOMAIN || undefined,
  };
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  // POST /auth/login  →  sets the session cookie
  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { token, user } = await this.auth.login(dto.email, dto.password, req.headers['user-agent']);
    const persist = dto.remember !== false;
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), ...(persist && { maxAge: SESSION_DAYS * 86_400_000 }) });
    return { user };
  }

  // POST /auth/logout  →  ends this session
  @Post('logout')
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.[SESSION_COOKIE] as string | undefined);
    res.clearCookie(SESSION_COOKIE, cookieOptions());
    return { ok: true };
  }

  // GET /auth/me  →  who is signed in (401 if nobody)
  @Get('me')
  @UseGuards(SessionGuard)
  me(@Req() req: AuthedRequest) {
    const { sessionId: _sessionId, ...user } = req.user;
    return { user };
  }

  // POST /auth/change-password  →  also signs out other browsers
  @Post('change-password')
  @HttpCode(200)
  @UseGuards(SessionGuard)
  async changePassword(@Body() dto: ChangePasswordDto, @Req() req: AuthedRequest) {
    await this.auth.changePassword(req.user.id, req.user.sessionId, dto.currentPassword, dto.newPassword);
    return { ok: true };
  }
}
