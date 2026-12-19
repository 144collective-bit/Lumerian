// The squared circle, the alchemists' sign of the Philosophers' Stone: a circle, the triangle drawn in it, the square
// standing on the triangle's base, and the circle drawn in the square. Used on Home's Alchemy door, in the menu and
// on the Alchemy page, so all three are the same figure.

export interface Stone {
  /** The outer circle, the triangle, the square and the inner circle, each one path. */
  outer: string; tri: string; square: string; inner: string;
  /** The inner circle's centre and radius, for anything placed in it. */
  core: { x: number; y: number; r: number };
}

const f = (n: number) => (Math.round(n * 100) / 100).toString();
/** A circle as two half arcs, from the top round by the right and back (one arc cannot end where it starts). */
const circle = (x: number, y: number, r: number) => `M${f(x)} ${f(y - r)}A${f(r)} ${f(r)} 0 1 1 ${f(x)} ${f(y + r)}A${f(r)} ${f(r)} 0 1 1 ${f(x)} ${f(y - r)}Z`;

/** The figure about (cx, cy) with outer radius R. */
export function stone(cx: number, cy: number, R: number): Stone {
  const half = (R * Math.sqrt(3)) / 2, base = cy + R / 2, side = 2 * half, height = 1.5 * R;
  const s = (side * height) / (side + height);   // the largest square standing on the base of the triangle
  const top = base - s, r = s / 2;
  return {
    outer: circle(cx, cy, R),
    tri: `M${f(cx)} ${f(cy - R)}L${f(cx + half)} ${f(base)}L${f(cx - half)} ${f(base)}Z`,
    square: `M${f(cx - r)} ${f(top)}L${f(cx + r)} ${f(top)}L${f(cx + r)} ${f(base)}L${f(cx - r)} ${f(base)}Z`,
    inner: circle(cx, top + r, r),
    core: { x: cx, y: top + r, r },
  };
}
