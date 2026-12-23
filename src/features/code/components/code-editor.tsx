"use client";

import { useEffect, useRef } from "react";
import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, indentUnit, syntaxHighlighting } from "@codemirror/language";
import { Compartment, EditorState } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { tags as t } from "@lezer/highlight";
import { basicSetup } from "codemirror";
import type { CodeLanguage } from "@/features/learning/queries";

// Uses the design tokens, so the editor follows the light and dark themes.
const theme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "var(--surface)", color: "var(--text)", fontSize: "var(--text-sm)" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.6" },
  ".cm-content": { caretColor: "var(--accent)", padding: "var(--space-3) 0" },
  ".cm-gutters": { backgroundColor: "var(--surface)", color: "var(--text-muted)", border: "none" },
  ".cm-activeLine, .cm-activeLineGutter": { backgroundColor: "var(--surface-2)" },
  "&.cm-focused": { outline: "none" },
  "&.cm-focused .cm-cursor": { borderLeftColor: "var(--accent)" },
  "&.cm-focused .cm-selectionBackground, .cm-selectionBackground": { backgroundColor: "var(--accent-soft) !important" },
  ".cm-tooltip": { backgroundColor: "var(--surface)", color: "var(--text)", border: "1px solid var(--border)" },
});
const highlight = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.controlKeyword, t.definitionKeyword], color: "var(--accent)", fontWeight: "600" },
  { tag: [t.string, t.special(t.string)], color: "var(--success)" },
  { tag: [t.number, t.bool, t.null], color: "var(--warning)" },
  { tag: t.comment, color: "var(--text-muted)", fontStyle: "italic" },
  { tag: t.invalid, color: "var(--danger)" },
]);

const languageOf = (l: CodeLanguage) => (l === "python" ? [python(), indentUnit.of("    ")] : [javascript(), indentUnit.of("  ")]);

type CodeEditorProps = { language: CodeLanguage; value: string; onChange: (value: string) => void; onRun: () => void; readOnly?: boolean; label: string };

export function CodeEditor({ language, value, onChange, onRun, readOnly = false, label }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const handlers = useRef({ onChange, onRun });
  const languageSlot = useRef(new Compartment());
  const initial = useRef({ value, language, readOnly, label });

  useEffect(() => {
    handlers.current = { onChange, onRun };
  });

  useEffect(() => {
    const first = initial.current;
    const editor = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: first.value,
        extensions: [
          keymap.of([{ key: "Mod-Enter", run: () => (handlers.current.onRun(), true) }, indentWithTab]),
          basicSetup,
          languageSlot.current.of(languageOf(first.language)),
          theme,
          syntaxHighlighting(highlight),
          EditorState.readOnly.of(first.readOnly),
          EditorView.contentAttributes.of({ "aria-label": first.label }),
          EditorView.updateListener.of((u) => u.docChanged && handlers.current.onChange(u.state.doc.toString())),
        ],
      }),
    });
    view.current = editor;
    return () => editor.destroy();
  }, []);

  // Outside changes only: switching language, or resetting to the starter code.
  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    const current = editor.state.doc.toString();
    editor.dispatch({
      changes: current === value ? undefined : { from: 0, to: current.length, insert: value },
      effects: languageSlot.current.reconfigure(languageOf(language)),
    });
  }, [value, language]);

  return <div ref={host} data-no-shortcuts className="h-full min-h-0 overflow-hidden" />;
}
