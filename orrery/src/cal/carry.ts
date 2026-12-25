// Carrying one of your events across the Calendar page: to another day of the month, or to another day and hour of the
// week or the day. A mouse drags an event straight away; a finger holds it first, so that scrolling and swiping stay as
// they are. Held over the ‹ › arrows, the pages turn; held near an edge, what lies beyond scrolls into view. What the
// drop does is up to the page (see `CalendarPage.moveItem`).
import type { CalItem } from './data';
import { makeGhost } from './move';
import { daysBetween, shiftDay, startOfDay } from './model';

/** Where an event is let go: a day and, among the hours, the moment it would begin. */
export interface Target { day: string; start?: number }
export interface CarryHooks {
  item(id: string): CalItem | undefined;
  /** the day whose list an event is taken from, when it is not taken from the grid */
  listDay(): string;
  lift(): void;
  turn(dir: 1 | -1): void;
  /** when it would be there, in words */
  when(it: CalItem, from: string, to: Target): string;
  drop(it: CalItem, from: string, to: Target): void;
  cancel(): void;
}

const QUARTER = 15 * 60000, HOUR = 36e5;
/** The moment an event would begin, carried to `hours` down the column of a day. `grab` is how far into the event it is
 *  held, and `lead` how many days before that column it begins (1 for the part of it after midnight). It goes by quarter
 *  hours, except near the time it had, which it keeps to the minute; and it always begins on its own day. */
export function startAt(day: string, hours: number, was: number, grab = 0, lead = 0): number {
  const home = shiftDay(day, -lead), lo = startOfDay(home).getTime(), hi = startOfDay(shiftDay(home, 1)).getTime() - QUARTER;
  const t = startOfDay(day).getTime() + Math.max(0, Math.min(24, hours)) * HOUR - grab;
  const w = new Date(was), same = startOfDay(home).setHours(w.getHours(), w.getMinutes(), 0, 0);
  if (Math.abs(t - same) < QUARTER / 2) return same;
  return Math.max(lo, Math.min(hi, Math.round(t / QUARTER) * QUARTER));
}

const SLOP = 6, HOLD_MS = 380, TURN_MS = 700, SOURCE = '[data-item^="ev:"], [data-carry]';

