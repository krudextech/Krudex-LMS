import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { VerifyForm } from "@/features/catalog/components/verify-form";

export const metadata: Metadata = {
  title: "Verify a certificate",
  description: "Check that a Krudex certificate is genuine by entering the code printed on it.",
  alternates: { canonical: "/verify" },
};

// Reads searchParams, so it sits behind Suspense; the form submits here and we forward to the canonical /verify/CODE URL.
async function ForwardCode({ searchParams }: { searchParams: PageProps<"/verify">["searchParams"] }) {
  const raw = (await searchParams).code;
  const code = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  if (code) redirect(`/verify/${encodeURIComponent(code.slice(0, 32))}`);
  return null;
}

export default function VerifyPage({ searchParams }: PageProps<"/verify">) {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-start gap-6 px-4 py-12">
      <h1 className="text-4xl">Verify a certificate</h1>
      <p className="max-w-prose text-muted">
        Every Krudex certificate has a code. Enter it here to confirm who earned it, for which course, and when.
      </p>
      <VerifyForm />
      <Suspense>
        <ForwardCode searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
