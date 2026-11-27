"use client";

import { useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Badge, Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";

type CourseTabsProps = {
  active: string;
  tabs: { value: string; label: string; count: number }[];
  /** The list for the active tab, rendered on the server. */
  children: ReactNode;
};

/** Tabs whose state is the `tab` URL parameter, so a tab can be linked to and survives a refresh. */
export function CourseTabs({ active, tabs, children }: CourseTabsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Tabs
      value={active}
      activationMode="manual"
      onValueChange={(value) =>
        startTransition(() => router.push(value === tabs[0].value ? "/admin/courses" : `/admin/courses?tab=${value}`))
      }
    >
      <TabsList aria-label="Course status">
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} className="inline-flex items-center gap-2">
            {t.label}
            <Badge variant={t.value === active ? "accent" : "neutral"}>{t.count}</Badge>
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent value={active} aria-busy={pending} className={pending ? "opacity-60" : undefined}>
        {children}
      </TabsContent>
    </Tabs>
  );
}
