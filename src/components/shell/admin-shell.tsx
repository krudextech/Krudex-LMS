import type { ReactNode } from "react";
import { ChartColumn, FileCheck, Mail, UserCheck, Users } from "lucide-react";
import { iconProps } from "./icon-props";
import { SidebarShell, type SidebarItem } from "./sidebar-shell";
import type { ShellUser } from "./user-menu";

const items: SidebarItem[] = [
  { href: "/admin/users", label: "Users", icon: <Users {...iconProps} /> },
  { href: "/admin/courses", label: "Course reviews", icon: <FileCheck {...iconProps} /> },
  { href: "/admin/applications", label: "Instructor applications", icon: <UserCheck {...iconProps} /> },
  { href: "/admin/messages", label: "Messages", icon: <Mail {...iconProps} /> },
  { href: "/admin/reports", label: "Reports", icon: <ChartColumn {...iconProps} /> },
];

type AdminShellProps = {
  user: ShellUser;
  signOutAction: () => void | Promise<void>;
  children: ReactNode;
};

export function AdminShell(props: AdminShellProps) {
  return <SidebarShell area="Admin" items={items} {...props} />;
}
