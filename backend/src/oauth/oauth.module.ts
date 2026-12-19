import { Global, Module } from '@nestjs/common';
import { OAuthController } from './oauth.controller.js';
import { OAuthService } from './oauth.service.js';

/** Global so SessionGuard can accept Claude's access tokens too. */
@Global()
@Module({ controllers: [OAuthController], providers: [OAuthService], exports: [OAuthService] })
export class OAuthModule {}
