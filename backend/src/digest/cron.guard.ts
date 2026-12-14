import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';

const hash = (s: string) => createHash('sha256').update(s).digest();

/** Lets in only the scheduler, which sends "Authorization: Bearer <CRON_SECRET>". */
@Injectable()
export class CronGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const secret = process.env.CRON_SECRET;
    const header = context.switchToHttp().getRequest<Request>().headers.authorization ?? '';
    if (!secret || secret.length < 16 || !timingSafeEqual(hash(header), hash(`Bearer ${secret}`))) throw new UnauthorizedException();
    return true;
  }
}
