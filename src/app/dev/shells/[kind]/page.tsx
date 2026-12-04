import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Badge, Card, ProgressBar } from "@/components/ui";
import { AdminShell } from "@/components/shell/admin-shell";
import { AppShell } from "@/components/shell/app-shell";
import { MarketingShell } from "@/components/shell/marketing-shell";
import { StudioShell } from "@/components/shell/studio-shell";
import type { ShellUser } from "@/components/shell/user-menu";

const KINDS = ["marketing", "app", "studio", "admin"] as const;
type Kind = (typeof KINDS)[number];

export function generateStaticParams() {
  return KINDS.map((kind) => ({ kind }));
}

const user: ShellUser = { fullName: "Priya Raman", role: "instructor" };
const admin: ShellUser = { fullName: "Priya Raman", role: "admin" };

// Stands in for the real sign-out action, which belongs to the auth feature.
async function signOutAction() {
  "use server";
}

function SampleBody({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl">{title}</h1>
      {children}
    </div>
  );
}

function CourseCard() {
  return (
    <Card as="article" className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Badge variant="accent">Data</Badge>
        <Badge>Beginner</Badge>
      </div>
      <h2 className="line-clamp-2 text-lg">SQL for Product Analysts</h2>
      <ProgressBar value={35} label="Course progress" showLabel />
    </Card>
  );
}

function renderShell(kind: Kind) {
  switch (kind) {
    case "marketing":
      return (
        <MarketingShell>
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-16">
            <h1 className="max-w-3xl text-4xl leading-tight sm:text-5xl">Learn data, design and code at your own pace.</h1>
            <p className="max-w-prose text-lg text-muted">
              Free courses from working practitioners, with certificates you can share and verify.
            </p>
          </div>
        </MarketingShell>
      );
    case "app":
      return (
        <AppShell user={user} unreadCount={3} signOutAction={signOutAction}>
          <SampleBody title="Continue learning">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <CourseCard />
              <CourseCard />
            </div>
          </SampleBody>
        </AppShell>
      );
    case "studio":
      return (
        <StudioShell user={user} signOutAction={signOutAction}>
          <SampleBody title="My courses">
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              <CourseCard />
              <CourseCard />
            </div>
          </SampleBody>
        </StudioShell>
      );
    case "admin":
      return (
        <AdminShell user={admin} signOutAction={signOutAction}>
          <SampleBody title="Instructor applications">
            <p className="max-w-prose text-muted">4 applications are waiting for a decision.</p>
          </SampleBody>
        </AdminShell>
      );
  }
}

export default async function ShellPreviewPage({ params }: { params: Promise<{ kind: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();

  const { kind } = await params;
  if (!KINDS.includes(kind as Kind)) notFound();

  return renderShell(kind as Kind);
}
