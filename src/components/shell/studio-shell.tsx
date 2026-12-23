import type { ReactNode } from "react";
import { ArrowLeft, ClipboardCheck, Library, MessageCircleQuestion } from "lucide-react";
import { iconProps } from "./icon-props";
import { SidebarShell, type SidebarItem } from "./sidebar-shell";
import type { ShellUser } from "./user-menu";

const items: SidebarItem[] = [
  { href: "/studio", label: "My courses", icon: <Library {...iconProps} />, end: true },
  { href: "/studio/grading", label: "Grading", icon: <ClipboardCheck {...iconProps} /> },
  { href: "/studio/questions", label: "Questions", icon: <MessageCircleQuestion {...iconProps} /> },
  { href: "/dashboard", label: "Back to learning", icon: <ArrowLeft {...iconProps} />, separated: true },
];

type StudioShellProps = {
  user: ShellUser;
  signOutAction: () => void | Promise<void>;
  children: ReactNode;
};

export function StudioShell(props: StudioShellProps) {
  return <SidebarShell area="Studio" items={items} {...props} />;
}
