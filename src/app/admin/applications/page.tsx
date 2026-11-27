import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationsView, ApplicationsViewSkeleton } from "@/features/admin/components/applications-view";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";

export const metadata: Metadata = { title: "Instructor applications" };

export default function AdminApplicationsPage() {
  return (
    <PageFrame>
      <PageHeader title="Instructor applications" description="Approving an application makes the applicant an instructor. Declining needs a reason, so they can reapply." />
      <Suspense fallback={<ApplicationsViewSkeleton />}>
        <ApplicationsView />
      </Suspense>
    </PageFrame>
  );
}
