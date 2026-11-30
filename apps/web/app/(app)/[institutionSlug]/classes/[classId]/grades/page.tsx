import { ClassGradesView } from '../../../../../../features/grades/components/class-grades-view';

export default async function ClassGradesPage({
  params,
}: {
  params: Promise<{ institutionSlug: string; classId: string }>;
}) {
  const { institutionSlug, classId } = await params;

  return (
    <ClassGradesView institutionSlug={institutionSlug} classId={classId} />
  );
}
