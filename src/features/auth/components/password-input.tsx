"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { IconButton, Input } from "@/components/ui";
import { cn } from "@/lib/cn";

/** Forwards every prop to Input, so it works as a Field child. */
export function PasswordInput({ className, ...props }: Omit<ComponentProps<typeof Input>, "type">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className={cn("pr-11", className)} />
      <IconButton
        label={shown ? "Hide password" : "Show password"}
        size="sm"
        onClick={() => setShown((s) => !s)}
        className="absolute right-1 top-1"
      >
        <Icon strokeWidth={1.5} aria-hidden="true" className="size-4" />
      </IconButton>
    </div>
  );
}
