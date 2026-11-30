import { MembersManager } from '../../../../features/memberships/components/members-manager';

export default async function InstitutionMembersPage({
  params,
}: {
  params: Promise<{ institutionSlug: string }>;
}) {
  const { institutionSlug } = await params;

  return <MembersManager institutionSlug={institutionSlug} />;
}
