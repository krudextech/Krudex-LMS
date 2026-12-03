import type { CSSProperties } from "react";

const fmt = new Intl.NumberFormat("en");

/** A number that counts up from 0 in CSS alone (see `.krx-count`). Screen readers get the final number at once. */
export function CountUp({ value }: { value: number }) {
  // Four-digit numbers would make the counting text change width mid-animation; they just show.
  if (value >= 1000) return <span className="tabular-nums">{fmt.format(value)}</span>;
  return (
    <>
      <span className="sr-only">{fmt.format(value)}</span>
      <span aria-hidden="true" className="krx-count tabular-nums" style={{ "--krx-to": value } as CSSProperties} />
    </>
  );
}
