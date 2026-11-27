"use client";

import Link from "next/link";
import { LogOut, Settings, Shield, SquarePen } from "lucide-react";
import type { Database } from "@/lib/database.types";
import {
  Avatar,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui";
import { iconProps } from "./icon-props";

export type ShellUser = {
  fullName: string;
  avatarUrl?: string | null;
  role: Database["public"]["Enums"]["user_role"];
};

type UserMenuProps = {
  user: ShellUser;
  /** Server action that ends the session. */
  signOutAction: () => void | Promise<void>;
};

export function UserMenu({ user, signOutAction }: UserMenuProps) {
  const canTeach = user.role === "instructor" || user.role === "admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full p-1 hover:bg-surface-2"
        >
          <Avatar name={user.fullName} src={user.avatarUrl} alt={`Account menu for ${user.fullName}`} size="sm" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>
          <span className="block truncate font-medium text-text">{user.fullName}</span>
          <span className="block text-xs capitalize text-muted">{user.role}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings {...iconProps} />
            Settings
          </Link>
        </DropdownMenuItem>
        {canTeach && (
          <DropdownMenuItem asChild>
            <Link href="/studio">
              <SquarePen {...iconProps} />
              Studio
            </Link>
          </DropdownMenuItem>
        )}
        {user.role === "admin" && (
          <DropdownMenuItem asChild>
            <Link href="/admin/users">
              <Shield {...iconProps} />
              Admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <form action={signOutAction}>
          {/* Keep the menu mounted on select; unmounting it first would cancel the form submit. */}
          <DropdownMenuItem asChild onSelect={(event) => event.preventDefault()}>
            <button type="submit">
              <LogOut {...iconProps} />
              Log out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
