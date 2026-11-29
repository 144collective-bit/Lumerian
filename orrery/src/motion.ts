// Motion that makes the cards feel like objects: a foil sheen that follows the tilt of the device
// (or the pointer), and a shared-element flight when a card opens into its own page.

const clamp = (v: number) => Math.max(-1, Math.min(1, v));
let tx = 0, ty = 0, gx = 0, gy = 0, running = false, asked = false;

function frame() {
  gx += (tx - gx) * 0.14; gy += (ty - gy) * 0.14;
  for (const el of document.querySelectorAll<HTMLElement>('.foil, .tilt')) { el.style.setProperty('--gx', gx.toFixed(3)); el.style.setProperty('--gy', gy.toFixed(3)); }
  if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.002) requestAnimationFrame(frame); else running = false;
}
function aim(x: number, y: number) {
  tx = clamp(x); ty = clamp(y);
  document.documentElement.classList.add('tilting'); // hands the sheen over from its idle drift
  if (!running) { running = true; requestAnimationFrame(frame); }
}
const onTilt = (e: DeviceOrientationEvent) => { if (e.gamma !== null && e.beta !== null) aim(e.gamma / 28, (e.beta - 42) / 28); };

/** Start following the pointer and, where the browser allows it without asking, the device's tilt. */
export function initTilt() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') aim((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
  const D = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }) | undefined;
  if (!D) return;
  if (typeof D.requestPermission !== 'function') { window.addEventListener('deviceorientation', onTilt, { passive: true }); return; }
  // iOS asks the reader first, and only in answer to a touch: wait until a card is actually turned over
  document.addEventListener('click', (e) => {
    if (asked || !(e.target as HTMLElement).closest?.('.card-flip')) return;
    asked = true;
    D.requestPermission!().then((r) => { if (r === 'granted') window.addEventListener('deviceorientation', onTilt, { passive: true }); }).catch(() => { /* stays on idle drift */ });
  });
}

type VT = { finished: Promise<void> };
/** Run `update`, flying the element `from` into whatever `find` returns afterwards. Falls back to a plain update. */
export function morph(from: HTMLElement | null, update: () => void, find: () => HTMLElement | null) {
  const start = (document as unknown as { startViewTransition?: (cb: () => void) => VT }).startViewTransition;
  if (!from || !start || matchMedia('(prefers-reduced-motion: reduce)').matches) { update(); return; }
  const root = document.documentElement;
  from.style.setProperty('view-transition-name', 'card');
  const vt = start.call(document, () => {
    from.style.removeProperty('view-transition-name');
    root.classList.add('morphing'); // sheets jump to their end state so the card has somewhere to land
    update();
    find()?.style.setProperty('view-transition-name', 'card');
  });
  vt.finished.catch(() => { /* interrupted */ }).finally(() => { find()?.style.removeProperty('view-transition-name'); root.classList.remove('morphing'); });
}
