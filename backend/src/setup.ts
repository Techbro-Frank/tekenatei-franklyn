import { ValidationPipe, type INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';

/** Websites allowed to call this API from a browser. Extra ones can be added with CORS_ORIGINS. */
const DEFAULT_ORIGINS = [
  'https://tekenateifranklyn.tech',
  'https://www.tekenateifranklyn.tech',
  'http://localhost:3000',
];

/** Shared by main.ts and the tests, so both run the app the same way. */
export function configureApp(app: INestApplication) {
  const extra = (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  // credentials: true lets the browser send the session cookie with requests.
  app.enableCors({ origin: [...DEFAULT_ORIGINS, ...extra], credentials: true });
  app.use(cookieParser());
  // Long notes are sent whole when they're saved; allow up to 2 MB of JSON.
  (app as NestExpressApplication).useBodyParser('json', { limit: '2mb' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // drop any fields the DTO doesn't list
      forbidNonWhitelisted: true, // ...and reject the request if it sent some
      transform: true, // apply @Transform rules (like trimming spaces)
    }),
  );
}
