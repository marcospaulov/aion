import { MaterialAuthoringView } from '../../../../../../../../features/materials/components/material-authoring-view';

export default async function LessonMaterialsEditPage({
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
    <MaterialAuthoringView
      institutionSlug={institutionSlug}
      classId={classId}
      lessonId={lessonId}
    />
  );
}
