"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import {
  closestCenter,
  defaultDropAnimation,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, GripVertical, Plus, Trash2 } from "lucide-react";
import { EmptyStudio } from "@/components/art";
import { Button, EmptyState, Field, IconButton, Input, Select, Switch } from "@/components/ui";
import { cn } from "@/lib/cn";
import { formatDuration } from "@/lib/format";
import { EASE_DRAWER } from "@/lib/motion";
import { useMediaQuery } from "@/lib/use-media-query";
import { deleteLesson, deleteModule, reorderCurriculum, saveLesson, saveModule } from "../actions";
import { LESSON_KINDS } from "../schemas";
import type { CurriculumLesson, CurriculumModule } from "../queries";
import { ConfirmDialog } from "./confirm-dialog";
import { InlineText } from "./inline-text";
import { KindIcon, LESSON_KIND } from "./lesson-kind";
import { useSave } from "./use-save";

type Mods = CurriculumModule[];
type Ops = {
  courseId: string;
  busy: boolean;
  renameModule: (m: CurriculumModule, title: string) => Promise<boolean>;
  removeModule: (m: CurriculumModule) => Promise<void>;
  moveModule: (index: number, dir: -1 | 1) => void;
  addLesson: (m: CurriculumModule, title: string, kind: string) => Promise<boolean>;
  renameLesson: (m: CurriculumModule, l: CurriculumLesson, title: string) => Promise<boolean>;
  togglePreview: (m: CurriculumModule, l: CurriculumLesson, value: boolean) => Promise<void>;
  removeLesson: (m: CurriculumModule, l: CurriculumLesson) => Promise<void>;
  moveLesson: (m: CurriculumModule, l: CurriculumLesson, dir: -1 | 1) => void;
};

const orderOf = (mods: Mods) => mods.map((m) => ({ id: m.id, lessonIds: m.lessons.map((l) => l.id) }));
const moduleOfLesson = (mods: Mods, lessonId: string) => mods.find((m) => m.lessons.some((l) => l.id === lessonId));
const REDUCE = "(prefers-reduced-motion: reduce)";
const dropId = (moduleId: string) => `drop:${moduleId}`;

