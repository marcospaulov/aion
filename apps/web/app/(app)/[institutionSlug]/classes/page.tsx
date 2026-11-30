import { ClassesManager } from '../../../../features/classes/components/classes-manager';

export default async function ClassesPage({
  params,
}: {
  params: Promise<{ institutionSlug: string }>;
}) {
  const { institutionSlug } = await params;

  return <ClassesManager institutionSlug={institutionSlug} />;
}
