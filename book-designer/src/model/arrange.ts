import type { Element } from './types';

/** Choosing and arranging several items at once. Items in a group count as one. */
export interface Box { x: number; y: number; w: number; h: number }

/** The upright box around an item, as it looks once turned. */
export function boundsOf(el: Element): Box {
  if (!el.rotation) return { x: el.x, y: el.y, w: el.w, h: el.h };
  const a = (el.rotation * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const w = el.w * c + el.h * s, h = el.w * s + el.h * c;
  return { x: el.x + (el.w - w) / 2, y: el.y + (el.h - h) / 2, w, h };
}

export function around(boxes: Box[]): Box {
  const x = Math.min(...boxes.map((b) => b.x)), y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.w)) - x, h: Math.max(...boxes.map((b) => b.y + b.h)) - y };
}

/** The ids, with the rest of any group they belong to. */
export function withGroups(els: readonly Element[], ids: readonly string[]): string[] {
  const groups = new Set(els.filter((e) => e.group && ids.includes(e.id)).map((e) => e.group));
  if (!groups.size) return [...ids];
  const all = new Set(ids);
  for (const e of els) if (e.group && groups.has(e.group)) all.add(e.id);
  return [...all];
}

/** The items as units to arrange: each group, and each item outside one. */
export function units(els: readonly Element[]): { ids: string[]; box: Box }[] {
  const by = new Map<string, Element[]>();
  for (const e of els) {
    const k = e.group ? `g:${e.group}` : e.id;
    by.set(k, [...(by.get(k) ?? []), e]);
  }
  return [...by.values()].map((m) => ({ ids: m.map((e) => e.id), box: around(m.map(boundsOf)) }));
}

export type Moves = Map<string, { dx: number; dy: number }>;

/** Equal gaps between the items across or down, with the outermost two staying where they are. */
export function spaceEvenly(els: readonly Element[], axis: 'x' | 'y'): Moves {
  const side = axis === 'x' ? 'w' : 'h', out: Moves = new Map();
  const list = units(els).sort((a, b) => a.box[axis] + a.box[side] / 2 - (b.box[axis] + b.box[side] / 2));
  if (list.length < 3) return out;
  const whole = around(list.map((u) => u.box));
  const gap = (whole[side] - list.reduce((t, u) => t + u.box[side], 0)) / (list.length - 1);
  let at = whole[axis];
  for (const u of list) {
    const d = at - u.box[axis];
    for (const id of u.ids) out.set(id, axis === 'x' ? { dx: d, dy: 0 } : { dx: 0, dy: d });
    at += u.box[side] + gap;
  }
  return out;
}

export type Edge = 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom';

/** Line the items up with each other, on one side or through the middle of the box around them all. */
export function lineUp(els: readonly Element[], how: Edge): Moves {
  const list = units(els), out: Moves = new Map();
  if (list.length < 2) return out;
  const w = around(list.map((u) => u.box));
  for (const { ids, box: b } of list) {
    const m = { dx: 0, dy: 0 };
    if (how === 'left') m.dx = w.x - b.x;
    else if (how === 'right') m.dx = w.x + w.w - (b.x + b.w);
    else if (how === 'hcenter') m.dx = w.x + w.w / 2 - (b.x + b.w / 2);
    else if (how === 'top') m.dy = w.y - b.y;
    else if (how === 'bottom') m.dy = w.y + w.h - (b.y + b.h);
    else m.dy = w.y + w.h / 2 - (b.y + b.h / 2);
    for (const id of ids) out.set(id, m);
  }
  return out;
}

/** Something behind the page's content: locked, or most of the page in size. Dragging from it draws a box instead of moving it. */
export const isBackdrop = (el: Element, page: { w: number; h: number }) => Boolean(el.locked) || el.w * el.h > page.w * page.h * 0.8;

/** What a box drawn over the page picks up: all it touches, except backdrops and anything it is wholly inside. */
export function picked(els: readonly Element[], r: Box, page: { w: number; h: number }): string[] {
  const hit = els.filter((el) => {
    if (isBackdrop(el, page)) return false;
    const b = boundsOf(el);
    if (b.x > r.x + r.w || b.x + b.w < r.x || b.y > r.y + r.h || b.y + b.h < r.y) return false;
    return !(b.x < r.x && b.y < r.y && b.x + b.w > r.x + r.w && b.y + b.h > r.y + r.h);
  });
  return withGroups(els, hit.map((e) => e.id));
}