export function CurriculumBuilder({ courseId, initial }: { courseId: string; initial: Mods }) {
  const dndId = useId();
  const reduce = useMediaQuery(REDUCE);
  const [modules, setModules] = useState(initial);
  const [seen, setSeen] = useState(initial);
  // The server copy replaces the local one whenever it is refreshed (after every successful save).
  if (initial !== seen) {
    setSeen(initial);
    setModules(initial);
  }
  const [active, setActive] = useState<{ type: "module" | "lesson"; id: string } | null>(null);
  const beforeDrag = useRef<Mods>(initial);
  const { pending, run } = useSave();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  /** Shows `next` at once, then saves the full order; puts `prev` back with a toast if the save fails. */
  async function commit(prev: Mods, next: Mods) {
    setModules(next);
    if (JSON.stringify(orderOf(prev)) === JSON.stringify(orderOf(next))) return;
    const res = await run(() => reorderCurriculum(courseId, orderOf(next)), { success: "New order saved." });
    if (!res.ok) setModules(prev);
  }

  const nameOf = (id: string | number) => {
    const key = String(id).replace(/^drop:/, "");
    const m = modules.find((x) => x.id === key);
    if (m) return `module ${m.title}`;
    for (const mod of modules) {
      const l = mod.lessons.find((x) => x.id === key);
      if (l) return `lesson ${l.title}`;
    }
    return "item";
  };
  const announcements: Announcements = {
    onDragStart: ({ active: a }) => `Picked up ${nameOf(a.id)}.`,
    onDragOver: ({ active: a, over }) => (over ? `${nameOf(a.id)} is over ${nameOf(over.id)}.` : undefined),
    onDragEnd: ({ active: a, over }) => (over ? `Dropped ${nameOf(a.id)} over ${nameOf(over.id)}.` : `Dropped ${nameOf(a.id)}.`),
    onDragCancel: ({ active: a }) => `Cancelled. ${nameOf(a.id)} went back where it was.`,
  };

  // Modules only collide with modules; lessons with lessons and with empty-module drop zones.
  const collision: CollisionDetection = (args) => {
    const allowed = args.active.data.current?.type === "module" ? ["module"] : ["lesson", "drop"];
    return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => allowed.includes(c.data.current?.type)) });
  };

  function onDragStart({ active: a }: DragStartEvent) {
    beforeDrag.current = modules;
    setActive({ type: a.data.current?.type, id: String(a.id) });
  }

  function onDragOver({ active: a, over }: DragOverEvent) {
    if (!over || a.data.current?.type !== "lesson") return;
    setModules((prev) => {
      const from = moduleOfLesson(prev, String(a.id));
      const to =
        over.data.current?.type === "drop" ? prev.find((m) => m.id === over.data.current?.moduleId) : moduleOfLesson(prev, String(over.id));
      const lesson = from?.lessons.find((l) => l.id === a.id);
      if (!from || !to || !lesson || from.id === to.id) return prev;
      const overIndex = to.lessons.findIndex((l) => l.id === over.id);
      const translated = a.rect.current.translated;
      const below = overIndex >= 0 && translated && translated.top > over.rect.top + over.rect.height / 2;
      const at = overIndex >= 0 ? overIndex + (below ? 1 : 0) : to.lessons.length;
      return prev.map((m) =>
        m.id === from.id
          ? { ...m, lessons: m.lessons.filter((l) => l.id !== lesson.id) }
          : m.id === to.id
            ? { ...m, lessons: [...m.lessons.slice(0, at), lesson, ...m.lessons.slice(at)] }
            : m,
      );
    });
  }

  function onDragEnd({ active: a, over }: DragEndEvent) {
    setActive(null);
    let next = modules;
    if (over && a.id !== over.id) {
      if (a.data.current?.type === "module") {
        const from = modules.findIndex((m) => m.id === a.id);
        const to = modules.findIndex((m) => m.id === over.id);
        if (from >= 0 && to >= 0) next = arrayMove(modules, from, to);
      } else {
        const mod = moduleOfLesson(modules, String(a.id));
        const from = mod?.lessons.findIndex((l) => l.id === a.id) ?? -1;
        const to = mod?.lessons.findIndex((l) => l.id === over.id) ?? -1;
        if (mod && from >= 0 && to >= 0) next = modules.map((m) => (m.id === mod.id ? { ...m, lessons: arrayMove(m.lessons, from, to) } : m));
      }
    }
    void commit(beforeDrag.current, next);
  }

  function onDragCancel() {
    setActive(null);
    setModules(beforeDrag.current);
  }

  const patchLesson = (id: string, patch: Partial<CurriculumLesson>) =>
    setModules((prev) => prev.map((m) => ({ ...m, lessons: m.lessons.map((l) => (l.id === id ? { ...l, ...patch } : l)) })));

  const ops: Ops = {
    courseId,
    busy: pending,
    async renameModule(m, title) {
      const res = await run(() => saveModule({ courseId, id: m.id, title }), { success: "Module renamed." });
      if (res.ok) setModules((prev) => prev.map((x) => (x.id === m.id ? { ...x, title } : x)));
      return res.ok;
    },
    async removeModule(m) {
      const res = await run(() => deleteModule(courseId, m.id), { success: "Module deleted." });
      if (res.ok) setModules((prev) => prev.filter((x) => x.id !== m.id));
    },
    moveModule(index, dir) {
      void commit(modules, arrayMove(modules, index, index + dir));
    },
    async addLesson(m, title, kind) {
      const res = await run(() => saveLesson({ courseId, moduleId: m.id, title, kind: kind as CurriculumLesson["kind"] }), { success: "Lesson added." });
      if (res.ok) {
        const lesson: CurriculumLesson = { id: res.data.id, title, kind: kind as CurriculumLesson["kind"], durationSec: 0, isPreview: false, hasContent: false };
        setModules((prev) => prev.map((x) => (x.id === m.id ? { ...x, lessons: [...x.lessons, lesson] } : x)));
      }
      return res.ok;
    },
    async renameLesson(m, l, title) {
      const res = await run(() => saveLesson({ courseId, moduleId: m.id, id: l.id, title, kind: l.kind }), { success: "Lesson renamed." });
      if (res.ok) patchLesson(l.id, { title });
      return res.ok;
    },
    async togglePreview(m, l, value) {
      patchLesson(l.id, { isPreview: value });
      const res = await run(() => saveLesson({ courseId, moduleId: m.id, id: l.id, title: l.title, kind: l.kind, isPreview: value }), {
        success: value ? "Lesson is now a free preview." : "Lesson is no longer a free preview.",
      });
      if (!res.ok) patchLesson(l.id, { isPreview: !value });
    },
    async removeLesson(m, l) {
      const res = await run(() => deleteLesson(courseId, l.id), { success: "Lesson deleted." });
      if (res.ok) setModules((prev) => prev.map((x) => (x.id === m.id ? { ...x, lessons: x.lessons.filter((y) => y.id !== l.id) } : x)));
    },
    moveLesson(m, l, dir) {
      // Past the first or last lesson, the lesson moves into the neighbouring module.
      const mi = modules.findIndex((x) => x.id === m.id);
      const li = m.lessons.findIndex((x) => x.id === l.id);
      const without = (mod: CurriculumModule) => ({ ...mod, lessons: mod.lessons.filter((x) => x.id !== l.id) });
      let next: Mods;
      if (li + dir >= 0 && li + dir < m.lessons.length) {
        next = modules.map((x) => (x.id === m.id ? { ...x, lessons: arrayMove(x.lessons, li, li + dir) } : x));
      } else {
        const target = modules[mi + dir];
        if (!target) return;
        next = modules.map((x) =>
          x.id === m.id ? without(x) : x.id === target.id ? { ...x, lessons: dir < 0 ? [...x.lessons, l] : [l, ...x.lessons] } : x,
        );
      }
      void commit(modules, next);
    },
  };

  const activeTitle = active
    ? active.type === "module"
      ? modules.find((m) => m.id === active.id)?.title
      : modules.flatMap((m) => m.lessons).find((l) => l.id === active.id)?.title
    : null;

  const addModule = async (title: string) => {
    const res = await run(() => saveModule({ courseId, title }), { success: "Module added." });
    if (res.ok) setModules((prev) => [...prev, { id: res.data.id, title, lessons: [] }]);
    return res.ok;
  };

  if (modules.length === 0) {
    return (
      <EmptyState
        titleAs="h2"
        illustration={<EmptyStudio />}
        title="Add your first module"
        description="Modules are the sections of your course. Give the first one a title, then add lessons to it."
        action={<AddModule onAdd={addModule} />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <DndContext
        id={dndId}
        sensors={sensors}
        collisionDetection={collision}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              "To move this item, press Space, then use the arrow keys to move it. Press Space again to drop it, or Escape to cancel. The Move up and Move down buttons do the same without dragging.",
          },
        }}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
      >
        <SortableContext items={modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
          <ol className="flex flex-col gap-6">
            {modules.map((m, i) => (
              <ModuleSection key={m.id} module={m} index={i} last={i === modules.length - 1} ops={ops} />
            ))}
          </ol>
        </SortableContext>
        <DragOverlay dropAnimation={{ ...defaultDropAnimation, duration: reduce ? 0 : 250, easing: EASE_DRAWER }}>
          {activeTitle ? (
            <div className="rounded-control border border-border-strong bg-surface px-4 py-3 font-medium text-text shadow-overlay">{activeTitle}</div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <AddModule onAdd={addModule} />
    </div>
  );
}

function DragHandle({ label, setActivatorNodeRef, listeners, attributes }: { label: string } & Pick<ReturnType<typeof useSortable>, "setActivatorNodeRef" | "listeners" | "attributes">) {
  return (
    <button
      type="button"
      ref={setActivatorNodeRef}
      aria-label={label}
      {...attributes}
      {...listeners}
      className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-control text-muted hover:bg-surface-2 hover:text-text active:cursor-grabbing"
    >
      <GripVertical strokeWidth={1.5} aria-hidden="true" className="size-5" />
    </button>
  );
}

function MoveButtons({ onUp, onDown, noun, upDisabled, downDisabled }: { onUp: () => void; onDown: () => void; noun: string; upDisabled: boolean; downDisabled: boolean }) {
  return (
    <>
      <IconButton size="sm" label={`Move ${noun} up`} disabled={upDisabled} onClick={onUp}>
        <ArrowUp strokeWidth={1.5} aria-hidden="true" className="size-4" />
      </IconButton>
      <IconButton size="sm" label={`Move ${noun} down`} disabled={downDisabled} onClick={onDown}>
        <ArrowDown strokeWidth={1.5} aria-hidden="true" className="size-4" />
      </IconButton>
    </>
  );
}

function ModuleSection({ module: m, index, last, ops }: { module: CurriculumModule; index: number; last: boolean; ops: Ops }) {
  const reduce = useMediaQuery(REDUCE);
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: m.id,
    data: { type: "module" },
    transition: reduce ? null : { duration: 200, easing: EASE_DRAWER },
  });
  const lessonCount = m.lessons.length;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("rounded-card border border-border bg-surface", isDragging && "opacity-40")}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-border p-3 sm:px-4">
        <DragHandle label={`Reorder module ${m.title}`} setActivatorNodeRef={setActivatorNodeRef} attributes={attributes} listeners={listeners} />
        <span className="text-sm text-muted">Module {index + 1}</span>
        <InlineText value={m.title} label="module title" onSave={(t) => ops.renameModule(m, t)} className="min-w-0 flex-1 basis-48" textClassName="text-lg" />
        <span className="text-sm text-muted">
          {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}
        </span>
        <div className="ml-auto flex items-center">
          <MoveButtons noun={`module ${m.title}`} onUp={() => ops.moveModule(index, -1)} onDown={() => ops.moveModule(index, 1)} upDisabled={ops.busy || index === 0} downDisabled={ops.busy || last} />
          <ConfirmDialog
            danger
            title="Delete this module?"
            description={
              lessonCount > 0
                ? `“${m.title}” and its ${lessonCount} ${lessonCount === 1 ? "lesson" : "lessons"}, including their quizzes and files, will be permanently deleted.`
                : `“${m.title}” will be permanently deleted.`
            }
            confirmLabel="Delete module"
            onConfirm={() => ops.removeModule(m)}
            trigger={
              <IconButton size="sm" label={`Delete module ${m.title}`}>
                <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
              </IconButton>
            }
          />
        </div>
      </div>
      <div className="flex flex-col gap-3 p-3 sm:px-4">
        {lessonCount === 0 ? (
          <EmptyModule moduleId={m.id} />
        ) : (
          <SortableContext items={m.lessons.map((l) => l.id)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col divide-y divide-border">
              {m.lessons.map((l, li) => (
                <LessonRow key={l.id} module={m} lesson={l} first={index === 0 && li === 0} last={last && li === lessonCount - 1} ops={ops} />
              ))}
            </ul>
          </SortableContext>
        )}
        <AddLesson onAdd={(title, kind) => ops.addLesson(m, title, kind)} />
      </div>
    </li>
  );
}

