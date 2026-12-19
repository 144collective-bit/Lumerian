// Keyboard places. Opening a sign, a sphere or an element from a door, a chip or the tree moves the page to a new view;
// going back (Esc, the back link or the browser's back) returns the focus to what was opened, so a keyboard user carries
// on from where they were instead of from the top of the page.
type Mark = { sel: string; hash: string };
const OPENER = 'a[href^="#"], [data-to]';

function selectorFor(el: Element): string | null {
  const to = el.getAttribute('data-to'), href = el.getAttribute('href');
  if (to) return `[data-to="${CSS.escape(to)}"]`;
  if (href) return `[href="${CSS.escape(href)}"]`;
  return null;
}
const shown = (el: Element) => (el as HTMLElement).getClientRects().length > 0 && !el.closest('[hidden], [inert]');

export function keepFocusPlace(): void {
  const trail: Mark[] = [];
  const note = (target: EventTarget | null) => {
    const el = (target as Element | null)?.closest?.(OPENER); const sel = el && selectorFor(el);
    if (sel) { trail.push({ sel, hash: location.hash }); if (trail.length > 40) trail.shift(); }
  };
  document.addEventListener('click', (e) => note(e.target), true);
  // the tree's spheres and paths open on Enter or Space without a click
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && (e.target as Element).matches?.('[role="button"][data-to]')) note(e.target); }, true);
  // the hash shown before this change: these pages also move with pushState and replaceState, which fire no event
  let was = location.hash;
  for (const m of ['pushState', 'replaceState'] as const) {
    const orig = history[m].bind(history);
    history[m] = (...args: Parameters<History['pushState']>) => { orig(...args); was = location.hash; };
  }
  addEventListener('hashchange', () => {
    const left = was.slice(1); was = location.hash;
    let i = trail.length - 1; while (i >= 0 && trail[i].hash !== location.hash) i--;
    // back where something was opened from: that; else, stepping up from an item to its list, the item's own entry
    const sel = i >= 0 ? trail[i].sel : left ? `[data-to="${CSS.escape(left)}"], [href="#${CSS.escape(left)}"]` : null;
    if (i >= 0) trail.length = i;
    if (!sel) return;
    // once the page has drawn the view it is returning to, which can take a moment when the view fades in
    const at = location.hash; let tries = 0;
    const place = () => {
      if (location.hash !== at) return;
      const a = document.activeElement;
      if (a && a !== document.body && shown(a)) return;   // the page has already placed the focus
      const el = [...document.querySelectorAll<HTMLElement>(sel)].find(shown);
      if (el) el.focus({ preventScroll: false }); else if (++tries < 12) window.setTimeout(place, 100);
    };
    window.setTimeout(place, 80);
  });
}

/** In a row of doors or tiles, the left and right arrow keys move the focus to the one beside it (wrapping at the
 *  ends), as they step between items once one is open. */
export function arrowsAcross(sel: string): void {
  document.addEventListener('keydown', (e) => {
    if ((e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const t = (e.target as Element).closest?.(sel); if (!t) return;
    let box = t.parentElement;   // the row: the nearest container holding more than one of them
    while (box && box.querySelectorAll(sel).length < 2) box = box.parentElement;
    if (!box) return;
    const row = [...box.querySelectorAll<HTMLElement>(sel)].filter(shown), i = row.indexOf(t as HTMLElement);
    if (i < 0 || row.length < 2) return;
    e.preventDefault(); e.stopPropagation();
    row[(i + (e.key === 'ArrowRight' ? 1 : -1) + row.length) % row.length].focus();
  }, true);
}
