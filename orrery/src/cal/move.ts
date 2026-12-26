// Dragging one of your events to another day, on Home's calendar: the grip of an event in an opened day (or, with a
// mouse, its whole row, or one of the events listed beneath) is carried onto a day of the grid or the week. Held over the ‹ › arrows, the months turn; held
// near the top or the bottom, the page scrolls. What the drop does is up to the page (see `Home.moveTo`).

/** An event being moved: its id, the day this time of it begins, and the day it was taken from. */
export interface MoveRef { id: string; date: string; from: string }
/** Reads "<id>/<day it begins>/<day opened>" (from the end, as an id could hold a slash). */
export function readMove(v: string): MoveRef | null {
  const p = v.split('/'), from = p.pop(), date = p.pop(), id = p.join('/');
  return id && date && from ? { id, date, from } : null;
}

export interface DragHooks {
  /** the drag begins: the words to carry, or null when there is nothing to move */
  start(m: MoveRef): string | null;
  turn(dir: 'prev' | 'next'): void;
  drop(m: MoveRef, to: string): void;
  cancel(): void;
}
/** The words carried beside the pointer, or above the finger. */
export function makeGhost(words: string, mouse: boolean): HTMLElement {
  const g = document.createElement('div'), s = document.createElement('span');
  g.className = `gl-ghost${mouse ? '' : ' touch'}`; g.setAttribute('aria-hidden', 'true');
  s.textContent = words; g.append(s); document.body.append(g);
  return g;
}
const SLOP = 6, TURN_MS = 650, EDGE_TOP = 110, EDGE_BOTTOM = 120;

export function dragToDay(section: HTMLElement, hooks: DragHooks) {
  let d: { m: MoveRef; id: number; x0: number; y0: number; x: number; y: number; ghost: HTMLElement | null; over: HTMLElement | null; nav: string; since: number; raf: number } | null = null;
  let swallow = false; // the click a drop makes is not a tap on whatever lies under it
  const at = (sel: string) => (d ? (document.elementFromPoint(d.x, d.y) as HTMLElement | null)?.closest<HTMLElement>(sel) ?? null : null);
  const stop = () => {
    if (!d) return;
    cancelAnimationFrame(d.raf); d.ghost?.remove(); d.over?.classList.remove('gl-drop');
    if (d.ghost && section.hasPointerCapture(d.id)) section.releasePointerCapture(d.id);
    document.documentElement.classList.remove('gl-dragging');
    d = null;
  };
  const cancel = () => { const moving = !!d?.ghost; stop(); if (moving) { swallow = true; hooks.cancel(); } };
  const frame = (now: number) => {
    if (!d?.ghost) return;
    d.ghost.style.transform = `translate(${Math.round(d.x)}px, ${Math.round(d.y)}px)`;
    // near an edge the page scrolls, once the drag has headed that way
    const up = d.y < EDGE_TOP && d.y < d.y0 - 20 ? (EDGE_TOP - d.y) / EDGE_TOP : 0, low = innerHeight - EDGE_BOTTOM;
    const down = d.y > low && d.y > d.y0 + 20 ? (d.y - low) / EDGE_BOTTOM : 0;
    if (up || down) section.scrollTop += Math.round((down - up) * 14);
    const cell = at('.gl-mc, .gl-d');
    if (cell !== d.over) { d.over?.classList.remove('gl-drop'); cell?.classList.add('gl-drop'); d.over = cell; }
    const nav = at('[data-gl="mon/prev"], [data-gl="mon/next"]')?.dataset.gl?.slice(4) ?? '';
    if (nav !== d.nav) { d.nav = nav; d.since = now; } else if (nav && now - d.since > TURN_MS) { d.since = now; hooks.turn(nav as 'prev' | 'next'); }
    d.raf = requestAnimationFrame(frame);
  };
  section.addEventListener('pointerdown', (e) => {
    swallow = false;
    if (d || !e.isPrimary || e.button !== 0) return;
    const t = e.target as HTMLElement, grip = t.closest('.gl-grip'), row = t.closest<HTMLElement>('[data-mv]');
    if (!row || (!grip && (e.pointerType !== 'mouse' || (t.closest('button, a') && !t.closest('.gl-next'))))) return;
    const m = readMove(row.dataset.mv!); if (!m) return;
    d = { m, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, ghost: null, over: null, nav: '', since: 0, raf: 0 };
  });
  section.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    d.x = e.clientX; d.y = e.clientY;
    if (d.ghost || Math.hypot(d.x - d.x0, d.y - d.y0) < SLOP) return;
    const words = hooks.start(d.m); if (words === null) { stop(); return; }
    section.setPointerCapture(d.id);
    document.documentElement.classList.add('gl-dragging');
    d.ghost = makeGhost(words, e.pointerType === 'mouse');
    d.raf = requestAnimationFrame(frame);
  });
  section.addEventListener('pointerup', (e) => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.ghost) { stop(); return; } // a tap: the grip's own click takes it from here
    d.x = e.clientX; d.y = e.clientY;
    const to = at('.gl-mc, .gl-d')?.dataset.gl?.slice(4), m = d.m;
    stop(); swallow = true;
    if (to) hooks.drop(m, to); else hooks.cancel();
  });
  section.addEventListener('pointercancel', cancel);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && d?.ghost) { e.preventDefault(); e.stopPropagation(); cancel(); } }, true);
  section.addEventListener('click', (e) => { if (swallow && e.detail > 0) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
}
