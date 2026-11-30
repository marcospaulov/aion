import { Inject, Injectable } from '@nestjs/common';
import type { InstitutionMemberItem } from '@repo/api';

import {
  ConflictError,
  EntityNotFoundError,
} from '../../../shared/domain/domain-error';
import type { TenantContext } from '../../../shared/tenancy/tenant-context';
import { UsersService } from '../../users/users.service';
import type {
  CreateMembershipCommand,
  MembershipWithUser,
  UpdateMembershipRoleCommand,
} from '../domain/membership.entity';
import {
  assertCanChangeRole,
  assertCanRemoveManager,
  normalizeMemberEmail,
} from '../domain/membership.policies';
import {
  MEMBERSHIPS_REPOSITORY,
  type MembershipsRepositoryPort,
} from '../domain/memberships.repository.port';

function toMemberItem(record: MembershipWithUser): InstitutionMemberItem {
  return {
    id: record.id,
    institutionId: record.institutionId,
    userId: record.userId,
    email: record.email,
    fullName: record.fullName,
    role: record.role,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

@Injectable()
export class MembershipsService {
  constructor(
    @Inject(MEMBERSHIPS_REPOSITORY)
    private readonly membershipsRepository: MembershipsRepositoryPort,
    private readonly usersService: UsersService,
  ) {}

  async list(tenant: TenantContext): Promise<InstitutionMemberItem[]> {
    const rows = await this.membershipsRepository.listByInstitution(
      tenant.institutionId,
    );
    return rows.map(toMemberItem);
  }

  async findByUserInInstitution(
    institutionId: string,
    userId: string,
  ): Promise<InstitutionMemberItem | null> {
    const row = await this.membershipsRepository.findByUserInInstitution(
      institutionId,
      userId,
    );
    return row ? toMemberItem(row) : null;
  }

  async add(
    tenant: TenantContext,
    command: CreateMembershipCommand,
  ): Promise<InstitutionMemberItem> {
    const email = normalizeMemberEmail(command.email);
    const user = await this.usersService.findOrCreateByEmail(
      email,
      command.fullName,
    );

    const existing = await this.membershipsRepository.findByUserInInstitution(
      tenant.institutionId,
      user.id,
    );
    if (existing) {
      throw new ConflictError('User is already a member of this institution');
    }

    const created = await this.membershipsRepository.create({
      institutionId: tenant.institutionId,
      userId: user.id,
      role: command.role,
    });

    return toMemberItem(created);
  }

  async updateRole(
    tenant: TenantContext,
    membershipId: string,
    command: UpdateMembershipRoleCommand,
  ): Promise<InstitutionMemberItem> {
    const existing = await this.membershipsRepository.findByIdInInstitution(
      tenant.institutionId,
      membershipId,
    );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    if (existing.role !== command.role) {
      const managerCount = await this.membershipsRepository.countManagers(
        tenant.institutionId,
      );
      assertCanChangeRole(existing.role, command.role, managerCount);
    }

    const updated = await this.membershipsRepository.updateRole({
      institutionId: tenant.institutionId,
      membershipId,
      role: command.role,
    });
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toMemberItem(updated);
  }

  async remove(tenant: TenantContext, membershipId: string): Promise<void> {
    const existing = await this.membershipsRepository.findByIdInInstitution(
      tenant.institutionId,
      membershipId,
    );
    if (!existing) {
      throw new EntityNotFoundError('Resource not found');
    }

    const managerCount = await this.membershipsRepository.countManagers(
      tenant.institutionId,
    );
    assertCanRemoveManager(existing.role, managerCount);

    const deleted = await this.membershipsRepository.deleteInInstitution(
      tenant.institutionId,
      membershipId,
    );
    if (!deleted) {
      throw new EntityNotFoundError('Resource not found');
    }
  }
}
