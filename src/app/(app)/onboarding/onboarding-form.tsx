"use client";

import { useActionState, useState } from "react";
import { BookOpen, Briefcase, Code, Database, LayoutDashboard, Palette, PenLine, type LucideIcon } from "lucide-react";
import { OnboardingGoal, OnboardingInterests } from "@/components/art";
import { saveOnboarding } from "@/features/auth/actions";
import { ChoiceTile } from "@/features/auth/components/choice-tile";
import { FormAlert } from "@/features/auth/components/form-alert";
import { fieldError, formError, type FormState } from "@/features/auth/components/form-state";
import { SubmitButton } from "@/features/auth/components/submit-button";
import { TextLink } from "@/features/auth/components/text-link";

// Explicit map for the seeded glyphs (kebab-case Lucide names) so the bundle doesn't carry every icon.
const GLYPHS: Record<string, LucideIcon> = {
  database: Database,
  palette: Palette,
  code: Code,
  "layout-dashboard": LayoutDashboard,
  "pen-line": PenLine,
  briefcase: Briefcase,
};

const GOALS = [
  { minutes: 30, label: "30 minutes", hint: "Casual" },
  { minutes: 60, label: "1 hour", hint: "Steady" },
  { minutes: 120, label: "2 hours", hint: "Focused" },
  { minutes: 180, label: "3 hours", hint: "All in" },
] as const;

const DEFAULT_GOAL = 60;

type Category = { id: string; name: string; glyph: string };

export function OnboardingForm({
  categories,
  initialInterests,
  initialGoal,
}: {
  categories: Category[];
  initialInterests: string[];
  initialGoal: number | null;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveOnboarding, null);
  // Controlled, so the choices survive React resetting the form after a failed submit.
  const [interests, setInterests] = useState(initialInterests);
  const [goal, setGoal] = useState(initialGoal ?? DEFAULT_GOAL);
  const interestsError = fieldError(state, "interests");
  const goalError = fieldError(state, "weeklyGoalMin");

  return (
    <form action={action} noValidate className="flex flex-col gap-10">
      <fieldset className="relative flex min-w-0 flex-col gap-4">
        <legend className="mb-1 text-lg font-semibold text-text sm:pr-36">What do you want to learn?</legend>
        <p className="text-sm text-muted sm:pr-36">Pick one or more topics.</p>
        <OnboardingInterests className="pointer-events-none absolute right-0 top-0 hidden h-auto w-28 text-text sm:block" />
        <div className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 md:grid-cols-3">
          {categories.map((c) => {
            const Icon = GLYPHS[c.glyph] ?? BookOpen;
            return (
              <ChoiceTile
                key={c.id}
                type="checkbox"
                name="interests"
                value={c.id}
                checked={interests.includes(c.id)}
                onChange={(on) => setInterests((prev) => (on ? [...prev, c.id] : prev.filter((id) => id !== c.id)))}
                icon={<Icon strokeWidth={1.5} aria-hidden="true" className="size-5 shrink-0 text-muted" />}
              >
                {c.name}
              </ChoiceTile>
            );
          })}
        </div>
        {interestsError && (
          <p role="alert" className="text-sm font-medium text-danger">
            {interestsError}
          </p>
        )}
      </fieldset>

      <fieldset className="relative flex min-w-0 flex-col gap-4">
        <legend className="mb-1 text-lg font-semibold text-text sm:pr-36">How much time can you set aside each week?</legend>
        <p className="text-sm text-muted sm:pr-36">A goal, not a rule. Adjust it whenever you like.</p>
        <OnboardingGoal className="pointer-events-none absolute right-0 top-0 hidden h-auto w-28 text-text sm:block" />
        <div className="grid grid-cols-1 gap-3 min-[30rem]:grid-cols-2 md:grid-cols-4">
          {GOALS.map((g) => (
            <ChoiceTile
              key={g.minutes}
              type="radio"
              name="weeklyGoalMin"
              value={String(g.minutes)}
              checked={goal === g.minutes}
              onChange={() => setGoal(g.minutes)}
              hint={g.hint}
            >
              {g.label}
            </ChoiceTile>
          ))}
        </div>
        {goalError && (
          <p role="alert" className="text-sm font-medium text-danger">
            {goalError}
          </p>
        )}
      </fieldset>

      <div className="flex flex-col gap-4">
        <FormAlert message={formError(state)} />
        <div className="flex flex-wrap items-center gap-6">
          <SubmitButton>Start learning</SubmitButton>
          <TextLink href="/dashboard">
            Skip for now
          </TextLink>
        </div>
      </div>
    </form>
  );
}
