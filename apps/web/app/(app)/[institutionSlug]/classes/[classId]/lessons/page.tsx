import { ClassLessonsView } from '../../../../../../features/lessons/components/class-lessons-view';

export default async function ClassLessonsPage({
  params,
}: {
  params: Promise<{ institutionSlug: string; classId: string }>;
}) {
  const { institutionSlug, classId } = await params;

  return (
    <ClassLessonsView institutionSlug={institutionSlug} classId={classId} />
  );
}
