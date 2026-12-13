import { existsSync } from 'node:fs';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp } from './setup.js';

// Local dev: load backend/.env (on Vercel the variables are already set).
if (existsSync('.env')) process.loadEnvFile('.env');
// ...and .env.local (written by `vercel env pull`, e.g. the file store key).
if (existsSync('.env.local')) process.loadEnvFile('.env.local');

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  await app.listen(process.env.PORT ?? 3001);
}
// No top-level await: Vercel loads this file with require(), which can't load
// a module that uses top-level await (ERR_REQUIRE_ASYNC_MODULE).
void bootstrap();
