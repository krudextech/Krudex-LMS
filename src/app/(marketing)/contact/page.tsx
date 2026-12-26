import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/features/support/components/contact-form";
import { Skeleton } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to the people who run Krudex about your account, a course, a certificate or teaching.",
  alternates: { canonical: "/contact" },
};

async function PrefilledForm() {
  const user = await getCurrentUser();
  return <ContactForm name={user?.fullName} email={user?.email} />;
}

// Not the form itself: text typed into it would be lost when the prefilled one replaces it.
function ContactFormSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading the contact form" className="flex flex-col gap-4">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-10 w-36" />
    </div>
  );
}

export default function ContactPage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-3">
        <h1 className="text-4xl">Contact us</h1>
        <p className="max-w-prose text-muted">
          A person reads every message and answers by email. You don&rsquo;t need an account, and you can write even if yours is suspended.
        </p>
      </header>
      <Suspense fallback={<ContactFormSkeleton />}>
        <PrefilledForm />
      </Suspense>
    </div>
  );
}
