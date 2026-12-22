// Alerts for chosen sky events. There is no server behind this app, so alerts can only fire while
// it is open or running in the background; the calendar export is the dependable alternative.
import { call } from './rpc';
import { notice, toast } from './modal';
import { BODIES, SIGNS } from './correspondences';
import { ASPECT_TYPES, type BodyId } from './ephemeris';
import type { SkyEvent } from './compute';
import { transitReading } from './lore';
import { nextEclipses, eclipseName, ECLIPSE_WEEK } from './eclipses';

interface Prefs { on: boolean; signs: boolean; moon: boolean; eclweek: boolean; aspects: boolean; voc: boolean; transits: boolean; lead: number }
/** an alert to come: `until`, when given, is how long a missed one may still arrive (else 20 minutes after `t`); `url`
 *  is the part of the app a tap on it opens */
export interface Due { id: string; t: number; title: string; body: string; until?: number; url?: string }
const DEFAULTS: Prefs = { on: false, signs: true, moon: true, eclweek: true, aspects: false, voc: false, transits: true, lead: 60 };
const read = <T>(k: string, f: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') ?? f; } catch { return f; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } };
const when = (t: number) => new Date(t).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' });
const whenFull = (t: number) => new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Whether an alert should go off now: from `lead` minutes before it, until it can no longer be caught. */
export const isDue = (d: Due, now: number, leadMin: number) => now >= d.t - leadMin * 60000 && now <= (d.until ?? d.t + 20 * 60000);

/** "Eclipse week" alerts for the next solar and lunar eclipses: due seven days before each, and still sent, once, on
 *  any opening of the app during that week if the moment itself was missed. A tap opens the Sun's or Moon's eclipses. */
export function eclipseWeekDue(now: number): Due[] {
  const { solar, lunar } = nextEclipses(new Date(now));
  return [solar, lunar].filter((e) => e.at > now).map((e) => ({
    id: 'eclweek' + Math.round(e.at / 60000), t: e.at - ECLIPSE_WEEK, until: e.at,
    title: `Eclipse week: ${eclipseName(e).toLowerCase()} in ${SIGNS[Math.floor(e.lon / 30) % 12].name}`,
    body: `At its height ${whenFull(e.at)}`, url: `#p=planet&id=${e.solar ? 'sun' : 'moon'}&s=eclipse`,
  }));
}

export class Alerts {
  private prefs: Prefs = { ...DEFAULTS, ...read<Partial<Prefs>>('orrery.alerts', {}) };
  private due: Due[] = [];
  private loadedAt = 0;
  private message = '';

  constructor(private el: HTMLElement, private natal: () => { id: string; lon: number }[] | null, private open: (hash: string) => void = () => {}) {
    el.addEventListener('change', (e) => void this.onChange(e));
    el.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-act="test"]')) this.fire({ id: 'test', t: Date.now(), title: 'Lumerian', body: 'Alerts are working on this device.' }, true); });
    this.render();
    window.setInterval(() => void this.tick(), 30000);
    window.setTimeout(() => void this.tick(), 8000);
  }

  private render() {
    const p = this.prefs, sw = (k: keyof Prefs, label: string, small = '') => `<label class="switch"><input type="checkbox" data-k="${k}" ${p[k] ? 'checked' : ''} ${k !== 'on' && !p.on ? 'disabled' : ''}><span>${label}${small ? ` <small>${small}</small>` : ''}</span></label>`;
    const leads: [number, string][] = [[0, 'At the moment'], [15, '15 minutes before'], [60, '1 hour before'], [1440, '1 day before']];
    this.el.innerHTML = `${sw('on', 'Alerts on this device')}
      ${sw('signs', 'Sign changes and stations')}${sw('moon', 'New and Full Moons, eclipses')}${sw('eclweek', 'Eclipse week starts', '7 days before each eclipse')}${sw('aspects', 'Exact aspects in the sky')}
      ${sw('voc', 'Void-of-course Moon')}${sw('transits', 'Exact transits to my chart', 'the active natal chart')}
      <label class="field">Alert me<select data-k="lead" ${p.on ? '' : 'disabled'}>${leads.map(([m, l]) => `<option value="${m}" ${p.lead === m ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${this.message ? `<p class="note warn">${this.message}</p>` : ''}
      <p class="note">Alerts arrive while the app is open or running in the background. For reminders that always arrive, use “Add these to my calendar” in Calendar.</p>
      <div class="btn-row"><button data-act="test" ${p.on ? '' : 'disabled'}>Send a test alert</button></div>`;
  }

  private async onChange(e: Event) {
    const t = e.target as HTMLInputElement | HTMLSelectElement, k = t.dataset.k as keyof Prefs | undefined;
    if (!k) return;
    this.message = '';
    if (k === 'lead') this.prefs.lead = Number(t.value);
    else (this.prefs[k] as boolean) = (t as HTMLInputElement).checked;
    if (k === 'on' && this.prefs.on) {
      if (!('Notification' in window)) this.message = 'This browser has no notifications, so alerts will appear inside the app only.';
      else if (Notification.permission !== 'granted' && (await Notification.requestPermission()) !== 'granted') this.message = 'Notifications are blocked for this site, so alerts will appear inside the app only.';
    }
    write('orrery.alerts', this.prefs);
    this.loadedAt = 0;
    this.render();
    void this.tick();
  }

  /** Whether this device announces exact transits to the person's chart. */
  transitsOn() { return this.prefs.on && this.prefs.transits; }
  /** Turns on alerts for transits (asking for notification permission); true when notifications can be shown. */
  async enableTransits(): Promise<boolean> {
    this.prefs.on = true; this.prefs.transits = true; this.message = '';
    let ok = 'Notification' in window && Notification.permission === 'granted';
    if (!ok && 'Notification' in window && Notification.permission !== 'denied') ok = (await Notification.requestPermission()) === 'granted';
    if (!ok) this.message = 'Notifications are blocked for this site, so alerts will appear inside the app only.';
    write('orrery.alerts', this.prefs);
    this.loadedAt = 0; this.render(); void this.tick();
    return ok;
  }

  /** Called when the active chart changes, so personal transits are looked up afresh. */
  reload() { this.loadedAt = 0; }

  private async load() {
    const p = this.prefs, now = Date.now(), due: Due[] = [];
    const ev: SkyEvent[] = await call('eventsFor', now, 2.5, false);
    for (const e of ev) {
      const want = (e.kind === 'ingress' || e.kind === 'station') ? p.signs : (e.kind === 'lunation' || e.kind === 'eclipse') ? p.moon : p.aspects;
      if (want) due.push({ id: e.kind + e.text + Math.round(e.t / 60000), t: e.t, title: e.text, body: when(e.t) });
    }
    if (p.eclweek) due.push(...eclipseWeekDue(now));
    if (p.voc) {
      const v = await call('voc', now);
      if (v && !v.voidNow && v.begins) due.push({ id: 'voc' + Math.round(v.begins / 60000), t: v.begins, title: 'The Moon goes void of course', body: `${when(v.begins)}, until it enters ${SIGNS[v.nextSign].name} ${when(v.ends)}` });
    }
    const pts = p.transits ? this.natal() : null;
    if (pts) {
      for (const h of await call('timeline', pts, now, 3, ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'])) {
        const type = ASPECT_TYPES.find((a) => a.angle === h.angle)!, target = h.b === 'asc' ? 'Ascendant' : h.b === 'mc' ? 'Midheaven' : BODIES[h.b as BodyId].name;
        due.push({ id: 'tr' + h.a + h.b + h.angle + Math.round(h.t / 3600000), t: h.t, title: `${BODIES[h.a].name} ${type.name.toLowerCase()} your ${target}`, body: `${transitReading(h.a, h.b, h.angle)?.headline ?? 'Exact'} · exact ${when(h.t)}` });
      }
    }
    this.due = due; this.loadedAt = now;
  }

  private async tick() {
    if (!this.prefs.on) return;
    try {
      if (Date.now() - this.loadedAt > 30 * 60000) await this.load();
      const now = Date.now(), fired = read<string[]>('orrery.alerts.fired', []);
      for (const d of this.due) {
        if (fired.includes(d.id) || !isDue(d, now, this.prefs.lead)) continue;
        fired.push(d.id); this.fire(d, false);
      }
      write('orrery.alerts.fired', fired.slice(-200));
    } catch { /* try again on the next tick */ }
  }

  private fire(d: Due, test: boolean) {
    if (test) toast(d.body); else notice(`${d.title} · ${d.body}`);
    notify(d.title, d.body, d.id, false, d.url, this.open);
  }
}

/** A notification through the service worker where there is one, with an in-app note as well unless `toastToo` is false. */
export function notify(title: string, body: string, tag: string, toastToo = true, url?: string, open?: (hash: string) => void) {
  if (toastToo) notice(`${title} · ${body}`);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  // the worker's notificationclick (public/sw.js) opens `url` in the app; a plain notification does it here
  const opts = { body, icon: 'icons/lumerian-192.png?v=2', tag, data: url ? { url } : undefined };
  const plain = () => { try { const n = new Notification(title, opts); if (url && open) n.onclick = () => { window.focus(); open(url); n.close(); }; } catch { /* in-app only */ } };
  if (!navigator.serviceWorker) { plain(); return; }
  navigator.serviceWorker.getRegistration().then((reg) => { if (reg) void reg.showNotification(title, opts); else plain(); }).catch(plain);
}

/** The calendar file's text, and how many entries it holds: each event, and for each eclipse an all-day "Eclipse week
 *  begins" entry seven days before it, with a reminder at 9 AM that day. */
export function icsText(events: SkyEvent[], leadMinutes = 60, stampNow = Date.now()): { text: string; count: number } {
  const stamp = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const day = (t: number) => { const d = new Date(t); return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`; };
  const clean = (s: string) => s.replace(/[\;,]/g, (m) => '\\' + m).replace(/︎/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lumerian//EN', 'CALSCALE:GREGORIAN'];
  let count = 0;
  for (const e of events) {
    lines.push('BEGIN:VEVENT', `UID:${e.kind}-${Math.round(e.t / 1000)}-${clean(e.text).replace(/\W+/g, '')}@lumerian-orrery`, `DTSTAMP:${stamp(stampNow)}`, `DTSTART:${stamp(e.t)}`, `DTEND:${stamp(e.t + 15 * 60000)}`,
      `SUMMARY:${clean(e.text)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(e.text)}`, `TRIGGER:-PT${leadMinutes}M`, 'END:VALARM', 'END:VEVENT');
    count++;
    if (e.kind !== 'eclipse') continue;
    const s = e.t - ECLIPSE_WEEK, words = `Eclipse week begins: ${e.text.toLowerCase()}`;
    lines.push('BEGIN:VEVENT', `UID:eclweek-${Math.round(e.t / 1000)}@lumerian-orrery`, `DTSTAMP:${stamp(stampNow)}`, `DTSTART;VALUE=DATE:${day(s)}`, `DTEND;VALUE=DATE:${day(s + 864e5)}`,
      `SUMMARY:${clean(words)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${clean(words)}`, 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT');
    count++;
  }
  lines.push('END:VCALENDAR');
  return { text: lines.join('\r\n'), count };
}

/** A calendar file (.ics) of events, for the phone's or computer's own calendar and its reminders; returns how many entries. */
export function downloadIcs(events: SkyEvent[], leadMinutes = 60): number {
  const { text, count } = icsText(events, leadMinutes);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  a.download = 'lumerian-sky-events.ics';
  a.click();
  URL.revokeObjectURL(a.href);
  return count;
}
