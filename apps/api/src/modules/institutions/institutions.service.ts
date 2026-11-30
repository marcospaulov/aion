import { Inject, Injectable } from '@nestjs/common';
import type {
  CreateInstitutionInput,
  InstitutionSummary,
  UpdateInstitutionInput,
} from '@repo/api';

import type { AuthenticatedClerkUser } from '../../shared/auth/auth.types';
import type { InstitutionRecord } from '../../shared/database/schema';
import {
  ConflictError,
  DomainValidationError,
  EntityNotFoundError,
} from '../../shared/domain/domain-error';
import type { TenantContext } from '../../shared/tenancy/tenant-context';
import { UsersService } from '../users/users.service';
import {
  INSTITUTIONS_REPOSITORY,
  type InstitutionsRepositoryPort,
} from './institutions.repository';

function toSummary(record: InstitutionRecord): InstitutionSummary {
  return {
    id: record.id,
    name: record.name,
    slug: record.slug,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export function slugifyInstitutionName(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/g, '');

  if (!slug) {
    throw new DomainValidationError(
      'Institution slug must contain alphanumeric characters',
    );
  }

  return slug;
}

@Injectable()
export class InstitutionsService {
  constructor(
    @Inject(INSTITUTIONS_REPOSITORY)
    private readonly institutionsRepository: InstitutionsRepositoryPort,
    private readonly usersService: UsersService,
  ) {}

  async create(
    authUser: AuthenticatedClerkUser,
    input: CreateInstitutionInput,
  ): Promise<InstitutionSummary> {
    const name = input.name.trim();
    if (!name) {
      throw new DomainValidationError('Institution name is required');
    }

    const slug = slugifyInstitutionName(input.slug ?? name);
    const existing = await this.institutionsRepository.findBySlug(slug);
    if (existing) {
      throw new ConflictError('Institution slug is already in use');
    }

    const creator = await this.usersService.resolveAuthenticatedUser(authUser);
    const created = await this.institutionsRepository.createWithManager({
      name,
      slug,
      creatorUserId: creator.id,
    });

    return toSummary(created);
  }

  async getCurrent(tenant: TenantContext): Promise<InstitutionSummary> {
    const institution = await this.institutionsRepository.findById(
      tenant.institutionId,
    );
    if (!institution) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toSummary(institution);
  }

  async updateCurrent(
    tenant: TenantContext,
    input: UpdateInstitutionInput,
  ): Promise<InstitutionSummary> {
    const nextName = input.name !== undefined ? input.name.trim() : undefined;
    const nextSlug =
      input.slug !== undefined ? slugifyInstitutionName(input.slug) : undefined;

    if (nextName === undefined && nextSlug === undefined) {
      throw new DomainValidationError(
        'Provide at least a name or slug to update',
      );
    }

    if (nextName !== undefined && !nextName) {
      throw new DomainValidationError('Institution name cannot be empty');
    }

    if (nextSlug) {
      const existingBySlug =
        await this.institutionsRepository.findBySlug(nextSlug);
      if (existingBySlug && existingBySlug.id !== tenant.institutionId) {
        throw new ConflictError('Institution slug is already in use');
      }
    }

    const updated = await this.institutionsRepository.updateById(
      tenant.institutionId,
      {
        name: nextName,
        slug: nextSlug,
      },
    );
    if (!updated) {
      throw new EntityNotFoundError('Resource not found');
    }

    return toSummary(updated);
  }
}
