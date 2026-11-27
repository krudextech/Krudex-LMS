import type { Metadata } from "next";
import { GradingView } from "@/features/studio/components/grading/grading-view";

export const metadata: Metadata = { title: "Grading" };

export default function GradingPage({ searchParams }: PageProps<"/studio/grading">) {
  return <GradingView searchParams={searchParams} />;
}
