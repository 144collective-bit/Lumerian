// A polite "add to home screen" card for Home. Browsers that offer an install prompt (Chrome, Edge,
// Samsung) get a button that opens it; iPhone and iPad Safari, which have no prompt, get the two taps
// to make. It shows from the second day of use, never once installed, and a "not now" hides it for a month.

const KEY = 'orrery.install';
interface State { days: string[]; later: number }
type Prompt = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

let deferred: Prompt | null = null;
let onChange: () => void = () => {};

const load = (): State => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return { days: Array.isArray(s?.days) ? s.days : [], later: Number(s?.later) || 0 }; } catch { return { days: [], later: 0 }; } };
const save = (s: State) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } };

export const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const isIos = (ua = navigator.userAgent, touch = navigator.maxTouchPoints) => /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touch > 1);

/** Whether to offer it now: the second day of use or later, not installed, not put off in the last 30 days. */
export function shouldOffer(s: State, now: number, can: boolean): boolean {
  return can && s.days.length >= 2 && now - s.later > 30 * 864e5;
}

/** Starts listening for the browser's install prompt and notes today as a day of use. */
export function initInstall(changed: () => void) {
  onChange = changed;
  const s = load(), d = new Date(), today = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  if (!s.days.includes(today)) { s.days = [...s.days, today].slice(-5); save(s); }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as Prompt; onChange(); });
  window.addEventListener('appinstalled', () => { deferred = null; onChange(); });
}

export function installHtml(): string {
  if (standalone()) return '';
  const ios = isIos();
  if (!shouldOffer(load(), Date.now(), !!deferred || ios)) return '';
  const how = deferred
    ? '<button class="w-go hi-go" data-h="install">Install</button>'
    : '<p class="hi-how">Tap <span class="hi-share" aria-label="Share"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span> Share, then <b>Add to Home Screen</b>.</p>';
  return `<aside class="h-card h-install" style="--i:2"><span class="hi-icon" aria-hidden="true"><img src="icons/lumerian-192.png?v=2" alt="" width="44" height="44"></span>
    <div><b>Keep the orrery on your home screen</b><small>It opens full screen like an app, works offline and is ready each morning.</small>${how}</div>
    <button class="hi-x" data-h="install-later" aria-label="Not now">×</button></aside>`;
}

/** Handles the card's buttons. Returns true when the card should be drawn again. */
export async function installAct(act: string): Promise<boolean> {
  if (act === 'install-later') { const s = load(); s.later = Date.now(); save(s); return true; }
  if (act === 'install' && deferred) {
    const e = deferred; deferred = null;
    await e.prompt();
    const r = await e.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
    if (r.outcome === 'dismissed') { const s = load(); s.later = Date.now(); save(s); }
    return true;
  }
  return false;
}
