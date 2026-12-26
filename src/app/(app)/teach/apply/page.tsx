import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, Card, NoAccess } from "@/components/ui";
import { ApplicationForm } from "@/features/teach/components/application-form";
import { getLatestApplication } from "@/features/teach/queries";
import { isInstructor, requireUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Apply to teach" };

export default async function ApplyToTeachPage() {
  const user = await requireUser("/teach/apply");
  const latest = isInstructor(user) ? null : await getLatestApplication(user.id);
  const pending = latest?.status === "pending" ? latest : null;
  const declined = latest?.status === "declined" ? latest : null;

  let body;
  if (isInstructor(user)) {
    body = (
      <Card className="flex flex-col items-start gap-3">
        <h2 className="text-xl">You can already teach on Krudex</h2>
        <p className="max-w-prose text-sm text-muted">There&apos;s nothing to apply for. Open the Studio to build or edit your courses.</p>
        <Button asChild>
          <Link href="/studio">Go to the Studio</Link>
        </Button>
      </Card>
    );
  } else if (pending) {
    body = (
      <Card as="section" aria-labelledby="status-heading" className="flex min-w-0 flex-col items-start gap-3">
        <Badge variant="warning">Under review</Badge>
        <h2 id="status-heading" className="text-xl">
          We&apos;re reviewing your application
        </h2>
        <p className="max-w-prose text-sm text-muted">
          You submitted it on {formatDate(pending.created_at)}. An admin will decide soon, and we&apos;ll send you a notification either way.
        </p>
        <p className="break-words text-sm text-text">
          <span className="font-medium">Your headline: </span>
          {pending.headline}
        </p>
      </Card>
    );
  } else if (user.suspended) {
    body = (
      <NoAccess
        title="You can't apply while your account is suspended"
        message="Suspended accounts can't submit applications. If you think this is a mistake, contact us and an admin will take a look."
        action={<Link className="font-medium text-accent underline-offset-4 hover:underline" href="/contact">Contact us</Link>}
      />
    );
  } else {
    body = (
      <>
        {declined && (
          <Card as="section" aria-labelledby="declined-heading" className="flex min-w-0 flex-col items-start gap-2 border-warning bg-warning-soft">
            <h2 id="declined-heading" className="text-lg">
              Your last application wasn&apos;t approved
            </h2>
            <p className="text-sm text-text">Decided on {formatDate(declined.decided_at ?? declined.created_at)}.</p>
            {declined.note && <p className="break-words text-sm text-text">Note from the reviewer: {declined.note}</p>}
            <p className="text-sm text-text">You&apos;re welcome to apply again with more detail.</p>
          </Card>
        )}
        <Card>
          <ApplicationForm />
        </Card>
      </>
    );
  }

  return (
    <div className="flex min-w-0 max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl">Apply to teach on Krudex</h1>
        <p className="text-muted">Tell us about your expertise. An admin reviews every application before you can publish courses.</p>
      </div>
      {body}
    </div>
  );
}
