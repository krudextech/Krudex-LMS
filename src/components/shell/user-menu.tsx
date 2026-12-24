"use client";

import Link from "next/link";
import { Bookmark, ChevronDown, GraduationCap, House, LogOut, NotebookPen, Presentation, Settings, Shield, SquarePen, type LucideIcon } from "lucide-react";
import type { Database } from "@/lib/database.types";
import type { ThemeChoice } from "@/lib/theme";
import {
  applyTheme,
  Avatar,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  THEME_OPTIONS,
  useTheme,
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

function MenuLink({ href, Icon, children }: { href: string; Icon: LucideIcon; children: string }) {
  return (
    <DropdownMenuItem asChild>
      <Link href={href}>
        <Icon {...iconProps} />
        {children}
      </Link>
    </DropdownMenuItem>
  );
}

export function UserMenu({ user, signOutAction }: UserMenuProps) {
  const theme = useTheme();
  const canTeach = user.role === "instructor" || user.role === "admin";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="inline-flex shrink-0 items-center gap-1 rounded-full p-1 text-muted hover:bg-surface-2 hover:text-text">
          <Avatar name={user.fullName} src={user.avatarUrl} alt={`Account menu for ${user.fullName}`} size="sm" />
          <ChevronDown strokeWidth={1.5} aria-hidden="true" className="size-4 max-md:hidden" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64 max-h-(--radix-dropdown-menu-content-available-height) overflow-y-auto">
        <DropdownMenuLabel className="flex items-center gap-3">
          <Avatar name={user.fullName} src={user.avatarUrl} alt="" />
          <span className="min-w-0">
            <span className="block truncate font-medium text-text">{user.fullName}</span>
            <span className="block text-xs capitalize text-muted">{user.role}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <MenuLink href="/dashboard" Icon={House}>Dashboard</MenuLink>
        <MenuLink href="/grades" Icon={GraduationCap}>Grades</MenuLink>
        <MenuLink href="/notes" Icon={NotebookPen}>Notes</MenuLink>
        <MenuLink href="/saved" Icon={Bookmark}>Saved</MenuLink>
        <DropdownMenuSeparator />
        {canTeach ? <MenuLink href="/studio" Icon={SquarePen}>Studio</MenuLink> : <MenuLink href="/teach" Icon={Presentation}>Teach on Krudex</MenuLink>}
        {user.role === "admin" && <MenuLink href="/admin/users" Icon={Shield}>Admin</MenuLink>}
        <MenuLink href="/settings" Icon={Settings}>Settings</MenuLink>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="pb-1 text-xs text-muted">Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup aria-label="Theme" value={theme} onValueChange={(value) => applyTheme(value as ThemeChoice)} className="flex gap-1 px-2 pb-1">
          {THEME_OPTIONS.map(({ value, label, Icon }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <Icon {...iconProps} />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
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