export function carryEvents(el: HTMLElement, hooks: CarryHooks) {
  interface Carry {
    it: CalItem; from: string; id: number; mouse: boolean; x0: number; y0: number; x: number; y: number; grab: number; lead: number;
    timer: number; ghost: HTMLElement | null; moved: boolean; over: HTMLElement[]; put: HTMLElement | null; to: Target | null; nav: number; since: number; raf: number; free: () => void;
  }
  let d: Carry | null = null, dropped = 0; // when the last carry ended: the click it makes is not a tap on what lies there
  const $ = (s: string) => el.querySelector<HTMLElement>(s);
  const under = (x: number, y: number, sel: string) => (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>(sel) ?? null;
  const cols = () => [...el.querySelectorAll<HTMLElement>('.cw-col')];

  /** The column of the week or the day at a point across the page; the hours beside them, which stay in sight, hide none. */
  const colAt = (x: number) => { const g = $('.cw-gut')?.getBoundingClientRect(); return g && x < g.right ? null : cols().find((c) => { const r = c.getBoundingClientRect(); return x >= r.left - 2 && x <= r.right + 2; }) ?? null; };
  const hoursAt = (col: HTMLElement, y: number) => { const r = col.getBoundingClientRect(); return ((y - r.top) / r.height) * 24; };
  const within = (r: DOMRect, x: number, y: number) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  const target = (c: Carry): Target | null => {
    const cell = under(c.x, c.y, '.cm-day'); if (cell && el.contains(cell)) return { day: cell.dataset.day! };
    const box = $('.cw, .cd-main'), sc = $('[data-scroll]'); if (!box || !sc || !within(box.getBoundingClientRect(), c.x, c.y)) return null;
    const col = colAt(c.x); if (!col) return null;
    const day = col.dataset.col!;
    if (c.it.allDay) return { day };
    if (within(sc.getBoundingClientRect(), c.x, c.y)) return { day, start: startAt(day, hoursAt(col, c.y), c.it.start, c.grab, c.lead) };
    return box.matches('.cw') ? { day } : null; // over the names of the days: another day at the same time
  };

  const unmark = () => { if (!d) return; d.over.forEach((x) => x.classList.remove('cal-drop')); d.over = []; };
  const mark = (c: Carry) => {
    const hit = c.to ? (c.to.start === undefined ? [...el.querySelectorAll<HTMLElement>(`.cm-day[data-day="${c.to.day}"], .cw-h[data-day="${c.to.day}"], .cw-col[data-col="${c.to.day}"]`)] : []) : [];
    if (hit.length !== c.over.length || hit.some((x, i) => x !== c.over[i])) { unmark(); hit.forEach((x) => x.classList.add('cal-drop')); c.over = hit; }
    // among the hours, the place it would take
    const start = c.to?.start, home = start === undefined ? null : shiftDay(c.to!.day, -c.lead), col = home && cols().find((x) => x.dataset.col === home);
    if (!col || start === undefined) { c.put?.remove(); return; }
    c.put ??= Object.assign(document.createElement('i'), { className: 'cal-put' });
    const s = startOfDay(home!).getTime(), H = col.clientHeight / 24;
    c.put.style.top = `${((start - s) / HOUR) * H}px`;
    c.put.style.height = `${Math.max(20, Math.min(24 - (start - s) / HOUR, (c.it.end - c.it.start) / HOUR) * H)}px`;
    if (c.put.parentElement !== col) col.append(c.put);
  };

  const scroll = (c: Carry) => {
    const near = (v: number, lo: number, hi: number, band: number) => (v < lo + band ? -Math.min(1, (lo + band - v) / band) : v > hi - band ? Math.min(1, (v - hi + band) / band) : 0);
    const up = c.y < c.y0 - 16, down = c.y > c.y0 + 16, heads = (n: number) => (n < 0 ? up : n > 0 && down);
    // sideways: a phone shows part of the week at a time
    const wk = $('.cw');
    if (wk && wk.scrollWidth > wk.clientWidth + 1) {
      const r = wk.getBoundingClientRect(), left = $('.cw-gut')!.getBoundingClientRect().right, n = near(c.x, left, r.right, 34);
      if (n < 0 ? c.x < c.x0 - 10 : n > 0 && c.x > c.x0 + 10) wk.scrollLeft += Math.round(n * 7);
    }
    // the hours first, then the page
    const sc = $('[data-scroll]'), low = innerHeight - 88;
    if (sc && !c.it.allDay) {
      const r = sc.getBoundingClientRect(), n = near(c.y, Math.max(r.top, 60), Math.min(r.bottom, low), 46), was = sc.scrollTop;
      if (c.x >= r.left && c.x <= r.right && c.y > r.top - 30 && heads(n)) { sc.scrollTop += Math.round(n * 11); if (sc.scrollTop !== was) return; }
    }
    const n = near(c.y, 0, innerHeight, 110);
    if (heads(n)) el.scrollTop += Math.round(n * 13);
  };

  const frame = (now: number) => {
    if (!d?.ghost) return;
    if (el.hidden) { cancel(); return; }
    const c = d;
    if (c.moved) {
      scroll(c);
      const dir = Number(under(c.x, c.y, '[data-step]')?.dataset.step ?? 0);
      if (dir !== c.nav) { c.nav = dir; c.since = now; } else if (dir && now - c.since > TURN_MS) { c.since = now; hooks.turn(dir < 0 ? -1 : 1); }
      c.to = target(c); mark(c);
    }
    c.ghost!.style.transform = `translate(${Math.round(c.x)}px, ${Math.round(c.y)}px)`;
    const s = c.ghost!.querySelector('small')!, when = c.to ? hooks.when(c.it, c.from, c.to) : ''; if (s.textContent !== when) s.textContent = when;
    c.raf = requestAnimationFrame(frame);
  };
  const lift = () => {
    if (!d || d.ghost) return;
    clearTimeout(d.timer);
    el.setPointerCapture(d.id);
    document.documentElement.classList.add('gl-dragging');
    el.querySelectorAll(`[data-item="${CSS.escape(d.it.id)}"], [data-carry="${CSS.escape(d.it.id)}"]`).forEach((x) => x.classList.add('cal-lifted'));
    d.ghost = makeGhost(d.it.title, d.mouse); d.moved = d.mouse;
    d.ghost.firstElementChild!.append(document.createElement('small'));
    if (!d.mouse) navigator.vibrate?.(12);
    hooks.lift();
    d.raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    if (!d) return;
    clearTimeout(d.timer); cancelAnimationFrame(d.raf); unmark(); d.put?.remove(); d.free();
    if (d.ghost) {
      d.ghost.remove(); dropped = Date.now();
      if (el.hasPointerCapture(d.id)) el.releasePointerCapture(d.id);
      document.documentElement.classList.remove('gl-dragging');
      el.querySelectorAll('.cal-lifted').forEach((x) => x.classList.remove('cal-lifted'));
    }
    d = null;
  };
  const cancel = () => { const on = !!d?.ghost; stop(); if (on) hooks.cancel(); };

  el.addEventListener('pointerdown', (e) => {
    dropped = 0;
    if (d) { if (!e.isPrimary) cancel(); return; } // a second finger
    if (!e.isPrimary || e.button !== 0) return;
    const t = e.target as HTMLElement, src = t.closest<HTMLElement>(SOURCE);
    if (!src || t.closest('.cal-dialog') || !$('.cm, .cw, .cd-grid')) return;
    const it = hooks.item(src.dataset.item ?? src.dataset.carry!); if (!it) return;
    // taken from the grid it is held where it was touched; from a list, by its beginning
    const col = src.closest<HTMLElement>('.cw-col'), day = col?.dataset.col ?? src.closest<HTMLElement>('.cm-day')?.dataset.day ?? (src.closest('.cw') ? colAt(e.clientX)?.dataset.col : undefined);
    const grab = col ? startOfDay(day!).getTime() + hoursAt(col, e.clientY) * HOUR - it.start : 0;
    // a finger's scroll is held back once it has the event (heard where it began: a page that turns takes that away)
    const block = (m: TouchEvent) => { if (d?.ghost && m.cancelable) m.preventDefault(); };
    t.addEventListener('touchmove', block, { passive: false });
    d = { it, from: day ?? hooks.listDay(), id: e.pointerId, mouse: e.pointerType === 'mouse', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, grab, lead: col ? daysBetween(it.date, day!) : 0,
      timer: 0, ghost: null, moved: false, over: [], put: null, to: null, nav: 0, since: 0, raf: 0, free: () => t.removeEventListener('touchmove', block) };
    if (!d.mouse) d.timer = window.setTimeout(lift, HOLD_MS);
  });
  el.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    const far = Math.hypot(d.x - d.x0, d.y - d.y0);
    if (d.ghost) { if (far >= SLOP) d.moved = true; return; }
    if (d.mouse) { if (far >= SLOP) lift(); } else if (far > 10) stop(); // a scroll or a swipe
  });
  el.addEventListener('pointerup', (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.ghost) { stop(); return; } // a tap: its click opens the event
    d.x = e.clientX; d.y = e.clientY;
    const { it, from, moved } = d, to = moved ? target(d) : null;
    stop();
    if (to) hooks.drop(it, from, to); else hooks.cancel();
  });
  el.addEventListener('pointercancel', cancel);
  el.addEventListener('contextmenu', (e) => { if (d && !d.mouse) { e.preventDefault(); lift(); } }); // a phone's own long press
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && d?.ghost) { e.preventDefault(); e.stopPropagation(); cancel(); } }, true);
  el.addEventListener('click', (e) => { if (Date.now() - dropped < 700 && e.detail > 0) { dropped = 0; e.preventDefault(); e.stopPropagation(); } }, true);
}
