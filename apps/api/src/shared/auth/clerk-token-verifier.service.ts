import { createClerkClient, verifyToken } from '@clerk/backend';
import { Inject, Injectable } from '@nestjs/common';

import { APP_ENV } from '../config/config.module';
import type { AppEnv } from '../config/env';
import { UnauthorizedAccessError } from '../domain/domain-error';
import type { AuthenticatedClerkUser } from './auth.types';

function readStringClaim(
  payload: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = payload[key];
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

@Injectable()
export class ClerkTokenVerifier {
  private readonly clerkClient;

  constructor(@Inject(APP_ENV) private readonly env: AppEnv) {
    this.clerkClient = createClerkClient({
      secretKey: this.env.clerkSecretKey,
    });
  }

  async verifyBearerToken(token: string): Promise<AuthenticatedClerkUser> {
    try {
      const payload = await verifyToken(token, {
        secretKey: this.env.clerkSecretKey,
      });

      const clerkUserId = payload.sub;
      if (!clerkUserId) {
        throw new UnauthorizedAccessError(
          'Invalid or expired authentication token',
        );
      }

      const rawClaims = payload as Record<string, unknown>;
      let email = readStringClaim(rawClaims, 'email');
      let fullName =
        readStringClaim(rawClaims, 'name') ??
        readStringClaim(rawClaims, 'full_name');

      if (!email || !fullName) {
        const clerkUser = await this.clerkClient.users.getUser(clerkUserId);
        const primaryEmail = clerkUser.emailAddresses.find(
          (item) => item.id === clerkUser.primaryEmailAddressId,
        )?.emailAddress;
        const resolvedEmail =
          email ??
          primaryEmail ??
          clerkUser.emailAddresses[0]?.emailAddress ??
          `${clerkUserId}@users.clerk.local`;
        email = resolvedEmail;

        const derivedName = [clerkUser.firstName, clerkUser.lastName]
          .filter((part): part is string => Boolean(part && part.trim()))
          .join(' ')
          .trim();

        fullName =
          fullName ??
          (clerkUser.fullName?.trim() ||
            derivedName ||
            resolvedEmail.split('@')[0] ||
            resolvedEmail);
      }

      const finalEmail = (
        email ?? `${clerkUserId}@users.clerk.local`
      ).toLowerCase();
      return {
        clerkUserId,
        email: finalEmail,
        fullName: fullName || finalEmail,
      };
    } catch (error) {
      if (error instanceof UnauthorizedAccessError) {
        throw error;
      }
      throw new UnauthorizedAccessError(
        'Invalid or expired authentication token',
      );
    }
  }
}
