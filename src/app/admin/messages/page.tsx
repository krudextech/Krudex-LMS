import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";
import { MessagesView, MessagesViewSkeleton } from "@/features/support/components/messages-view";

export const metadata: Metadata = { title: "Messages" };

export default function AdminMessagesPage() {
  return (
    <PageFrame>
      <PageHeader title="Messages" description="Sent from the contact page. Replying opens your email app; mark a message as answered once you have replied." />
      <Suspense fallback={<MessagesViewSkeleton />}>
        <MessagesView />
      </Suspense>
    </PageFrame>
  );
}
