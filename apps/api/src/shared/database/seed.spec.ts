import { describe, expect, it } from 'vitest';

import type { AppDatabase } from './database.service';
import { institutionMemberships, institutions, users } from './schema';
import {
  SEED_INSTITUTIONS,
  SEED_MEMBERSHIPS,
  SEED_USERS,
  seedDatabase,
} from './seed';

function createInMemorySeedDb() {
  const institutionRows = new Map<
    string,
    { id: string; slug: string; name: string }
  >();
  const userRows = new Map<
    string,
    { id: string; clerkUserId: string; email: string; fullName: string }
  >();
  const membershipRows = new Map<
    string,
    { id: string; institutionId: string; userId: string; role: string }
  >();

  let seq = 0;
  const nextId = (prefix: string) => {
    seq += 1;
    return `${prefix}-${seq}`;
  };

  const db = {
    insert(table: unknown) {
      return {
        values(payload: Record<string, unknown>) {
          return {
            onConflictDoUpdate(_conflict: unknown) {
              return {
                async returning() {
                  if (table === institutions) {
                    const slug = String(payload.slug);
                    const existing = institutionRows.get(slug);
                    const row = existing
                      ? { ...existing, name: String(payload.name) }
                      : {
                          id: nextId('inst'),
                          slug,
                          name: String(payload.name),
                        };
                    institutionRows.set(slug, row);
                    return [row];
                  }

                  if (table === users) {
                    const clerkUserId = String(payload.clerkUserId);
                    const existing = userRows.get(clerkUserId);
                    const row = existing
                      ? {
                          ...existing,
                          email: String(payload.email),
                          fullName: String(payload.fullName),
                        }
                      : {
                          id: nextId('user'),
                          clerkUserId,
                          email: String(payload.email),
                          fullName: String(payload.fullName),
                        };
                    userRows.set(clerkUserId, row);
                    return [row];
                  }

                  if (table === institutionMemberships) {
                    const institutionId = String(payload.institutionId);
                    const userId = String(payload.userId);
                    const key = `${institutionId}:${userId}`;
                    const existing = membershipRows.get(key);
                    const row = existing
                      ? { ...existing, role: String(payload.role) }
                      : {
                          id: nextId('mem'),
                          institutionId,
                          userId,
                          role: String(payload.role),
                        };
                    membershipRows.set(key, row);
                    return [row];
                  }

                  throw new Error('Unexpected table');
                },
              };
            },
          };
        },
      };
    },
  };

  return {
    db: db as unknown as AppDatabase,
    institutionRows,
    userRows,
    membershipRows,
  };
}

describe('seedDatabase', () => {
  it('seeds two institutions and six users/memberships idempotently', async () => {
    const store = createInMemorySeedDb();

    const first = await seedDatabase(store.db);
    expect(first).toEqual({
      institutions: SEED_INSTITUTIONS.length,
      users: SEED_USERS.length,
      memberships: SEED_MEMBERSHIPS.length,
    });

    const second = await seedDatabase(store.db);
    expect(second).toEqual(first);

    expect(store.institutionRows.size).toBe(2);
    expect(store.userRows.size).toBe(6);
    expect(store.membershipRows.size).toBe(6);

    const alphaId = store.institutionRows.get('alpha-academy')?.id;
    const betaId = store.institutionRows.get('beta-institute')?.id;
    expect(alphaId).toBeDefined();
    expect(betaId).toBeDefined();
    expect(alphaId).not.toBe(betaId);

    const alphaRoles = [...store.membershipRows.values()]
      .filter((m) => m.institutionId === alphaId)
      .map((m) => m.role)
      .sort();
    const betaRoles = [...store.membershipRows.values()]
      .filter((m) => m.institutionId === betaId)
      .map((m) => m.role)
      .sort();

    expect(alphaRoles).toEqual(['MANAGER', 'STUDENT', 'TEACHER']);
    expect(betaRoles).toEqual(['MANAGER', 'STUDENT', 'TEACHER']);
  });
});
