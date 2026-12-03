import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { EmptySearch } from "@/components/art";
import { Avatar, Badge, Button, Card, EmptyState, Field, Input, Pagination, Select, Skeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatRelative } from "@/lib/format";
import { getUsers, parseUserFilters, type UserFilters } from "../queries";
import { ROLE_LABEL } from "./labels";
import { UserActions } from "./user-actions";

function usersHref(f: Partial<UserFilters>): string {
  const params = new URLSearchParams();
  if (f.q) params.set("q", f.q);
  if (f.role) params.set("role", f.role);
  if (f.status) params.set("status", f.status);
  if (f.page && f.page > 1) params.set("page", String(f.page));
  const qs = params.toString();
  return qs ? `/admin/users?${qs}` : "/admin/users";
}

type UserRow = Awaited<ReturnType<typeof getUsers>>["users"][number];

function RoleBadge({ role }: { role: UserRow["role"] }) {
  return <Badge variant={role === "admin" ? "accent" : "neutral"}>{ROLE_LABEL[role]}</Badge>;
}

function StatusBadge({ suspended }: { suspended: boolean }) {
  return <Badge dot variant={suspended ? "danger" : "success"}>{suspended ? "Suspended" : "Active"}</Badge>;
}

const lastSignIn = (u: UserRow) => (u.last_sign_in_at ? formatRelative(u.last_sign_in_at) : "Never");

function UserIdentity({ user }: { user: UserRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar name={user.full_name} alt="" size="sm" />
      <div className="min-w-0">
        <p className="break-words font-medium text-text">{user.full_name}</p>
        <p className="break-all text-sm text-muted">{user.email}</p>
      </div>
    </div>
  );
}

function Actions({ user, selfId }: { user: UserRow; selfId: string }) {
  return (
    <UserActions id={user.id} name={user.full_name} role={user.role} suspended={user.suspended} isSelf={user.id === selfId} />
  );
}

const th = "px-4 py-2 text-xs font-medium uppercase tracking-wider";

/** Filter form, count, table (wide screens) or cards (narrow) and pagination. Reads searchParams and the session, so render inside <Suspense>. */
export async function UsersView({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const filters = parseUserFilters(await searchParams);
  const [me, result] = await Promise.all([getCurrentUser(), getUsers(filters)]);
  if (result.outOfRange) redirect(usersHref({ ...filters, page: 1 }));
  const selfId = me?.id ?? "";
  const filtered = Boolean(filters.q || filters.role || filters.status);

  return (
    <>
      <form action="/admin/users" method="get" role="search" aria-label="Search and filter users" className="flex flex-col gap-3 md:flex-row md:items-end">
        <Field label="Search by name or email" className="min-w-0 md:flex-1">
          <Input type="search" name="q" defaultValue={filters.q ?? ""} maxLength={100} placeholder="Amara, or amara@example.com" />
        </Field>
        <Field label="Role" className="md:w-44">
          <Select name="role" defaultValue={filters.role ?? ""}>
            <option value="">All roles</option>
            <option value="learner">Learners</option>
            <option value="instructor">Instructors</option>
            <option value="admin">Admins</option>
          </Select>
        </Field>
        <Field label="Status" className="md:w-44">
          <Select name="status" defaultValue={filters.status ?? ""}>
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
        </Field>
        <Button type="submit">
          <Search strokeWidth={1.5} aria-hidden="true" className="size-5" />
          Search
        </Button>
      </form>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <p aria-live="polite" className="text-sm text-muted">
          {result.total.toLocaleString("en")} {result.total === 1 ? "user" : "users"}
        </p>
        {filtered && (
          <Link href="/admin/users" className="text-sm text-accent underline underline-offset-4">
            Clear filters
          </Link>
        )}
      </div>

      {result.users.length === 0 ? (
        <EmptyState
          titleAs="h2"
          illustration={<EmptySearch />}
          title="No users match those filters"
          description="Check the spelling, or remove a filter to see more people."
          action={
            <Button asChild variant="secondary">
              <Link href="/admin/users">Clear filters</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-card border border-border bg-surface xl:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Users, newest first</caption>
              <thead className="border-b border-border bg-surface-2 text-muted">
                <tr>
                  <th scope="col" className={th}>User</th>
                  <th scope="col" className={th}>Role</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={th}>Joined</th>
                  <th scope="col" className={th}>Last sign-in</th>
                  <th scope="col" className={`${th} text-right`}>Enrollments</th>
                  <th scope="col" className="w-12 px-4 py-2">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {result.users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-2">
                    <td className="max-w-72 px-4 py-2.5">
                      <UserIdentity user={u} />
                    </td>
                    <td className="px-4 py-2.5">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge suspended={u.suspended} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{formatDate(u.created_at)}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-muted">{lastSignIn(u)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{u.enrollments}</td>
                    <td className="px-4 py-2.5">
                      <Actions user={u} selfId={selfId} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2 xl:hidden">
            {result.users.map((u) => (
              <li key={u.id} className="min-w-0">
                <Card as="article" className="flex h-full flex-col gap-4 p-4 sm:p-4">
                  <div className="flex items-start justify-between gap-2">
                    <UserIdentity user={u} />
                    <Actions user={u} selfId={selfId} />
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                    <div>
                      <dt className="text-muted">Role</dt>
                      <dd className="pt-1">
                        <RoleBadge role={u.role} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Status</dt>
                      <dd className="pt-1">
                        <StatusBadge suspended={u.suspended} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted">Joined</dt>
                      <dd>{formatDate(u.created_at)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Last sign-in</dt>
                      <dd>{lastSignIn(u)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted">Enrollments</dt>
                      <dd className="tabular-nums">{u.enrollments}</dd>
                    </div>
                  </dl>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination page={filters.page} pageCount={result.pageCount} hrefFor={(page) => usersHref({ ...filters, page })} />
        </>
      )}
    </>
  );
}

export function UsersViewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading users" className="flex flex-col gap-8">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-5 w-24" />
      <div className="flex flex-col gap-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    </div>
  );
}
