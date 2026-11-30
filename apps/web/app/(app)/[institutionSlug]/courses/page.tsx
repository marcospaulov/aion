import { CoursesManager } from '../../../../features/courses/components/courses-manager';

export default async function CoursesPage({
  params,
}: {
  params: Promise<{ institutionSlug: string }>;
}) {
  const { institutionSlug } = await params;

  return <CoursesManager institutionSlug={institutionSlug} />;
}
