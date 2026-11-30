import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { InstitutionRole, UserMembershipSummary } from '@repo/api';
import request from 'supertest';
import { afterAll, beforeAll, describe, it, expect } from 'vitest';

import { AppModule } from '../src/app.module';
import {
  INSTITUTIONS_REPOSITORY,
  type InstitutionsRepositoryPort,
} from '../src/modules/institutions/institutions.repository';
import type { MembershipWithUser } from '../src/modules/memberships/domain/membership.entity';
import {
  MEMBERSHIPS_REPOSITORY,
  type MembershipsRepositoryPort,
} from '../src/modules/memberships/domain/memberships.repository.port';
import {
  USERS_REPOSITORY,
  type UsersRepositoryPort,
} from '../src/modules/users/users.repository';
import type { AuthenticatedClerkUser } from '../src/shared/auth/auth.types';
import { ClerkTokenVerifier } from '../src/shared/auth/clerk-token-verifier.service';
import { loadEnv } from '../src/shared/config/env';
import type {
  InstitutionRecord,
  UserRecord,
} from '../src/shared/database/schema';
import {
  ConflictError,
  UnauthorizedAccessError,
} from '../src/shared/domain/domain-error';
import { configureApp } from '../src/shared/http/configure-app';
import {
  TENANT_MEMBERSHIP_RESOLVER,
  type TenantMembershipResolverPort,
} from '../src/shared/tenancy/tenant-membership.resolver';

interface InMemoryTenantStore {
  institutions: Map<string, InstitutionRecord>;
  users: Map<string, UserRecord>;
  memberships: Map<string, MembershipWithUser>;
}