function EmptyModule({ moduleId }: { moduleId: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: dropId(moduleId), data: { type: "drop", moduleId } });
  return (
    <p
      ref={setNodeRef}
      className={cn("rounded-control border border-dashed border-border-strong p-4 text-sm text-muted", isOver && "border-accent bg-accent-soft")}
    >
      No lessons yet. Add one below, or drag a lesson here.
    </p>
  );
}

function LessonRow({ module: m, lesson: l, first, last, ops }: { module: CurriculumModule; lesson: CurriculumLesson; first: boolean; last: boolean; ops: Ops }) {
  const reduce = useMediaQuery(REDUCE);
  const { setNodeRef, setActivatorNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({
    id: l.id,
    data: { type: "lesson" },
    transition: reduce ? null : { duration: 200, easing: EASE_DRAWER },
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("flex flex-col gap-2 bg-surface py-3", isDragging && "opacity-40")}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        <DragHandle label={`Reorder lesson ${l.title}`} setActivatorNodeRef={setActivatorNodeRef} attributes={attributes} listeners={listeners} />
        <KindIcon kind={l.kind} />
        <span className="sr-only">{LESSON_KIND[l.kind]?.label}: </span>
        <InlineText value={l.title} label="lesson title" onSave={(t) => ops.renameLesson(m, l, t)} className="min-w-0 flex-1 basis-40" />
        <Button asChild size="sm" variant="secondary">
          <Link href={`/studio/courses/${ops.courseId}/lessons/${l.id}`}>
            Edit<span className="sr-only"> lesson {l.title}</span>
          </Link>
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-11 text-sm">
        <span className="w-24 text-muted">{l.durationSec > 0 ? formatDuration(l.durationSec) : "No duration"}</span>
        <span className="inline-flex w-36 items-center gap-2 text-text">
          <span aria-hidden="true" className={cn("size-2 rounded-full", l.hasContent ? "bg-success" : "bg-warning")} />
          {l.hasContent ? "Content added" : "Needs content"}
        </span>
        <Switch label={<span className="text-sm">Free preview</span>} checked={l.isPreview} onCheckedChange={(v) => ops.togglePreview(m, l, v)} />
        <div className="ml-auto flex items-center">
          <MoveButtons noun={`lesson ${l.title}`} onUp={() => ops.moveLesson(m, l, -1)} onDown={() => ops.moveLesson(m, l, 1)} upDisabled={ops.busy || first} downDisabled={ops.busy || last} />
          <ConfirmDialog
            danger
            title="Delete this lesson?"
            description={`“${l.title}” and its content, quiz questions and files will be permanently deleted. Learner progress on it is lost.`}
            confirmLabel="Delete lesson"
            onConfirm={() => ops.removeLesson(m, l)}
            trigger={
              <IconButton size="sm" label={`Delete lesson ${l.title}`}>
                <Trash2 strokeWidth={1.5} aria-hidden="true" className="size-4" />
              </IconButton>
            }
          />
        </div>
      </div>
    </li>
  );
}

function AddLesson({ onAdd }: { onAdd: (title: string, kind: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<string>("video");
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <div>
        <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
          <Plus strokeWidth={1.5} aria-hidden="true" className="size-4" />
          Add lesson
        </Button>
      </div>
    );
  }
  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        setBusy(true);
        if (await onAdd(title.trim(), kind)) setTitle("");
        setBusy(false);
      }}
    >
      <Field label="Lesson title" className="min-w-0 flex-1 basis-48">
        <Input autoFocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)} />
      </Field>
      <Field label="Type" className="w-full sm:w-44">
        <Select value={kind} onChange={(e) => setKind(e.target.value)}>
          {LESSON_KINDS.map((k) => (
            <option key={k} value={k}>
              {LESSON_KIND[k].label}
            </option>
          ))}
        </Select>
      </Field>
      <Button type="submit" variant="secondary" loading={busy} disabled={!title.trim()}>
        Add lesson
      </Button>
      <Button variant="ghost" onClick={() => setOpen(false)}>
        Done
      </Button>
    </form>
  );
}

function AddModule({ onAdd }: { onAdd: (title: string) => Promise<boolean> }) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="flex w-full max-w-xl flex-wrap items-end gap-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!title.trim()) return;
        setBusy(true);
        if (await onAdd(title.trim())) setTitle("");
        setBusy(false);
      }}
    >
      <Field label="New module title" className="min-w-0 flex-1 basis-56">
        <Input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="Getting started" />
      </Field>
      <Button type="submit" loading={busy} disabled={!title.trim()}>
        <Plus strokeWidth={1.5} aria-hidden="true" className="size-5" />
        Add module
      </Button>
    </form>
  );
}
