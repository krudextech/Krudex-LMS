"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import { startSearch, stepSearch } from "../binary-search";

const NUMBERS = [3, 8, 12, 17, 21, 26, 30, 34, 41, 47, 52, 58, 63, 70, 76];
const FIRST_TARGET = 63;

const times = (n: number) => (n === 1 ? "1 check" : `${n} checks`);

/** A taste of a lesson on the landing page: the visitor picks a number and halves the row until it is found. */
export function SearchDemo() {
  const [target, setTarget] = useState(FIRST_TARGET);
  const [state, setState] = useState(() => startSearch(NUMBERS.length));

  const last = state.checked.at(-1);
  const left = state.high - state.low + 1;
  const oneByOne = NUMBERS.indexOf(target) + 1;

  let message = `The numbers are in order. Check the middle one to rule out half of them.`;
  if (last !== undefined) {
    const value = NUMBERS[last];
    message = state.found
      ? `Found ${target} in ${times(state.checked.length)}. Going one by one from the left takes ${oneByOne}.`
      : value < target
        ? `${value} is too small, so it and everything to its left is out. ${left} left.`
        : `${value} is too big, so it and everything to its right is out. ${left} left.`;
  }

  const pick = (n: number) => {
    setTarget(n);
    setState(startSearch(NUMBERS.length));
  };

  return (
    <section aria-labelledby="demo-heading" className="flex min-w-0 flex-col gap-6 rounded-sheet border border-border bg-surface p-4 sm:p-8">
      <div className="flex flex-col gap-1">
        <h2 id="demo-heading" className="text-2xl">
          Find {target} in as few checks as you can
        </h2>
        <p className="text-sm text-muted">Tap any number to look for that one instead.</p>
      </div>

      <ul className="grid grid-cols-5 gap-2">
        {NUMBERS.map((n, i) => {
          const isTarget = n === target;
          const out = i < state.low || i > state.high;
          const found = state.found && isTarget;
          return (
            <li key={n}>
              <button
                type="button"
                aria-pressed={isTarget}
                onClick={() => pick(n)}
                className={cn(
                  "flex h-12 w-full items-center justify-center rounded-control border text-lg font-medium tabular-nums sm:h-14",
                  "transition-[color,background-color,border-color,scale] duration-[var(--duration-base)] ease-out",
                  found
                    ? "border-success bg-success-soft text-success"
                    : out
                      ? "scale-90 border-dashed border-border bg-transparent text-muted"
                      : isTarget
                        ? "border-accent bg-accent-soft text-accent"
                        : "border-border bg-surface-2 text-text hover:border-border-strong",
                )}
              >
                {n}
                {out && !found && <span className="sr-only">, ruled out</span>}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Three lines are reserved so the button does not move between steps. */}
      <p aria-live="polite" className="min-h-18 text-text sm:min-h-12">
        {message}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {state.found ? (
          <Button variant="secondary" onClick={() => pick(target)}>
            <RotateCcw strokeWidth={1.5} aria-hidden="true" className="size-4" />
            Start over
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => setState((s) => stepSearch(NUMBERS, target, s))}>
            Check the middle
          </Button>
        )}
        <p className="text-sm text-muted">{state.found ? "This is binary search." : state.checked.length > 0 && times(state.checked.length)}</p>
      </div>
    </section>
  );
}
