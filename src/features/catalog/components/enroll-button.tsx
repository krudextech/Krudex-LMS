"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { enroll } from "@/features/learning/actions";

export function EnrollButton({ courseId, slug }: { courseId: string; slug: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  function onClick() {
    startTransition(async () => {
      const res = await enroll(courseId);
      if (!res.ok) {
        toast({ title: "Couldn't enroll", description: res.error.message, variant: "danger" });
        return;
      }
      // The player resumes from the first lesson; without lessons yet, /learn/{slug} explains that.
      router.push(res.data.firstLessonId ? `/learn/${slug}/${res.data.firstLessonId}` : `/learn/${slug}`);
    });
  }

  return (
    <Button onClick={onClick} loading={pending} className="w-full">
      Enroll — it&rsquo;s free
    </Button>
  );
}
