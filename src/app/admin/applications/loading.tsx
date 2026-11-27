import { ApplicationsViewSkeleton } from "@/features/admin/components/applications-view";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";

export default function Loading() {
  return (
    <PageFrame>
      <PageHeader title="Instructor applications" description="Approving an application makes the applicant an instructor. Declining needs a reason, so they can reapply." />
      <ApplicationsViewSkeleton />
    </PageFrame>
  );
}
