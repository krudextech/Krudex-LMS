import { redirect } from "next/navigation";

export default async function CoursePage({ params }: PageProps<"/studio/courses/[id]">) {
  const { id } = await params;
  redirect(`/studio/courses/${id}/curriculum`);
}
