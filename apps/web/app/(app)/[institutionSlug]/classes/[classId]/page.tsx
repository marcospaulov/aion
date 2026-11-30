import { ClassDetailView } from '../../../../../features/classes/components/class-detail-view';

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ institutionSlug: string; classId: string }>;
}) {
  const { institutionSlug, classId } = await params;

  return (
    <ClassDetailView institutionSlug={institutionSlug} classId={classId} />
  );
}
