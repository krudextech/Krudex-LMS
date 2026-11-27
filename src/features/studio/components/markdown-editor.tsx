"use client";

import { useState } from "react";
import { Button, Tabs, TabsContent, TabsList, TabsTrigger, Textarea } from "@/components/ui";
import { Markdown } from "@/components/markdown";
import { saveLessonContent } from "../actions";
import { SaveMessage } from "./save-message";
import { useSave, useUnsavedWarning } from "./use-save";

const MAX = 100000;

type Props = { lessonId: string; initial: string; label: string; hint: string };

export function MarkdownEditor({ lessonId, initial, label, hint }: Props) {
  const [value, setValue] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const { pending, status, run } = useSave();
  const dirty = value !== saved;
  useUnsavedWarning(dirty);

  async function save() {
    const res = await run(() => saveLessonContent({ lessonId, bodyMd: value }), { inline: true, success: "Content saved." });
    if (res.ok) setSaved(value);
  }

  return (
    <div className="flex flex-col gap-3">
      <p id={`${lessonId}-md-hint`} className="text-sm text-muted">
        {hint}
      </p>
      <Tabs defaultValue="write">
        <TabsList aria-label={`${label} editor mode`}>
          <TabsTrigger value="write">Write</TabsTrigger>
          <TabsTrigger value="preview">Preview</TabsTrigger>
        </TabsList>
        <TabsContent value="write">
          <Textarea
            aria-label={label}
            aria-describedby={`${lessonId}-md-hint`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="min-h-96 font-mono text-sm"
            spellCheck
          />
        </TabsContent>
        <TabsContent value="preview">
          <div className="min-h-96 rounded-control border border-border p-4">
            {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-muted">Nothing to preview yet. Write something in the Write tab.</p>}
          </div>
        </TabsContent>
      </Tabs>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} loading={pending} disabled={value.length > MAX}>
          Save content
        </Button>
        <SaveMessage status={status} dirty={dirty && !pending} />
        <p className={value.length > MAX ? "ml-auto text-sm font-medium text-danger" : "ml-auto text-sm text-muted"}>
          {value.length.toLocaleString("en")} / {MAX.toLocaleString("en")} characters
        </p>
      </div>
    </div>
  );
}
