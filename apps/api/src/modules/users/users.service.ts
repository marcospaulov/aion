import { Inject, Injectable } from '@nestjs/common';
import type { CurrentUserProfileResponse } from '@repo/api';

import type { AuthenticatedClerkUser } from '../../shared/auth/auth.types';
import type { UserRecord } from '../../shared/database/schema';
import { USERS_REPOSITORY, type UsersRepositoryPort } from './users.repository';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly usersRepository: UsersRepositoryPort,
  ) {}

  async resolveAuthenticatedUser(
    identity: AuthenticatedClerkUser,
  ): Promise<UserRecord> {
    return this.usersRepository.upsertFromClerkIdentity(identity);
  }

  async getProfileWithMemberships(
    identity: AuthenticatedClerkUser,
  ): Promise<CurrentUserProfileResponse> {
    const user = await this.resolveAuthenticatedUser(identity);
    const memberships = await this.usersRepository.findMembershipsForUser(
      user.id,
    );

    return {
      id: user.id,
      clerkUserId: user.clerkUserId,
      email: user.email,
      fullName: user.fullName,
      memberships,
    };
  }

  async findOrCreateByEmail(
    email: string,
    fullName?: string,
  ): Promise<UserRecord> {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await this.usersRepository.findByEmail(normalizedEmail);
    if (existing) {
      return existing;
    }

    const derivedName =
      fullName?.trim() || normalizedEmail.split('@')[0] || normalizedEmail;
    return this.usersRepository.createPendingUser(normalizedEmail, derivedName);
  }
}
