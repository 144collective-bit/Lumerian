// The mission timeline: a strip under the clock marking each spacecraft's launch, close passes, arrivals in orbit and
// end. With no spacecraft chosen it shows every launch; choosing one shows that craft's own events.
import { CRAFT, byId, val, type Body, type OrbitEntry } from './data';
import { TDB_UT } from './orbits';

export type EventKind = 'launch' | 'flyby' | 'arrive' | 'leave' | 'end';
export interface MissionEvent { kind: EventKind; ms: number; craft: string; body?: string; ca?: number; dist?: number; label: string }

/** Milliseconds (UTC) from a Julian date in TDB. */
export const msOfTdb = (jd: number) => (jd - 2440587.5) * 864e5 - TDB_UT * 1000;
const msOfDate = (d: string) => Date.parse(d + 'T00:00:00Z');
/** Milliseconds from a Julian date that stands for a calendar date (arrival and departure dates), not an instant. */
const msOfDay = (jd: number) => (jd - 2440587.5) * 864e5;
const name = (id: string) => byId.get(id)?.name ?? id;

/** How close a pass came: height above the body's mean radius where it is known, else distance from its centre. */
export function passText(body: string, dist: number): string {
  const r = val(byId.get(body), 'r');
  const km = (x: number) => `${Math.round(x).toLocaleString('en-GB')} km`;
  return r !== undefined && dist - r > 0 ? `${km(dist - r)} above ${name(body)}` : `${km(dist)} from ${name(body)}'s centre`;
}

/** The date a craft entered orbit (its path about the body starts a month before). */
export const arrival = (o: OrbitEntry) => o.arrive ?? o.from + 30;

/** One craft's events, in time order. A pass of the body a craft is arriving at, within days of arriving, is the
 *  arrival itself and is left out. */
export function craftEvents(b: Body, orbits: OrbitEntry[]): MissionEvent[] {
  const c = b.craft; if (!c) return [];
  const own = orbits.filter((o) => o.craft === b.id);
  const ev: MissionEvent[] = [{ kind: 'launch', ms: msOfDate(c.launch), craft: b.id, label: `${b.name} launched` }];
  for (const f of c.flybys) {
    if (own.some((o) => o.body === f.body && Math.abs(f.ca - arrival(o)) < 3)) continue;
    ev.push({ kind: 'flyby', ms: msOfTdb(f.ca), craft: b.id, body: f.body, ca: f.ca, dist: f.dist, label: `${name(f.body)}: closest pass` });
  }
  for (const o of own) {
    ev.push({ kind: 'arrive', ms: msOfDay(arrival(o)), craft: b.id, body: o.body, label: `In orbit around ${name(o.body)}` });
    // leaving one world for another (Dawn left Vesta for Ceres); a craft that ended in orbit has its end instead
    const next = own.find((x) => arrival(x) > o.to);
    if (next) ev.push({ kind: 'leave', ms: msOfDay(o.to), craft: b.id, body: o.body, label: `Left ${name(o.body)} for ${name(next.body)}` });
  }
  if (c.end) ev.push({ kind: 'end', ms: msOfDate(c.end), craft: b.id, label: `End of ${c.mission}` });
  return ev.sort((a, z) => a.ms - z.ms);
}

/** Every spacecraft's launch, for the strip when no craft is chosen. */
export const launches = (): MissionEvent[] =>
  CRAFT.filter((b) => b.craft).map((b) => ({ kind: 'launch' as const, ms: msOfDate(b.craft!.launch), craft: b.id, label: `${b.name} launched` })).sort((a, z) => a.ms - z.ms);

/** The span the strip covers, padded so the first and last marks are not on its edges. */
export function span(ev: MissionEvent[], b?: Body, now = Date.now()): [number, number] {
  let a = Math.min(...ev.map((e) => e.ms)), z = Math.max(...ev.map((e) => e.ms));
  if (b?.craft) z = Math.max(z, b.craft.end ? msOfDate(b.craft.end) : Math.min(msOfTdb(b.craft.track.to), now));
  else z = Math.max(z, now);
  const pad = Math.max((z - a) * 0.03, 864e5 * 5);
  return [a - pad, z + pad];
}

