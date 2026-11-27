import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";
import { ReportsView, ReportsViewSkeleton } from "@/features/admin/components/reports-view";

export const metadata: Metadata = { title: "Reports" };

export default function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <PageFrame>
      <PageHeader title="Reports" description="How many people are joining, enrolling and finishing courses." />
      <Suspense fallback={<ReportsViewSkeleton />}>
        <ReportsView searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}
