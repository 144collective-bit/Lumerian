// Calendar files (.ics, RFC 5545): what the calendar shows, written out for a phone's or computer's own calendar, and
// events read in from one. The person's own events keep their repeats as rules (and their days off as exceptions), so
// the other calendar follows them for ever; lunar repeats, which no other calendar understands, are written out one
// by one. Times of the sky are exact moments (UTC); the person's own times are wall-clock times, as they wrote them.
import type { CalItem } from './data';
import { zonedToUtc } from '../natal';
import { keyOf, shiftDay, isLunar, normalize, type MyEvent, type Repeat } from './model';

const pad = (n: number) => String(n).padStart(2, '0');
const utc = (t: number) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const dateOnly = (key: string) => key.replace(/-/g, '');
const local = (key: string, time: string) => `${dateOnly(key)}T${time.replace(':', '')}00`;
/** Text as a calendar file wants it: backslashes, semicolons, commas and new lines escaped; no variation selectors. */
export const escText = (s: string) => s.replace(/︎|️/g, '').replace(/\\/g, '\\\\').replace(/[;,]/g, (m) => '\\' + m).replace(/\r?\n/g, '\\n');
/** Lines longer than 75 bytes are folded onto continuation lines that start with a space. */
export function fold(line: string): string {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = []; let cur = '', n = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (n + b > (parts.length ? 74 : 75)) { parts.push(cur); cur = ''; n = 0; }
    cur += ch; n += b;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

function rrule(r: Repeat): string | null {
  const freq = { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' }[r.f as 'day'];
  if (!freq) return null;
  return `RRULE:FREQ=${freq}${(r.n ?? 1) > 1 ? `;INTERVAL=${r.n}` : ''}${r.until ? `;UNTIL=${dateOnly(r.until)}` : r.count ? `;COUNT=${r.count}` : ''}`;
}
function alarm(minutesBefore: number, title: string, allDay: boolean): string[] {
  // an all-day event's reminder is counted back from nine in the morning
  const m = allDay ? 9 * 60 - minutesBefore : -minutesBefore;
  return ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escText(title)}`, `TRIGGER:${m < 0 ? '-' : ''}PT${Math.abs(m)}M`, 'END:VALARM'];
}

/** One event of the person's own, with its repeat rule, or (for a lunar repeat) its occurrences one by one. */
function ownLines(ev: MyEvent, occ: CalItem[], stamp: string): string[] {
  const lines: string[] = [];
  const body = (uid: string, date: string, extra: string[], start?: number, end?: number) => {
    lines.push('BEGIN:VEVENT', `UID:${uid}@lumerian-orrery`, `DTSTAMP:${stamp}`);
    if (start !== undefined && end !== undefined) lines.push(`DTSTART:${utc(start)}`, `DTEND:${utc(end)}`);
    else if (ev.time) lines.push(`DTSTART:${local(date, ev.time)}`, `DTEND:${ev.end ? local(ev.end > ev.time ? date : shiftDay(date, 1), ev.end) : local(date, `${pad((Number(ev.time.slice(0, 2)) + 1) % 24)}:${ev.time.slice(3)}`)}`);
    else lines.push(`DTSTART;VALUE=DATE:${dateOnly(date)}`, `DTEND;VALUE=DATE:${dateOnly(shiftDay(ev.endDate ? shiftDay(date, Math.round((new Date(ev.endDate + 'T12:00').getTime() - new Date(ev.date + 'T12:00').getTime()) / 864e5)) : date, 1))}`);
    lines.push(`SUMMARY:${escText(ev.text)}`, ...extra);
    if (ev.notes) lines.push(`DESCRIPTION:${escText(ev.notes)}`);
    if (ev.cat) lines.push(`CATEGORIES:${escText(ev.cat)}`);
    if (ev.remind !== undefined && ev.remind !== null) lines.push(...alarm(ev.remind, ev.text, !ev.time && start === undefined));
    lines.push('END:VEVENT');
  };
  if (isLunar(ev.repeat)) for (const o of occ) body(`${ev.id}-${o.date}`, o.date, [], o.allDay ? undefined : o.start, o.allDay ? undefined : o.end);
  else body(ev.id, ev.date, [ev.repeat ? rrule(ev.repeat) : null, ...(ev.skip?.length && ev.repeat ? [ev.time ? `EXDATE:${ev.skip.map((k) => local(k, ev.time!)).join(',')}` : `EXDATE;VALUE=DATE:${ev.skip.map(dateOnly).join(',')}`] : [])].filter((x): x is string => !!x));
  return lines;
}

/** A calendar file holding the given items. The person's own events are written whole (see ownLines); the rest as
 *  moments of a quarter of an hour, or as days, or (a void-of-course Moon) as the stretch of time they cover. */
export function icsFor(items: CalItem[], events: MyEvent[], stampNow = Date.now(), name = 'Lumerian'): { text: string; count: number } {
  const stamp = utc(stampNow), lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lumerian//Calendar//EN', 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${escText(name)}`];
  let count = 0;
  const mine = new Map<string, CalItem[]>();
  for (const it of items) if (it.ref.eventId) { const l = mine.get(it.ref.eventId) ?? []; l.push(it); mine.set(it.ref.eventId, l); }
  for (const ev of events) { const occ = mine.get(ev.id); if (!occ) continue; lines.push(...ownLines(ev, occ, stamp)); count += isLunar(ev.repeat) ? occ.length : 1; }
  for (const it of items) {
    if (it.ref.eventId) continue;
    lines.push('BEGIN:VEVENT', `UID:${it.id.replace(/[^\w:.-]/g, '')}@lumerian-orrery`, `DTSTAMP:${stamp}`);
    if (it.allDay) lines.push(`DTSTART;VALUE=DATE:${dateOnly(it.date)}`, `DTEND;VALUE=DATE:${dateOnly(shiftDay(it.last, 1))}`);
    else lines.push(`DTSTART:${utc(it.start)}`, `DTEND:${utc(it.end > it.start ? it.end : it.start + 15 * 60000)}`);
    lines.push(`SUMMARY:${escText(it.title)}`);
    const desc = [it.sub, it.about].filter(Boolean).join('\n');
    if (desc) lines.push(`DESCRIPTION:${escText(desc)}`);
    lines.push(`CATEGORIES:${it.layer}`, 'END:VEVENT');
    count++;
  }
  lines.push('END:VCALENDAR');
  return { text: lines.map(fold).join('\r\n') + '\r\n', count };
}

