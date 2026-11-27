import type { Metadata } from "next";
import { Suspense } from "react";
import { PageFrame, PageHeader } from "@/features/admin/components/page-header";
import { UsersView, UsersViewSkeleton } from "@/features/admin/components/users-view";

export const metadata: Metadata = { title: "Users" };

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <PageFrame>
      <PageHeader title="Users" description="Find people, change what they can do, or suspend an account." />
      <Suspense fallback={<UsersViewSkeleton />}>
        <UsersView searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}
