import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { ClerkAuthGuard } from './clerk-auth.guard';
import { ClerkTokenVerifier } from './clerk-token-verifier.service';

@Global()
@Module({
  providers: [
    ClerkTokenVerifier,
    {
      provide: APP_GUARD,
      useClass: ClerkAuthGuard,
    },
  ],
  exports: [ClerkTokenVerifier],
})
export class AuthModule {}
