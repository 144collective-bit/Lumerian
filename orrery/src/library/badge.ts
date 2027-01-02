// Badges earned while reading. One slides in at the edge of the page for a few seconds, silently and off the text (along the bottom on a phone);
// tapping it plays the full celebration. What it needs is fetched once something has been read, not with the page.
import { onSave } from './store';
import type { Badge } from '../achievements';

/** How long it stays, unless someone is pointing at it or has the keyboard on it. */
const STAY = 8000;
const parts = () => Promise.all([import('../achievements'), import('../badges/show'), import('../badges/medal')]);

export function watchBadges() {
  const live = document.createElement('div');
  live.className = 'won-at'; live.setAttribute('role', 'status');
  document.body.append(live);
  let got: Badge[] = [], timer = 0, due = 0;

  const hide = () => {
    clearTimeout(timer); got = [];
    const el = live.firstElementChild; if (!el) return;
    el.classList.add('going'); window.setTimeout(() => el.remove(), 320);
  };
  const wait = () => { clearTimeout(timer); timer = window.setTimeout(hide, STAY); };

  const check = async () => {
    // away, or celebrating: left for later, here or on Home, since a badge once given is not announced again
    if (document.hidden || document.querySelector('.bst-over')) return;
    let p: Awaited<ReturnType<typeof parts>>;
    try { p = await parts(); } catch { return; /* out of reach: Home will find it */ }
    if (document.hidden || document.querySelector('.bst-over')) return;
    const [{ checkReading }, { celebrate, wireBadges }, { medal, metals }] = p, fresh = checkReading();
    if (!fresh.length) return;
    got = [...got, ...fresh]; metals();
    const all = got, one = all[all.length - 1], b = document.createElement('button');
    b.className = 'won';
    b.innerHTML = `${medal(one, { on: true })}<span><small>${all.length > 1 ? `${all.length} badges earned` : 'Badge earned'}</small><b></b></span>`;
    b.querySelector('b')!.textContent = all.length > 1 ? all.map((x) => x.name).join(', ') : one.name;
    b.addEventListener('click', () => {
      hide(); live.replaceChildren();
      document.querySelector<HTMLElement>('.detail:not([hidden])')?.focus({ preventScroll: true }); // where the keyboard goes back to
      wireBadges(); celebrate(all);
    });
    for (const k of ['pointerenter', 'focus']) b.addEventListener(k, () => clearTimeout(timer));
    for (const k of ['pointerleave', 'blur']) b.addEventListener(k, () => { if (b.isConnected && !b.classList.contains('going')) wait(); });
    live.replaceChildren(b); wait();
  };
  // a moment later, never at once: what is saved as the page closes is not for here, but for Home to celebrate
  const soon = (ms = 50) => { clearTimeout(due); due = window.setTimeout(() => void check(), ms); };
  onSave(() => soon());
  document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(600); });
  soon(2500); // read before, and Home not opened since
}
