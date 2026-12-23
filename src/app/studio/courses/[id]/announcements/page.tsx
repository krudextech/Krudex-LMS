import type { Metadata } from "next";
import { getAnnouncements } from "@/features/my-learning/queries";
import { Announcements } from "@/features/studio/components/announcements";

export const metadata: Metadata = { title: "Announcements" };

// The layout has already checked the course is yours.
export default async function AnnouncementsPage({ params }: PageProps<"/studio/courses/[id]/announcements">) {
  const { id } = await params;
  return <Announcements courseId={id} announcements={await getAnnouncements(id)} />;
}
