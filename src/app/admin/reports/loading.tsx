import { PageFrame, PageHeader } from "@/features/admin/components/page-header";
import { ReportsViewSkeleton } from "@/features/admin/components/reports-view";

export default function Loading() {
  return (
    <PageFrame>
      <PageHeader title="Reports" description="How many people are joining, enrolling and finishing courses." />
      <ReportsViewSkeleton />
    </PageFrame>
  );
}
