// Quick add: one line of plain words turned into an event. "Tea with Sam tomorrow 3pm", "Ritual every Full Moon",
// "Rest in my Chrism window", "Dentist 24 dec 9:30-10:15 #health". What is not a day, a time, a repeat or a #category
// is the title.
import { keyOf, shiftDay, noon, type Category, type Repeat } from './model';

export interface QuickCtx {
  now: Date;
  /** the next New and Full Moon, and the start of your next Chrism window, as days ("2026-12-24"); null if unknown */
  nextNew: string | null; nextFull: string | null; nextChrism: string | null;
  cats: Category[];
}
export interface Quick {
  title: string;
  date: string;
  time: string | null; end: string | null;
  repeat?: Repeat;
  cat?: string;
  /** what was read from the words, for the preview: e.g. ['tomorrow', '3pm'] */
  read: string[];
  /** set when the words ask for something that cannot be had (a Chrism window with no chart) */
  problem?: string;
}

const pad = (n: number) => String(n).padStart(2, '0');
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const MON = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const DAY = '(sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)';

/** "3", "30", "pm" → "15:30"; null when it is not a time of day. */
function hhmm(h: string, m: string | undefined, ap: string | undefined): string | null {
  let hour = Number(h); const min = m ? Number(m) : 0;
  if (min > 59) return null;
  if (ap) { if (hour < 1 || hour > 12) return null; hour = (hour % 12) + (ap.toLowerCase() === 'pm' ? 12 : 0); }
  if (hour > 23) return null;
  return `${pad(hour)}:${pad(min)}`;
}

