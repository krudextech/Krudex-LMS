import type { Art, Edge, Node, Tone } from "../types";

/** One picture of a cartoon and everything that is said while it is on screen. */
export type Shot = { say: string; art: Art[]; nodes?: Node[]; edges?: Edge[] };
export type Story = { title: string; intro: string; shots: Shot[] };

const PEOPLE = ["asha", "ravi", "meera", "cook", "guide", "dada"];
type Extra = Partial<Omit<Art, "kind" | "x">>;
export const place = (kind: string): Art => ({ id: `place-${kind}`, kind, x: 0, y: 0 });
/** Something standing on the floor. Give `id` when a picture shows the same kind twice. */
export const on = (kind: string, x: number, extra: Extra = {}): Art => ({ id: kind, kind, x, y: 594, scale: PEOPLE.includes(kind) ? 1.1 : 1, ...extra });
export const chip = (id: string, x: number, y: number, text: string, tone: Tone = "active", w = 60 + text.length * 14): Node => ({ id, x, y, w, h: 54, text, tone });
export const arrows = (...pairs: string[]): Edge[] => pairs.map((p) => ({ id: p, from: p.split(">")[0], to: p.split(">")[1], tone: "active", arrow: true }));
