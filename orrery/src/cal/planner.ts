// Planning: finding a good time by the sky's conditions, and templates that set up a practice in one tap (an event with
// its repeat, its reminder and a few questions to write on).
import { BODIES, SIGNS } from '../correspondences';
import type { BodyId } from '../ephemeris';
import type { GoodOpts } from './astro';
import { newId, keyOf, noon, shiftDay, type MyEvent } from './model';
import { esc, clock } from './views';

const ELEMENT_SIGNS: Record<string, number[]> = { Fire: [0, 4, 8], Earth: [1, 5, 9], Air: [2, 6, 10], Water: [3, 7, 11] };
const HOURS: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

/** Ready-made sets of conditions, each for a kind of undertaking. */
export const PRESETS: { id: string; name: string; line: string; o: Partial<GoodOpts> & { element?: string } }[] = [
  { id: 'begin', name: 'Begin something', line: 'Waxing Moon, not void, Mercury direct, clear of eclipses', o: { phase: 'waxing', notVoid: true, direct: ['mercury'], noEclipse: true } },
  { id: 'release', name: 'Let something go', line: 'Waning Moon, not void', o: { phase: 'waning', notVoid: true } },
  { id: 'love', name: 'Love and beauty', line: 'Waxing Moon in an Earth or Air sign, Venus direct, the hour of Venus', o: { phase: 'waxing', notVoid: true, direct: ['venus'], signs: [1, 6, 2, 10], hour: 'venus' } },
  { id: 'study', name: 'Study and writing', line: 'Mercury direct, Moon not void, the hour of Mercury', o: { notVoid: true, direct: ['mercury'], hour: 'mercury' } },
  { id: 'reading', name: 'A reading', line: 'Moon in a Water sign, not void', o: { notVoid: true, signs: [3, 7, 11] } },
  { id: 'courage', name: 'Courage and action', line: 'Waxing Moon in a Fire sign, Mars direct, the hour of Mars', o: { phase: 'waxing', notVoid: true, direct: ['mars'], signs: [0, 4, 8], hour: 'mars' } },
];