const SHAPE: Record<EventKind, string> = { launch: 'Launch', flyby: 'Close pass', arrive: 'Arrival in orbit', leave: 'Departure', end: 'End' };
const fmtDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** The strip itself. `pick` is called with the event a mark was chosen for. */
export class Timeline {
  private key = ''; private ev: MissionEvent[] = []; private a = 0; private z = 1;
  private track: HTMLElement; private now: HTMLElement;
  constructor(private root: HTMLElement, private orbits: () => OrbitEntry[], pick: (e: MissionEvent) => void,
    tip: { show(html: string, x: number, y: number): void; hide(): void }) {
    root.innerHTML = `<p class="tl-head"><b class="tl-name"></b><span class="dim tl-span"></span><button class="btn small tl-all" hidden>All missions</button></p>
      <div class="tl-track" role="list"></div><p class="tl-axis dim"><span class="tl-a"></span><span class="tl-z"></span></p>`;
    this.track = root.querySelector('.tl-track')!;
    this.now = document.createElement('i'); this.now.className = 'tl-now';
    new ResizeObserver(() => this.layout()).observe(this.track);
    const mark = (t: EventTarget | null) => (t as HTMLElement | null)?.closest<HTMLElement>('[data-ev]');
    const show = (m: HTMLElement, x: number, y: number) => {
      const e = this.ev[+m.dataset.ev!];
      tip.show(this.html(e), x, y);
    };
    this.track.addEventListener('pointermove', (e) => { const m = mark(e.target); m ? show(m, e.clientX, e.clientY) : tip.hide(); });
    this.track.addEventListener('pointerleave', () => tip.hide());
    this.track.addEventListener('focusin', (e) => { const m = mark(e.target); if (m) { const r = m.getBoundingClientRect(); show(m, r.left, r.top); } });
    this.track.addEventListener('focusout', () => tip.hide());
    root.querySelector('.tl-all')!.addEventListener('click', () => { location.hash = '#/'; });
    this.track.addEventListener('click', (e) => { const m = mark(e.target); if (m) { tip.hide(); pick(this.ev[+m.dataset.ev!]); } });
  }
  private html(e: MissionEvent): string {
    const craft = byId.get(e.craft)?.name ?? e.craft;
    const what = e.kind === 'flyby' && e.body && e.dist !== undefined ? `Closest pass: ${passText(e.body, e.dist)}` : e.label;
    return `<b>${esc(craft)}</b> · ${esc(SHAPE[e.kind])}<br>${esc(what)}<br><span class="dim">${fmtDate(e.ms)} · click to go there</span>`;
  }
  /** Redraw for the chosen craft (or none), then place the marker for the time shown. */
  update(selected: string | undefined, time: number) {
    const b = selected ? byId.get(selected) : undefined, craft = b?.craft ? b : undefined;
    const key = `${craft?.id ?? ''}|${this.orbits().length}`;
    if (key !== this.key) {
      this.key = key;
      this.ev = craft ? craftEvents(craft, this.orbits()) : launches();
      [this.a, this.z] = span(this.ev, craft);
      const r = this.root;
      r.querySelector('.tl-name')!.textContent = craft ? craft.name : 'Spacecraft launches';
      r.querySelector('.tl-span')!.textContent = craft ? ` ${new Date(this.ev[0].ms).getUTCFullYear()}–${craft.craft!.end ? craft.craft!.end.slice(0, 4) : 'today'}` : '';
      r.querySelector<HTMLElement>('.tl-all')!.hidden = !craft;
      r.querySelector('.tl-a')!.textContent = String(new Date(this.a).getUTCFullYear());
      r.querySelector('.tl-z')!.textContent = String(new Date(this.z).getUTCFullYear());
      this.track.innerHTML = this.ev.map((e, i) =>
        `<button class="tl-m ${e.kind}" role="listitem" data-ev="${i}" style="left:${this.x(e.ms)}%" aria-label="${esc(`${byId.get(e.craft)?.name}: ${e.label}, ${fmtDate(e.ms)}`)}"><i></i></button>`).join('');
      this.track.append(this.now);
      this.layout();
    }
    const x = this.x(time);
    this.now.hidden = x < 0 || x > 100;
    this.now.style.left = `${Math.max(0, Math.min(100, x))}%`;
  }
  /** Marks closer than a hit target apart are moved onto rows above and below the line, so each can be pointed at. */
  private layout() {
    const w = this.track.clientWidth; if (!w) return;
    const last = [-Infinity, -Infinity, -Infinity], dy = [0, -10, 10];
    this.track.querySelectorAll<HTMLElement>('.tl-m').forEach((m) => {
      const px = (parseFloat(m.style.left) / 100) * w;
      let row = last.findIndex((l) => px - l >= 14);
      if (row < 0) row = last.indexOf(Math.min(...last));
      last[row] = px; m.style.transform = `translateY(${dy[row]}px)`;
    });
  }
  private x(ms: number) { return (100 * (ms - this.a)) / (this.z - this.a); }
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