function createTenantTestHarness() {
  const now = new Date('2026-11-29T12:00:00.000Z');
  let seq = 0;
  const nextId = (prefix: string) => {
    seq += 1;
    return `${prefix}-${seq}`;
  };

  const store: InMemoryTenantStore = {
    institutions: new Map([
      [
        'inst-a',
        {
          id: 'inst-a',
          name: 'Alpha Academy',
          slug: 'alpha-academy',
          createdAt: now,
          updatedAt: now,
        },
      ],
      [
        'inst-b',
        {
          id: 'inst-b',
          name: 'Beta Institute',
          slug: 'beta-institute',
          createdAt: now,
          updatedAt: now,
        },
      ],
    ]),
    users: new Map(),
    memberships: new Map(),
  };

  const tokenIdentities: Record<string, AuthenticatedClerkUser> = {
    'token-manager-a': {
      clerkUserId: 'clerk-a-mgr',
      email: 'manager@alpha.edu',
      fullName: 'Alpha Manager',
    },
    'token-teacher-a': {
      clerkUserId: 'clerk-a-tch',
      email: 'teacher@alpha.edu',
      fullName: 'Alpha Teacher',
    },
    'token-student-a': {
      clerkUserId: 'clerk-a-stu',
      email: 'student@alpha.edu',
      fullName: 'Alpha Student',
    },
    'token-manager-b': {
      clerkUserId: 'clerk-b-mgr',
      email: 'manager@beta.edu',
      fullName: 'Beta Manager',
    },
    'token-teacher-b': {
      clerkUserId: 'clerk-b-tch',
      email: 'teacher@beta.edu',
      fullName: 'Beta Teacher',
    },
    'token-student-b': {
      clerkUserId: 'clerk-b-stu',
      email: 'student@beta.edu',
      fullName: 'Beta Student',
    },
  };

  const seedActor = (
    id: string,
    institutionId: string,
    identity: AuthenticatedClerkUser,
    role: InstitutionRole,
    membershipId: string,
  ) => {
    const user: UserRecord = {
      id,
      clerkUserId: identity.clerkUserId,
      email: identity.email,
      fullName: identity.fullName,
      createdAt: now,
      updatedAt: now,
    };
    store.users.set(user.id, user);
    store.memberships.set(membershipId, {
      id: membershipId,
      institutionId,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role,
      createdAt: now,
      updatedAt: now,
    });
  };

  seedActor(
    'user-a-mgr',
    'inst-a',
    tokenIdentities['token-manager-a']!,
    'MANAGER',
    'mem-a-mgr',
  );
  seedActor(
    'user-a-tch',
    'inst-a',
    tokenIdentities['token-teacher-a']!,
    'TEACHER',
    'mem-a-tch',
  );
  seedActor(
    'user-a-stu',
    'inst-a',
    tokenIdentities['token-student-a']!,
    'STUDENT',
    'mem-a-stu',
  );
  seedActor(
    'user-b-mgr',
    'inst-b',
    tokenIdentities['token-manager-b']!,
    'MANAGER',
    'mem-b-mgr',
  );
  seedActor(
    'user-b-tch',
    'inst-b',
    tokenIdentities['token-teacher-b']!,
    'TEACHER',
    'mem-b-tch',
  );
  seedActor(
    'user-b-stu',
    'inst-b',
    tokenIdentities['token-student-b']!,
    'STUDENT',
    'mem-b-stu',
  );

  const usersRepo: UsersRepositoryPort = {
    async findByClerkUserId(clerkUserId) {
      return (
        [...store.users.values()].find((u) => u.clerkUserId === clerkUserId) ??
        null
      );
    },
    async findByEmail(email) {
      const normalized = email.trim().toLowerCase();
      return (
        [...store.users.values()].find((u) => u.email === normalized) ?? null
      );
    },
    async findById(id) {
      return store.users.get(id) ?? null;
    },
    async upsertFromClerkIdentity(identity) {
      const existing = await this.findByClerkUserId(identity.clerkUserId);
      if (existing) {
        return existing;
      }
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: identity.clerkUserId,
        email: identity.email.toLowerCase(),
        fullName: identity.fullName,
        createdAt: now,
        updatedAt: now,
      };
      store.users.set(created.id, created);
      return created;
    },
    async createPendingUser(email, fullName) {
      const created: UserRecord = {
        id: nextId('user'),
        clerkUserId: `pending:${nextId('clerk')}`,
        email: email.toLowerCase(),
        fullName,
        createdAt: now,
        updatedAt: now,
      };
      store.users.set(created.id, created);
      return created;
    },
    async findMembershipsForUser(userId): Promise<UserMembershipSummary[]> {
      return [...store.memberships.values()]
        .filter((m) => m.userId === userId)
        .map((m) => {
          const inst = store.institutions.get(m.institutionId)!;
          return {
            id: m.id,
            institutionId: inst.id,
            institutionName: inst.name,
            institutionSlug: inst.slug,
            role: m.role,
          };
        });
    },
  };

  const membershipResolver: TenantMembershipResolverPort = {
    async findMembership(authUser, institutionId) {
      const user = await usersRepo.upsertFromClerkIdentity(authUser);
      const membership = [...store.memberships.values()].find(
        (m) => m.institutionId === institutionId && m.userId === user.id,
      );
      if (!membership) {
        return null;
      }
      return {
        institutionId: membership.institutionId,
        userId: membership.userId,
        clerkUserId: authUser.clerkUserId,
        role: membership.role,
      };
    },
  };

  const institutionsRepo: InstitutionsRepositoryPort = {
    async findById(id) {
      return store.institutions.get(id) ?? null;
    },
    async findBySlug(slug) {
      return (
        [...store.institutions.values()].find((i) => i.slug === slug) ?? null
      );
    },
    async createWithManager({ name, slug, creatorUserId }) {
      const existing = await this.findBySlug(slug);
      if (existing) {
        throw new ConflictError('Institution slug is already in use');
      }
      const user = await usersRepo.findById(creatorUserId);
      const inst: InstitutionRecord = {
        id: nextId('inst'),
        name,
        slug,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.institutions.set(inst.id, inst);
      const memId = nextId('mem');
      store.memberships.set(memId, {
        id: memId,
        institutionId: inst.id,
        userId: creatorUserId,
        email: user?.email ?? '',
        fullName: user?.fullName ?? '',
        role: 'MANAGER',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      return inst;
    },
    async updateById(id, { name, slug }) {
      const existing = store.institutions.get(id);
      if (!existing) {
        return null;
      }
      const updated: InstitutionRecord = {
        ...existing,
        ...(name !== undefined ? { name } : {}),
        ...(slug !== undefined ? { slug } : {}),
        updatedAt: new Date(),
      };
      store.institutions.set(id, updated);
      return updated;
    },
  };

  const membershipsRepo: MembershipsRepositoryPort = {
    async listByInstitution(institutionId) {
      return [...store.memberships.values()].filter(
        (m) => m.institutionId === institutionId,
      );
    },
    async findByIdInInstitution(institutionId, membershipId) {
      const found = store.memberships.get(membershipId);
      if (!found || found.institutionId !== institutionId) {
        return null;
      }
      return found;
    },
    async findByUserInInstitution(institutionId, userId) {
      return (
        [...store.memberships.values()].find(
          (m) => m.institutionId === institutionId && m.userId === userId,
        ) ?? null
      );
    },
    async countManagers(institutionId) {
      return [...store.memberships.values()].filter(
        (m) => m.institutionId === institutionId && m.role === 'MANAGER',
      ).length;
    },
    async create({ institutionId, userId, role }) {
      const user = store.users.get(userId)!;
      const id = nextId('mem');
      const record: MembershipWithUser = {
        id,
        institutionId,
        userId,
        email: user.email,
        fullName: user.fullName,
        role,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.memberships.set(id, record);
      return record;
    },
    async updateRole({ institutionId, membershipId, role }) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        membershipId,
      );
      if (!existing) {
        return null;
      }
      const updated = { ...existing, role, updatedAt: new Date() };
      store.memberships.set(membershipId, updated);
      return updated;
    },
    async deleteInInstitution(institutionId, membershipId) {
      const existing = await this.findByIdInInstitution(
        institutionId,
        membershipId,
      );
      if (!existing) {
        return false;
      }
      return store.memberships.delete(membershipId);
    },
  };

  const verifier = {
    async verifyBearerToken(token: string) {
      const identity = tokenIdentities[token];
      if (!identity) {
        throw new UnauthorizedAccessError(
          'Invalid or expired authentication token',
        );
      }
      return identity;
    },
  };

  return {
    verifier,
    usersRepo,
    membershipResolver,
    institutionsRepo,
    membershipsRepo,
  };
}

describe('Cross-tenant isolation & RBAC matrix', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const harness = createTenantTestHarness();

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(ClerkTokenVerifier)
      .useValue(harness.verifier)
      .overrideProvider(USERS_REPOSITORY)
      .useValue(harness.usersRepo)
      .overrideProvider(TENANT_MEMBERSHIP_RESOLVER)
      .useValue(harness.membershipResolver)
      .overrideProvider(INSTITUTIONS_REPOSITORY)
      .useValue(harness.institutionsRepo)
      .overrideProvider(MEMBERSHIPS_REPOSITORY)
      .useValue(harness.membershipsRepo)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app, loadEnv({ NODE_ENV: 'test' }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('keeps /health public and rejects unauthenticated or invalid tokens with 401', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok', service: 'aion-api' });

    await request(app.getHttpServer()).get('/me').expect(401);
    await request(app.getHttpServer())
      .get('/me')
      .set('Authorization', 'Bearer invalid-token')
      .expect(401);
    await request(app.getHttpServer())
      .get('/institutions/current')
      .set('x-institution-id', 'inst-a')
      .expect(401);
    await request(app.getHttpServer())
      .get('/memberships')
      .set('x-institution-id', 'inst-a')
      .expect(401);
  });

  it('denies every Institution A actor targeting Institution B via x-institution-id', async () => {
    for (const token of [
      'token-manager-a',
      'token-teacher-a',
      'token-student-a',
    ]) {
      const instRes = await request(app.getHttpServer())
        .get('/institutions/current')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-b')
        .expect(403);
      expect(instRes.body.message).toBe('Access denied');

      const membersRes = await request(app.getHttpServer())
        .get('/memberships')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-b')
        .expect(403);
      expect(membersRes.body.message).toBe('Access denied');

      await request(app.getHttpServer())
        .post('/memberships')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-b')
        .send({ email: 'intruder@alpha.edu', role: 'MANAGER' })
        .expect(403);
    }
  });

  it('never leaks whether Institution B membership IDs exist when targeted from Institution A', async () => {
    const crossTenantPatch = await request(app.getHttpServer())
      .patch('/memberships/mem-b-stu')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ role: 'MANAGER' })
      .expect(404);

    const missingPatch = await request(app.getHttpServer())
      .patch('/memberships/mem-nonexistent')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ role: 'MANAGER' })
      .expect(404);

    expect(crossTenantPatch.body.message).toBe('Resource not found');
    expect(missingPatch.body.message).toBe('Resource not found');
    expect(crossTenantPatch.body.code).toBe(missingPatch.body.code);

    const crossTenantDelete = await request(app.getHttpServer())
      .delete('/memberships/mem-b-stu')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .expect(404);
    expect(crossTenantDelete.body.message).toBe('Resource not found');
  });

  it('rejects Teacher and Student actors from Manager-only endpoints in their own institution', async () => {
    for (const token of ['token-teacher-a', 'token-student-a']) {
      await request(app.getHttpServer())
        .patch('/institutions/current')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-a')
        .send({ name: 'Hijacked Name' })
        .expect(403);

      await request(app.getHttpServer())
        .post('/memberships')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-a')
        .send({ email: 'new@alpha.edu', role: 'STUDENT' })
        .expect(403);

      await request(app.getHttpServer())
        .patch('/memberships/mem-a-stu')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-a')
        .send({ role: 'TEACHER' })
        .expect(403);

      await request(app.getHttpServer())
        .delete('/memberships/mem-a-stu')
        .set('Authorization', `Bearer ${token}`)
        .set('x-institution-id', 'inst-a')
        .expect(403);
    }
  });

  it('allows Manager A to manage Institution A memberships while protecting the last manager', async () => {
    const meRes = await request(app.getHttpServer())
      .get('/me')
      .set('Authorization', 'Bearer token-manager-a')
      .expect(200);
    expect(meRes.body.memberships).toHaveLength(1);
    expect(meRes.body.memberships[0].institutionSlug).toBe('alpha-academy');

    const listRes = await request(app.getHttpServer())
      .get('/memberships')
      .set('Authorization', `Bearer token-manager-a`)
      .set('x-institution-id', 'inst-a')
      .expect(200);
    expect(listRes.body).toHaveLength(3);
    expect(
      listRes.body.every(
        (member: { institutionId: string }) =>
          member.institutionId === 'inst-a',
      ),
    ).toBe(true);

    // Last-manager protection
    await request(app.getHttpServer())
      .delete('/memberships/mem-a-mgr')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .expect(400);

    // Add, promote, and remove member inside Institution A
    const added = await request(app.getHttpServer())
      .post('/memberships')
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({
        email: 'newteacher@alpha.edu',
        fullName: 'New Teacher',
        role: 'TEACHER',
      })
      .expect(201);
    expect(added.body.institutionId).toBe('inst-a');
    expect(added.body.role).toBe('TEACHER');

    const promoted = await request(app.getHttpServer())
      .patch(`/memberships/${added.body.id}`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .send({ role: 'MANAGER' })
      .expect(200);
    expect(promoted.body.role).toBe('MANAGER');

    await request(app.getHttpServer())
      .delete(`/memberships/${added.body.id}`)
      .set('Authorization', 'Bearer token-manager-a')
      .set('x-institution-id', 'inst-a')
      .expect(204);
  });
});
