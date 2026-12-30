// Two devices, one account: how what each has done since they last agreed is put together. Reading in the Library is
// always joined, and so are badges earned; for everything else one side is taken, and the person is asked only when
// both sides have changed it. `base` is what this device and the account last agreed on, null if they never have.
import type { Highlight, Mark, Place } from './library/store';

/** What syncs, by storage key: each value as it is stored. */
export type Copy = Record<string, string | null>;
const LIBRARY = 'orrery.library', PROGRESS = 'orrery.progress';

interface Lib { last?: { b: string; c: string } | null; shelf?: Record<string, string>; pos?: Record<string, Place>; days?: Record<string, number>; night?: number; marks?: Mark[]; hl?: Highlight[]; prefs?: object }
const parse = <T extends object>(s: string | null | undefined): T | null => { try { const v = JSON.parse(s ?? 'null'); return v && typeof v === 'object' ? v as T : null; } catch { return null; } };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Time read on both: what the account has and what was read here since. With nothing agreed on before, the two may be
 *  the same reading, so the larger is taken rather than counting it twice. */
const time = (mine = 0, theirs = 0, base?: number) => (base === undefined ? Math.max(mine, theirs) : theirs + Math.max(0, mine - base));

/** Everything either side has, the later version of each, without what one of them has deleted since. */
function join<T extends { id: string; t: number }>(mine: T[] = [], theirs: T[] = [], base: T[] = []): T[] {
  const M = new Map(mine.map((x) => [x.id, x])), T = new Map(theirs.map((x) => [x.id, x])), had = new Set(base.map((x) => x.id)), out: T[] = [];
  for (const id of new Set([...M.keys(), ...T.keys()])) {
    const a = M.get(id), b = T.get(id);
    if (a && b) out.push(a.t > b.t ? a : b); else if (!had.has(id)) out.push((a ?? b)!);
  }
  return out.sort((a, b) => b.t - a.t);
}

export function mergeReading(mine: string | null, theirs: string | null, base: string | null): string | null {
  if (mine === theirs || theirs === null) return mine;
  if (mine === null || mine === base) return theirs;
  if (theirs === base) return mine;
  const a = parse<Lib>(mine), b = parse<Lib>(theirs), o = parse<Lib>(base);
  if (!a || !b) return a ? mine : theirs;
  const pos: Record<string, Place> = { ...b.pos };
  for (const [k, p] of Object.entries(a.pos ?? {})) {
    const q = pos[k]; if (!q) { pos[k] = p; continue; }
    pos[k] = { ...(p.t > q.t ? p : q), m: Math.max(p.f, p.m ?? 0, q.f, q.m ?? 0) };
  }
  const at = (l: Lib) => (l.last ? l.pos?.[`${l.last.b}/${l.last.c}`]?.t ?? 0 : -1);
  const days: Record<string, number> = {};
  for (const d of new Set([...Object.keys(a.days ?? {}), ...Object.keys(b.days ?? {})])) days[d] = time(a.days?.[d], b.days?.[d], o ? o.days?.[d] ?? 0 : undefined);
  return JSON.stringify({
    ...b, ...a, last: (at(a) >= at(b) ? a : b).last ?? null, shelf: { ...b.shelf, ...a.shelf }, pos, days,
    night: time(a.night, b.night, o ? o.night ?? 0 : undefined),
    marks: join(a.marks, b.marks, o?.marks), hl: join(a.hl, b.hl, o?.hl),
    prefs: o && same(a.prefs, o.prefs) ? b.prefs : a.prefs,
  });
}

type Badged = { badges?: Record<string, string> };
/** `kept`, with the badges of both: a badge once earned stays earned, from the first day it was. */
function withBadges(kept: string | null, other: string | null): string | null {
  const k = parse<Badged>(kept), o = parse<Badged>(other)?.badges ?? {}, badges = { ...k?.badges };
  for (const [id, day] of Object.entries(o)) if (!badges[id] || day < badges[id]) badges[id] = day;
  return same(badges, k?.badges ?? {}) ? kept : JSON.stringify({ v: 1, ...k, badges });
}
/** Everything but the reading and the badges, to tell whether it has changed. */
export const rest = (c: Copy) => JSON.stringify(Object.keys(c).filter((k) => k !== LIBRARY).sort().map((k) => (k === PROGRESS && c[k] ? { ...parse(c[k]), badges: 0 } : c[k])));

/** Whose copy of the rest to keep, or 'ask' when both have changed it. */
export function whose(mine: Copy, theirs: Copy, base: Copy | null): 'mine' | 'theirs' | 'ask' {
  const a = rest(mine), b = rest(theirs), o = base && rest(base);
  return a === b || a === o ? 'theirs' : b === o ? 'mine' : 'ask';
}
/** The two put together, with the rest from the side given. */
export function merge(mine: Copy, theirs: Copy, base: Copy | null, side: 'mine' | 'theirs'): Copy {
  const [kept, other] = side === 'mine' ? [mine, theirs] : [theirs, mine];
  return { ...kept, [LIBRARY]: mergeReading(mine[LIBRARY], theirs[LIBRARY], base?.[LIBRARY] ?? null), [PROGRESS]: withBadges(kept[PROGRESS], other[PROGRESS]) };
}
