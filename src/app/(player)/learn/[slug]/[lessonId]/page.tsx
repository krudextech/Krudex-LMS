import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { CoursePlayer } from "@/features/learning/components/player";
import { getPlayerData } from "@/features/learning/queries";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Learn" };

// loading.tsx wraps this page in Suspense, which is what lets it read the session.
export default async function LessonPage(props: PageProps<"/learn/[slug]/[lessonId]">) {
  const { slug, lessonId } = await props.params;
  const [data, user] = await Promise.all([getPlayerData(slug, lessonId), getCurrentUser()]);
  if (!data || !user) notFound();

  const bodyMd = data.content?.bodyMd?.trim();
  // Keyed by lesson so notes, quiz and form state never carry over from the previous lesson.
  return <CoursePlayer key={lessonId} data={data} suspended={user.suspended} learnerName={user.fullName} body={bodyMd ? <Markdown>{bodyMd}</Markdown> : null} />;
}
