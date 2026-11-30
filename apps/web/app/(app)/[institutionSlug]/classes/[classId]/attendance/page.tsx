import { ClassAttendanceView } from '../../../../../../features/attendance/components/class-attendance-view';

export default async function ClassAttendancePage({
  params,
}: {
  params: Promise<{ institutionSlug: string; classId: string }>;
}) {
  const { institutionSlug, classId } = await params;

  return (
    <ClassAttendanceView institutionSlug={institutionSlug} classId={classId} />
  );
}
