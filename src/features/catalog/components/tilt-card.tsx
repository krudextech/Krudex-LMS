"use client";

import type { PointerEvent, ReactNode } from "react";
import { tiltFor } from "./tilt";

const FINE_POINTER = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Leans its child a few degrees toward a mouse. Writes CSS variables straight to the element, so there is no re-render. */
export function TiltCard({ children }: { children: ReactNode }) {
  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || !matchMedia(FINE_POINTER).matches || matchMedia(REDUCED_MOTION).matches) return;
    const el = e.currentTarget;
    const { rx, ry } = tiltFor(e.clientX, e.clientY, el.getBoundingClientRect());
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
  }
  function onLeave(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  }
  return (
    <div className="krx-tilt h-full" onPointerMove={onMove} onPointerLeave={onLeave}>
      {children}
    </div>
  );
}
