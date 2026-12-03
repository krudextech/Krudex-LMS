type Rect = { left: number; top: number; width: number; height: number };

const clamp = (n: number) => Math.max(-1, Math.min(1, n));

/** Degrees to rotate a card so it leans toward the pointer: x/y are client coordinates, rect is the card's box. */
export function tiltFor(x: number, y: number, rect: Rect, max = 4): { rx: number; ry: number } {
  if (rect.width <= 0 || rect.height <= 0) return { rx: 0, ry: 0 };
  const nx = clamp(((x - rect.left) / rect.width) * 2 - 1);
  const ny = clamp(((y - rect.top) / rect.height) * 2 - 1);
  // `|| 0` turns -0 into 0.
  return { rx: -ny * max || 0, ry: nx * max || 0 };
}
