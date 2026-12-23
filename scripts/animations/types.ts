export type Tone = "idle" | "active" | "good" | "bad" | "muted" | "alt";
export type Node = { id: string; x: number; y: number; w: number; h: number; text: string; tone: Tone; round?: boolean };
export type Edge = { id: string; from: string; to: string; tone: Tone; arrow?: boolean; label?: string };
export type Label = { id: string; x: number; y: number; text: string; tone: Tone; size?: number; align?: "left" | "center" };
/** A picture from cartoon/art.ts. `walk` lists places to walk to one after another and ends at `x`. */
export type Art = { id: string; kind: string; x: number; y: number; scale?: number; flip?: boolean; pose?: string; carry?: string; text?: string; walk?: number[] };
/** One moment of an animation. The renderer moves every item from its place in the previous step to its place in this one. */
export type Step = { caption: string; nodes: Node[]; edges?: Edge[]; labels?: Label[]; art?: Art[] };
export type Scene = { title: string; intro: string; build: () => Step[] };