export function plannerHtml(o: GoodOpts, days: number, hasPlace: boolean, hasChart: boolean): string {
  const chk = (n: string, t: string, on: boolean, dis = false, small = '') => `<label class="switch"><input type="checkbox" name="${n}"${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span>${esc(t)}${small ? ` <small>${esc(small)}</small>` : ''}</span></label>`;
  const elementOf = Object.entries(ELEMENT_SIGNS).find(([, s]) => s.length === o.signs.length && s.every((x) => o.signs.includes(x)))?.[0] ?? '';
  return `<div class="pl">
    <h3>Find a good time</h3>
    <p class="note">Choose what matters, and Lumerian finds the stretches of time that meet all of it, to the minute.</p>
    <div class="chips pl-presets">${PRESETS.map((p) => `<button class="chip" data-preset="${p.id}" title="${esc(p.line)}">${esc(p.name)}</button>`).join('')}</div>
    <form class="pl-form">
      <div class="ed-row">
        <label class="ed-f"><span>Within</span><select name="days">${[[14, 'the next two weeks'], [30, 'the next month'], [60, 'the next two months'], [90, 'the next three months']].map(([n, t]) => `<option value="${n}"${days === n ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="ed-f"><span>The Moon</span><select name="phase">${[['any', 'Any phase'], ['waxing', 'Waxing (growing)'], ['waning', 'Waning (letting go)']].map(([v, t]) => `<option value="${v}"${o.phase === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="ed-f"><span>Moon in</span><select name="element"><option value="">Any sign</option>${Object.keys(ELEMENT_SIGNS).map((e) => `<option value="${e}"${elementOf === e ? ' selected' : ''}>a ${e} sign</option>`).join('')}${SIGNS.map((s, i) => `<option value="s${i}"${o.signs.length === 1 && o.signs[0] === i ? ' selected' : ''}>${s.glyph} ${s.name}</option>`).join('')}</select></label>
      </div>
      <div class="pl-checks">
        ${chk('notVoid', 'Moon not void of course', o.notVoid)}
        ${chk('mercury', 'Mercury direct', o.direct.includes('mercury'))}${chk('venus', 'Venus direct', o.direct.includes('venus'))}${chk('mars', 'Mars direct', o.direct.includes('mars'))}
        ${chk('noEclipse', 'Clear of eclipses', o.noEclipse, false, 'three days either side')}
        ${chk('noHard', 'No hard transits to my chart', o.noHard, !hasChart, hasChart ? 'Mars to Pluto, square, opposition or conjunction' : 'add your chart first')}
        ${chk('chrism', 'In my Chrism window', o.chrism, !hasChart, hasChart ? '' : 'add your chart first')}
      </div>
      <div class="ed-row">
        <label class="ed-f"><span>Planetary hour</span><select name="hour"${hasPlace ? '' : ' disabled'}><option value="">${hasPlace ? 'Any hour' : 'Set a location in Settings'}</option>${HOURS.map((b) => `<option value="${b}"${o.hour === b ? ' selected' : ''}>${BODIES[b].glyph} ${BODIES[b].name}</option>`).join('')}</select></label>
        <label class="ed-f"><span>Between</span><span class="ed-pair"><input type="time" name="wakeFrom" value="${o.waking ? hm(o.waking[0]) : '08:00'}"><input type="time" name="wakeTo" value="${o.waking ? hm(o.waking[1]) : '22:00'}"></span></label>
        <label class="ed-f"><span>At least</span><select name="min">${[[15, '15 minutes'], [30, '30 minutes'], [60, 'an hour'], [120, 'two hours'], [180, 'three hours']].map(([n, t]) => `<option value="${n}"${o.minMinutes === n ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <div class="btn-row"><button class="primary" type="submit">Find times</button></div>
    </form>
    <div class="pl-out" aria-live="polite"></div>
    <h3>Templates</h3>
    <p class="note">Each one adds a repeating event with its reminder and a few questions to write on.</p>
    <div class="pl-tpls">${TEMPLATES.map((t) => `<button class="pl-tpl" data-tpl="${t.id}"${t.chart && !hasChart ? ' disabled' : ''}><b>${esc(t.glyph)} ${esc(t.name)}</b><span>${esc(t.line)}${t.chart && !hasChart ? ' · needs your chart' : ''}</span></button>`).join('')}</div>
  </div>`;
}
const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const mins = (s: string, d: number) => { const m = /^(\d\d):(\d\d)$/.exec(s); return m ? Number(m[1]) * 60 + Number(m[2]) : d; };

export function readPlanner(f: HTMLFormElement): { o: GoodOpts; days: number } {
  const fd = new FormData(f), on = (n: string) => fd.get(n) === 'on', el = String(fd.get('element') ?? '');
  const signs = el.startsWith('s') ? [Number(el.slice(1))] : el ? ELEMENT_SIGNS[el] : [];
  const a = mins(String(fd.get('wakeFrom') ?? ''), 0), b = mins(String(fd.get('wakeTo') ?? ''), 24 * 60);
  return {
    days: Number(fd.get('days')) || 30,
    o: { phase: (String(fd.get('phase')) as GoodOpts['phase']) || 'any', notVoid: on('notVoid'), signs, direct: (['mercury', 'venus', 'mars'] as BodyId[]).filter(on), noEclipse: on('noEclipse'),
      hour: (String(fd.get('hour') ?? '') || null) as BodyId | null, waking: a === 0 && b === 24 * 60 ? null : [a, b > a ? b : 24 * 60], noHard: on('noHard'), chrism: on('chrism'), minMinutes: Number(fd.get('min')) || 60 },
  };
}
export const DEFAULT_GOOD: GoodOpts = { phase: 'waxing', notVoid: true, signs: [], direct: ['mercury'], noEclipse: true, hour: null, waking: [8 * 60, 22 * 60], noHard: false, chrism: false, minMinutes: 60 };

/** The windows found, each with a button to book it. */
export function windowsHtml(w: { start: number; end: number }[], moonSignAt: (t: number) => number): string {
  if (!w.length) return '<p class="legend">No time meets all of that. Try fewer conditions, or a longer stretch.</p>';
  const dur = (ms: number) => { const m = Math.round(ms / 60000); return m >= 1440 ? `${Math.floor(m / 1440)} d ${Math.round((m % 1440) / 60)} h` : m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
  return `<p class="note">${w.length} window${w.length === 1 ? '' : 's'}${w.length === 40 ? ' (the first 40)' : ''}.</p><ul class="rows cal-rows pl-wins">${w.map((x) => {
    const k = keyOf(new Date(x.start)), s = SIGNS[moonSignAt(x.start)];
    return `<li><button data-book="${x.start}|${x.end}"><span class="ci-g">${s.glyph}</span><span class="ev-t">${esc(noon(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${clock(x.start)} – ${keyOf(new Date(x.end)) === k ? clock(x.end) : `${esc(new Date(x.end).toLocaleDateString(undefined, { weekday: 'short' }))} ${clock(x.end)}`}<small>${dur(x.end - x.start)} · Moon in ${s.name}</small></span><span class="p">Book ›</span></button></li>`;
  }).join('')}</ul>`;
}

export interface Template { id: string; name: string; glyph: string; line: string; chart?: boolean; make(today: string, me: { date: string } | null): MyEvent }
const base = (o: Partial<MyEvent> & Pick<MyEvent, 'text' | 'date'>): MyEvent => ({ id: newId(), time: null, created: Date.now(), ...o });
const nextWeekday = (today: string, wd: number) => { const d = noon(today).getDay(); return shiftDay(today, (wd - d + 7) % 7 || 7); };
export const TEMPLATES: Template[] = [
  { id: 'newmoon', name: 'New Moon intention', glyph: '●', line: 'At each New Moon, exactly: set an intention for the month', make: (t) => base({ text: 'New Moon intention', date: t, cat: 'ritual', repeat: { f: 'new' }, exact: true, remind: 60, tpl: 'newmoon',
    notes: 'What do I want to grow this month?\nWhat one step will I take in the first week?\nWhich card speaks for the intention?' }) },
  { id: 'fullmoon', name: 'Full Moon release', glyph: '○', line: 'At each Full Moon, exactly: see what has ripened, let go', make: (t) => base({ text: 'Full Moon release', date: t, cat: 'ritual', repeat: { f: 'full' }, exact: true, remind: 60, tpl: 'fullmoon',
    notes: 'What came to light since the New Moon?\nWhat am I ready to release?\nWhat am I grateful for?' }) },
  { id: 'chrism', name: 'Chrism window', glyph: '✧', line: 'Each month while the Moon is in your Sun sign: a quiet practice', chart: true, make: (t) => base({ text: 'Chrism window', date: t, cat: 'ritual', repeat: { f: 'chrism' }, remind: 0, tpl: 'chrism',
    notes: 'Keep these days quiet: moderation in food and drink, rest, prayer or meditation.\nWhat rose in me during the window?' }) },
  { id: 'lunarreturn', name: 'Lunar return check-in', glyph: '☽', line: 'Each month as the Moon comes back to its place in your chart', chart: true, make: (t) => base({ text: 'Lunar return check-in', date: t, cat: 'personal', repeat: { f: 'lunarreturn' }, exact: true, remind: 0, tpl: 'lunarreturn',
    notes: 'How have I felt this past month?\nWhat do I need, emotionally, in the month ahead?' }) },
  { id: 'solar', name: 'Solar return review', glyph: '☉', line: 'Each year on your birthday: look back, and set the year’s theme', chart: true, make: (t, me) => {
    const md = me ? me.date.slice(5) : t.slice(5); let d = `${t.slice(0, 4)}-${md}`; if (d < t) d = `${Number(t.slice(0, 4)) + 1}-${md}`; if (keyOf(noon(d)) !== d) d = d.replace(/-02-29$/, '-02-28');
    return base({ text: 'Solar return review', date: d, cat: 'personal', repeat: { f: 'year' }, remind: 1440, tpl: 'solar', notes: 'What did this year teach me?\nWhat is the theme of the year ahead?\nDraw one card for the year.' }); } },
  { id: 'weekly', name: 'Weekly reading', glyph: '🂡', line: 'Every Sunday evening: three cards for the week ahead', make: (t) => base({ text: 'Weekly reading', date: nextWeekday(t, 0), time: '19:00', end: '19:30', cat: 'reading', repeat: { f: 'week' }, remind: 15, tpl: 'weekly',
    notes: 'Past · present · what to work with.', link: { kind: 'guide', id: '#p=tarot&g=spreads/three', label: 'Spreads' } }) },
  { id: 'cards', name: 'Daily flashcards', glyph: '🂠', line: 'Every day: the flashcards due, to keep your streak', make: (t) => base({ text: 'Flashcards', date: t, time: '19:00', end: '19:10', cat: 'study', repeat: { f: 'day' }, remind: 0, tpl: 'cards', link: { kind: 'guide', id: '#p=alchemy&g=practice/flashcards', label: 'Flashcards' } }) },
];
