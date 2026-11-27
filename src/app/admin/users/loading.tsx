import { PageFrame, PageHeader } from "@/features/admin/components/page-header";
import { UsersViewSkeleton } from "@/features/admin/components/users-view";

export default function Loading() {
  return (
    <PageFrame>
      <PageHeader title="Users" description="Find people, change what they can do, or suspend an account." />
      <UsersViewSkeleton />
    </PageFrame>
  );
}
