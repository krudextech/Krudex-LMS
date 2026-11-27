import type { Metadata } from "next";
import { AnalyticsView } from "@/features/studio/components/insights/analytics-view";

export const metadata: Metadata = { title: "Analytics" };

export default async function AnalyticsPage({ params }: PageProps<"/studio/courses/[id]/analytics">) {
  const { id } = await params;
  return <AnalyticsView courseId={id} />;
}
