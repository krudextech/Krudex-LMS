import type { Metadata } from "next";
import { parseRosterParams } from "@/features/studio/insights-queries";
import { RosterView } from "@/features/studio/components/insights/roster-view";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage({ params, searchParams }: PageProps<"/studio/courses/[id]/students">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  return <RosterView courseId={id} params={parseRosterParams(query)} />;
}
