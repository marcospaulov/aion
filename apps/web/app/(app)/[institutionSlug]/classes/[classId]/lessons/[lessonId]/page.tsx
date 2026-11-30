import { LessonViewer } from '../../../../../../../features/materials/components/lesson-viewer';

export default async function StudentLessonPage({
  params,
}: {
  params: Promise<{
    institutionSlug: string;
    classId: string;
    lessonId: string;
  }>;
}) {
  const { institutionSlug, classId, lessonId } = await params;

  return (
    <LessonViewer
      institutionSlug={institutionSlug}
      classId={classId}
      lessonId={lessonId}
    />
  );
}
