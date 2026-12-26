"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Field, Input, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { setStudyDays, setTargetDate } from "../actions";
import { WEEKDAYS } from "../schedule";

export function TargetDateForm({ courseId, targetDate, today }: { courseId: string; targetDate: string | null; today: string }) {
  const router = useRouter();
  const { toast } = useToast();
  // The field keeps its own value: a date typed before React has loaded would be missing from state.
  const field = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(next: string | null) {
    setPending(true);
    const res = await setTargetDate(courseId, next);
    setPending(false);
    setError(res.ok ? null : res.error.message);
    if (!res.ok) return;
    if (next === null && field.current) field.current.value = "";
    toast({ title: next ? "Finish date saved" : "Finish date removed", variant: "success" });
    router.refresh();
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const date = field.current?.value;
        if (date) void save(date);
        else setError("Pick a date first.");
      }}
      className="flex flex-col gap-3"
    >
      <Field label="Finish by" error={error}>
        <Input ref={field} type="date" min={today} defaultValue={targetDate ?? ""} />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" variant="secondary" loading={pending}>
          Save date
        </Button>
        {targetDate && (
          <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => void save(null)}>
            Remove date
          </Button>
        )}
      </div>
    </form>
  );
}

export function StudyDaysForm({ studyDays }: { studyDays: number[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [days, setDays] = useState(studyDays);
  const [pending, setPending] = useState(false);

  async function toggle(day: number) {
    const previous = days;
    const next = days.includes(day) ? days.filter((d) => d !== day) : [...days, day];
    setDays(next);
    setPending(true);
    const res = await setStudyDays(next);
    setPending(false);
    if (res.ok) return router.refresh();
    setDays(previous);
    toast({ title: "Couldn't save your study days", description: res.error.message, variant: "danger" });
  }

  return (
    <div role="group" aria-label="Study days" className="grid grid-cols-7 gap-1">
      {WEEKDAYS.map((name, i) => {
        const on = days.includes(i + 1);
        return (
          <button
            key={name}
            type="button"
            aria-pressed={on}
            disabled={pending}
            onClick={() => void toggle(i + 1)}
            className={cn("h-10 rounded-control border text-sm font-medium", on ? "border-accent bg-accent-soft text-accent" : "border-border text-muted hover:bg-surface-2")}
          >
            <span aria-hidden="true">{name.slice(0, 2)}</span>
            <span className="sr-only">{name}</span>
          </button>
        );
      })}
    </div>
  );
}
