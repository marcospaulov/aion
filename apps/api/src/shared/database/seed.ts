import type { InstitutionRole } from '@repo/api';

import { loadEnv } from '../config/env';
import { type AppDatabase, createDatabaseClient } from './database.service';
import { institutionMemberships, institutions, users } from './schema';

export interface SeedInstitutionInput {
  slug: string;
  name: string;
}

export interface SeedUserInput {
  clerkUserId: string;
  email: string;
  fullName: string;
}

export interface SeedMembershipInput {
  institutionSlug: string;
  clerkUserId: string;
  role: InstitutionRole;
}

export const SEED_INSTITUTIONS: readonly SeedInstitutionInput[] = [
  { slug: 'alpha-academy', name: 'Alpha Academy' },
  { slug: 'beta-institute', name: 'Beta Institute' },
];

export const SEED_USERS: readonly SeedUserInput[] = [
  {
    clerkUserId: 'user_dev_alpha_manager',
    email: 'manager@alpha.aion.local',
    fullName: 'Alice Manager',
  },
  {
    clerkUserId: 'user_dev_alpha_teacher',
    email: 'teacher@alpha.aion.local',
    fullName: 'Arthur Teacher',
  },
  {
    clerkUserId: 'user_dev_alpha_student',
    email: 'student@alpha.aion.local',
    fullName: 'Amelia Student',
  },
  {
    clerkUserId: 'user_dev_beta_manager',
    email: 'manager@beta.aion.local',
    fullName: 'Bruno Manager',
  },
  {
    clerkUserId: 'user_dev_beta_teacher',
    email: 'teacher@beta.aion.local',
    fullName: 'Beatrice Teacher',
  },
  {
    clerkUserId: 'user_dev_beta_student',
    email: 'student@beta.aion.local',
    fullName: 'Benjamin Student',
  },
];

export const SEED_MEMBERSHIPS: readonly SeedMembershipInput[] = [
  {
    institutionSlug: 'alpha-academy',
    clerkUserId: 'user_dev_alpha_manager',
    role: 'MANAGER',
  },
  {
    institutionSlug: 'alpha-academy',
    clerkUserId: 'user_dev_alpha_teacher',
    role: 'TEACHER',
  },
  {
    institutionSlug: 'alpha-academy',
    clerkUserId: 'user_dev_alpha_student',
    role: 'STUDENT',
  },
  {
    institutionSlug: 'beta-institute',
    clerkUserId: 'user_dev_beta_manager',
    role: 'MANAGER',
  },
  {
    institutionSlug: 'beta-institute',
    clerkUserId: 'user_dev_beta_teacher',
    role: 'TEACHER',
  },
  {
    institutionSlug: 'beta-institute',
    clerkUserId: 'user_dev_beta_student',
    role: 'STUDENT',
  },
];

export interface SeedResult {
  institutions: number;
  users: number;
  memberships: number;
}

/** Idempotently upserts sample multi-tenant institutions, users, and memberships. */
export async function seedDatabase(db: AppDatabase): Promise<SeedResult> {
  const now = new Date();
  const institutionIdsBySlug = new Map<string, string>();
  const userIdsByClerkId = new Map<string, string>();

  for (const item of SEED_INSTITUTIONS) {
    const [institution] = await db
      .insert(institutions)
      .values({
        slug: item.slug,
        name: item.name,
      })
      .onConflictDoUpdate({
        target: institutions.slug,
        set: {
          name: item.name,
          updatedAt: now,
        },
      })
      .returning({ id: institutions.id, slug: institutions.slug });

    if (!institution) {
      throw new Error(`Failed to upsert seed institution "${item.slug}"`);
    }

    institutionIdsBySlug.set(institution.slug, institution.id);
  }

  for (const item of SEED_USERS) {
    const [user] = await db
      .insert(users)
      .values({
        clerkUserId: item.clerkUserId,
        email: item.email,
        fullName: item.fullName,
      })
      .onConflictDoUpdate({
        target: users.clerkUserId,
        set: {
          email: item.email,
          fullName: item.fullName,
          updatedAt: now,
        },
      })
      .returning({ id: users.id, clerkUserId: users.clerkUserId });

    if (!user) {
      throw new Error(`Failed to upsert seed user "${item.clerkUserId}"`);
    }

    userIdsByClerkId.set(user.clerkUserId, user.id);
  }

  let membershipsCount = 0;
  for (const item of SEED_MEMBERSHIPS) {
    const institutionId = institutionIdsBySlug.get(item.institutionSlug);
    const userId = userIdsByClerkId.get(item.clerkUserId);

    if (!institutionId || !userId) {
      throw new Error(
        `Missing institution or user for membership (${item.institutionSlug}, ${item.clerkUserId})`,
      );
    }

    await db
      .insert(institutionMemberships)
      .values({
        institutionId,
        userId,
        role: item.role,
      })
      .onConflictDoUpdate({
        target: [
          institutionMemberships.institutionId,
          institutionMemberships.userId,
        ],
        set: {
          role: item.role,
          updatedAt: now,
        },
      })
      .returning({ id: institutionMemberships.id });

    membershipsCount += 1;
  }

  return {
    institutions: institutionIdsBySlug.size,
    users: userIdsByClerkId.size,
    memberships: membershipsCount,
  };
}

/** Runs the database seed script using the configured environment. */
export async function runSeed(): Promise<SeedResult> {
  const env = loadEnv();
  const client = createDatabaseClient(env.databaseUrl);

  try {
    const result = await seedDatabase(client.db);
    console.info(
      `Seeded ${result.institutions} institutions, ${result.users} users, and ${result.memberships} memberships.`,
    );
    return result;
  } finally {
    await client.pool.end();
  }
}

if (require.main === module) {
  runSeed().catch((error: unknown) => {
    console.error(
      'Database seed failed:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    process.exitCode = 1;
  });
}
