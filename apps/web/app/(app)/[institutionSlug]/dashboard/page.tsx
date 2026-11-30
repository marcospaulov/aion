import { RoleDashboard } from '../../../../features/dashboard/components/role-dashboard';

export default async function InstitutionDashboardPage({
  params,
}: {
  params: Promise<{ institutionSlug: string }>;
}) {
  const { institutionSlug } = await params;

  return <RoleDashboard institutionSlug={institutionSlug} />;
}