export function download(text: string, file: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  a.download = file;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- reading a calendar file ----------
const unescText = (s: string) => s.replace(/\\n/gi, '\n').replace(/\\([\\;,])/g, '$1');
interface Prop { name: string; params: Record<string, string>; value: string }
function props(block: string[]): Prop[] {
  return block.map((line) => {
    const colon = (() => { let q = false; for (let i = 0; i < line.length; i++) { if (line[i] === '"') q = !q; else if (line[i] === ':' && !q) return i; } return -1; })();
    if (colon < 0) return null;
    const [name, ...ps] = line.slice(0, colon).split(';');
    const params: Record<string, string> = {};
    for (const p of ps) { const [k, v = ''] = p.split('='); params[k.toUpperCase()] = v.replace(/^"|"$/g, ''); }
    return { name: name.toUpperCase(), params, value: line.slice(colon + 1) };
  }).filter((p): p is Prop => !!p);
}
/** A DTSTART or DTEND as a local day and time ("HH:MM", or null for a whole day). */
function when(p: Prop | undefined): { date: string; time: string | null } | null {
  if (!p) return null;
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(p.value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, , z] = m, date = `${y}-${mo}-${d}`;
  if (!h || p.params.VALUE === 'DATE') return { date, time: null };
  let t: number | null = null;
  if (z) t = Date.UTC(+y, +mo - 1, +d, +h, +mi);
  else if (p.params.TZID) { try { t = zonedToUtc(date, `${h}:${mi}`, p.params.TZID); } catch { t = null; } }
  if (t === null) return { date, time: `${h}:${mi}` }; // floating: the wall clock as written
  const l = new Date(t);
  return { date: keyOf(l), time: `${pad(l.getHours())}:${pad(l.getMinutes())}` };
}
function hash(s: string) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

export interface Imported { events: MyEvent[]; simplified: number; skipped: number }
/** The events in a calendar file. A file read twice gives the same ids, so importing again replaces rather than doubles. */
export function parseIcs(text: string): Imported {
  const lines = text.replace(/\r\n|\r/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const out: MyEvent[] = []; let simplified = 0, skipped = 0, block: string[] | null = null, depth = 0;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { block = []; depth = 0; continue; }
    if (!block) continue;
    if (line.startsWith('BEGIN:')) { depth++; continue; }
    if (line.startsWith('END:') && depth > 0) { depth--; continue; }
    if (depth > 0) continue; // alarms and the like inside an event
    if (line !== 'END:VEVENT') { block.push(line); continue; }
    const ps = props(block), get = (n: string) => ps.find((p) => p.name === n);
    block = null;
    const s = when(get('DTSTART')), title = unescText(get('SUMMARY')?.value ?? '').trim();
    if (!s || !title) { skipped++; continue; }
    const e = when(get('DTEND'));
    const ev: MyEvent = { id: 'ics-' + hash(get('UID')?.value ?? `${title}${s.date}${s.time}`), date: s.date, time: s.time, text: title.slice(0, 200) };
    if (s.time && e?.time && (e.date === s.date || e.date === shiftDay(s.date, 1)) && e.time !== s.time) ev.end = e.time;
    if (!s.time && e && !e.time) { const last = shiftDay(e.date, -1); if (last > s.date) ev.endDate = last; }
    const desc = get('DESCRIPTION'); if (desc) ev.notes = unescText(desc.value).slice(0, 4000);
    const rr = get('RRULE');
    if (rr) {
      const r: Record<string, string> = Object.fromEntries(rr.value.split(';').map((kv) => kv.split('=') as [string, string]));
      const f = ({ DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' } as Record<string, Repeat['f']>)[r.FREQ];
      if (f) {
        ev.repeat = { f, n: Number(r.INTERVAL) || 1 };
        if (r.UNTIL) ev.repeat.until = `${r.UNTIL.slice(0, 4)}-${r.UNTIL.slice(4, 6)}-${r.UNTIL.slice(6, 8)}`;
        else if (r.COUNT) ev.repeat.count = Number(r.COUNT);
        // several weekdays, or "the second Tuesday", cannot be said here: the repeat keeps to the first day's pattern
        if ((r.BYDAY && r.BYDAY.includes(',')) || /\d/.test(r.BYDAY ?? '') || r.BYSETPOS || r.BYMONTHDAY?.includes(',')) simplified++;
      } else simplified++;
      const ex = ps.filter((p) => p.name === 'EXDATE').flatMap((p) => p.value.split(',').map((v) => when({ ...p, value: v })?.date)).filter((x): x is string => !!x);
      if (ex.length) ev.skip = ex;
    }
    // reminders are set in Lumerian rather than taken from the other calendar
    const clean = normalize(ev);
    if (clean) out.push(clean); else skipped++;
  }
  return { events: out, simplified, skipped };
}
