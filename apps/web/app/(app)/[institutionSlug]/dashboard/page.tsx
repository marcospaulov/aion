import { Badge } from '@repo/ui/badge';
import { BookOpen } from 'lucide-react';

import { InstitutionSettingsCard } from '../../../../features/institutions/components/institution-settings-card';
import { EmptyState, PageHeader } from '../../../../shared/components';

export default async function InstitutionDashboardPage({
  params,
}: {
  params: Promise<{ institutionSlug: string }>;
}) {
  const { institutionSlug } = await params;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Workspace overview for ${institutionSlug}.`}
        badge={<Badge variant="outline">Tenant Workspace</Badge>}
      />
      <InstitutionSettingsCard institutionSlug={institutionSlug} />
      <EmptyState
        icon={<BookOpen className="h-5 w-5" aria-hidden="true" />}
        title="No academic records yet"
        description="Courses, classes, and lessons will appear here once Phase 3 and Phase 4 are implemented."
      />
    </div>
  );
}