/** Reads one line. Null when there is no title left once the day and time are taken out. */
export function parseQuick(line: string, ctx: QuickCtx): Quick | null {
  let s = ` ${line.replace(/\s+/g, ' ').trim()} `;
  const today = keyOf(ctx.now), read: string[] = [];
  let date: string | null = null, time: string | null = null, end: string | null = null, repeat: Repeat | undefined, cat: string | undefined, problem: string | undefined;
  /** Takes the first match out of the line and hands its groups to `f`; a match `f` turns down is left in place. */
  const take = (re: RegExp, f: (m: RegExpExecArray) => boolean | void) => {
    const m = re.exec(s); if (!m) return;
    if (f(m) === false) return;
    read.push(m[0].trim());
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
  };

  // #category, by name or id
  take(/\s#([\w-]+)/i, (m) => { const c = ctx.cats.find((x) => x.id.toLowerCase() === m[1].toLowerCase() || x.name.toLowerCase() === m[1].toLowerCase()); if (!c) return false; cat = c.id; });

  // repeats: by the clock, and by the Moon
  take(/\s(?:every|each)\s+(?:the\s+)?(full moon|new moon|first quarter|last quarter|chrism(?: window)?|lunar return)\b/i, (m) => {
    const w = m[1].toLowerCase();
    repeat = { f: w.startsWith('full') ? 'full' : w.startsWith('new') ? 'new' : w.startsWith('first') ? 'first' : w.startsWith('last') ? 'last' : w.startsWith('chrism') ? 'chrism' : 'lunarreturn' };
    if (repeat.f === 'full' && ctx.nextFull) date = ctx.nextFull;
    if (repeat.f === 'new' && ctx.nextNew) date = ctx.nextNew;
    if (repeat.f === 'chrism') { if (ctx.nextChrism) date = ctx.nextChrism; else problem = 'Your Chrism window needs your birth chart'; }
  });
  take(new RegExp(`\\s(?:every|each)\\s+${DAY}\\b`, 'i'), (m) => { repeat = { f: 'week', n: 1 }; const want = DAYS.findIndex((d) => d.startsWith(m[1].toLowerCase().slice(0, 3))); date = nextWeekday(today, want, true); });
  take(/\s(?:every\s+(day|week|month|year)|(daily|weekly|monthly|yearly|annually))\b/i, (m) => {
    const w = (m[1] ?? m[2]).toLowerCase();
    repeat = { f: w.startsWith('d') ? 'day' : w.startsWith('w') ? 'week' : w.startsWith('m') ? 'month' : 'year', n: 1 };
  });

  // a day by the Moon
  take(/\s(?:at|on|for)?\s*(?:the\s+)?(?:next\s+)?(full moon|new moon)\b/i, (m) => {
    const k = m[1].toLowerCase().startsWith('full') ? ctx.nextFull : ctx.nextNew; if (!k) return false; date = k;
  });
  take(/\s(?:in|during|at|on|for)?\s*(?:my\s+)?(?:next\s+)?chrism(?:\s+window)?\b/i, () => {
    if (ctx.nextChrism) date = ctx.nextChrism; else problem = 'Your Chrism window needs your birth chart';
  });

  // a time, or a span of time: "3-5pm", "15:00–16:30", "from 9am to 11", "at 3pm", "noon"
  take(/\s(?:at\s+|from\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?\s*(?:-|–|to|until|till)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?(?=\s)/i, (m) => {
    if (!m[2] && !m[3] && !m[5] && !m[6]) return false; // "3-5" alone could be anything
    const a = hhmm(m[1], m[2], m[3] ?? (m[6] && Number(m[1]) <= Number(m[4]) ? m[6] : undefined)), b = hhmm(m[4], m[5], m[6]);
    if (!a || !b) return false; time = a; end = b;
  });
  if (!time) take(/\s(?:at\s+)?(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)(?=\s)/i, (m) => { const t = hhmm(m[1], m[2], m[3]); if (!t) return false; time = t; });
  if (!time) take(/\s(?:at\s+)?(\d{1,2})[:](\d{2})(?=\s)/i, (m) => { const t = hhmm(m[1], m[2], undefined); if (!t) return false; time = t; });
  // "at 3" means the afternoon: nobody books 3 in the morning without saying so
  if (!time) take(/\sat\s+(\d{1,2})(?=\s)/i, (m) => { const h = Number(m[1]); const t = hhmm(String(h >= 1 && h <= 7 ? h + 12 : h), undefined, undefined); if (!t) return false; time = t; });
  if (!time) take(/\s(?:at\s+)?(noon|midday|midnight)\b/i, (m) => { time = m[1].toLowerCase() === 'midnight' ? '00:00' : '12:00'; });
  if (!time) take(/\s(?:in the\s+)?(morning|afternoon|evening)\b/i, (m) => { time = { morning: '09:00', afternoon: '14:00', evening: '19:00' }[m[1].toLowerCase()]!; });

  // a day by the calendar
  if (!date) take(/\s(?:on\s+)?(?:the\s+)?day after tomorrow\b/i, () => { date = shiftDay(today, 2); });
  if (!date) take(/\s(?:on\s+)?(today|tonight|tomorrow|tmrw|tmr)\b/i, (m) => { const w = m[1].toLowerCase(); date = w === 'today' || w === 'tonight' ? today : shiftDay(today, 1); if (w === 'tonight' && !time) time = '20:00'; });
  if (!date) take(/\sin\s+(\d{1,3}|a|one|two|three)\s+(day|week|month)s?\b/i, (m) => {
    const n = ({ a: 1, one: 1, two: 2, three: 3 } as Record<string, number>)[m[1].toLowerCase()] ?? Number(m[1]), u = m[2].toLowerCase();
    if (u === 'month') { const d = noon(today); d.setMonth(d.getMonth() + n); date = keyOf(d); } else date = shiftDay(today, n * (u === 'week' ? 7 : 1));
  });
  if (!date) take(/\snext week\b/i, () => { date = shiftDay(today, 7); });
  if (!date) take(/\s(\d{4})-(\d{2})-(\d{2})\b/, (m) => { const k = `${m[1]}-${m[2]}-${m[3]}`; if (isNaN(noon(k).getTime())) return false; date = k; });
  if (!date) take(new RegExp(`\\s(?:on\\s+)?(?:${DAY}\\s+)?(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}(?:\\s+(\\d{4}))?\\b`, 'i'), (m) => { const k = dayOf(Number(m[2]), m[3], m[4], today); if (!k) return false; date = k; });
  if (!date) take(new RegExp(`\\s(?:on\\s+)?(?:${DAY}\\s+)?${MON}\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`, 'i'), (m) => { const k = dayOf(Number(m[3]), m[2], m[4], today); if (!k) return false; date = k; });
  if (!date) take(/\s(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?=\s)/, (m) => {
    // day first, as most of the world writes it, unless that cannot be a date
    let d = Number(m[1]), mo = Number(m[2]); if (mo > 12 && d <= 12) [d, mo] = [mo, d];
    const k = dayOf(d, MONTHS[mo - 1] ?? '', m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : undefined, today); if (!k) return false; date = k;
  });
  // a weekday is the next one to come (today's name means a week from today)
  // (a short name only after "on", so "the sun" stays a sun)
  if (!date) take(/\s(?:on\s+(?:(?:this|next)\s+)?(sun|mon|tues?|wed|thu(?:rs?)?|fri|sat)|(?:on\s+)?(?:(?:this|next)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday))\b/i, (m) => {
    date = nextWeekday(today, DAYS.findIndex((d) => d.startsWith((m[1] ?? m[2]).toLowerCase().slice(0, 3))), true);
  });

  // what is left is the title, without the little words the day and time leave behind
  let title = s.replace(/\s+/g, ' ').trim();
  for (let i = 0; i < 3; i++) title = title.replace(/^(?:at|on|in|from|for|the|every|each|during|my|,|-|–)\s+/i, '').replace(/\s+(?:at|on|in|from|for|the|every|each|during|my|,|-|–)$/i, '').trim();
  title = title.replace(/[,–-]\s*$/, '').trim();
  if (!title) return null;
  return { title: title.charAt(0).toUpperCase() + title.slice(1), date: date ?? today, time, end, repeat, cat, read, problem };
}

/** A day of a month, in the given year or (when none) the next time it comes round. */
function dayOf(d: number, mon: string, year: string | undefined, today: string): string | null {
  const mi = MONTHS.indexOf(mon.toLowerCase().slice(0, 3)); if (mi < 0 || d < 1 || d > 31) return null;
  let y = year ? Number(year) : noon(today).getFullYear();
  const make = () => { const dt = new Date(y, mi, d, 12); return dt.getMonth() === mi ? keyOf(dt) : null; };
  let k = make(); if (!k) return null;
  if (!year && k < today) { y += 1; k = make(); }
  return k;
}
/** The next given weekday: today counts unless `after` is set. */
function nextWeekday(today: string, want: number, after: boolean): string {
  const d = noon(today).getDay(); let n = (want - d + 7) % 7; if (n === 0 && after) n = 7;
  return shiftDay(today, n);
}
