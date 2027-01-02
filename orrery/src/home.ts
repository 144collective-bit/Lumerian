// The home page: the greeting beside the live sky wheel and the sky at a glance, then today's reading for you (your strongest
// transit leading, the Moon through your houses, the card, a forecast for your Sun sign), your practice as
// one panel, your reading in the Library as another, and glass doors into every part of the app. Behind it all, a slow field of stars.
import { courseNow, keepCourse, learnOf, levelInfo, pathXp, openDay, questById, stageOf, isDue, type ShownId, type LearnState } from './learn/state';
import type { Side } from './wheel/tile';
import { UNITS, LESSONS, nextLesson, unitOf } from './learn/course';
import { unitArt } from './learn/unitArt';
import { geo, moonInfo, speed, voidOfCourse, nextIngress, type BodyId, type MoonInfo } from './ephemeris';
import { SIGNS, BODIES, signOf, type Sign } from './correspondences';
import { buildChart, loadStore, houseOf, type Chart } from './natal';
import { loadProfile } from './profile';
import { dayTransits, moonDay, signForecast, pointName, ordinal, HOUSE_TOPIC } from './daily';
import { cardOfDay } from './sheets';
import { loadProgress, dayKey, streak } from './progress';
import { deckStats, dueToday } from './flashcards';
import { reading, span } from './reading';
import type { Index } from './library/data';
import { TEN, arcArt, cardsArt, coverHtml, flameArt, globe, lessonArt, lightArt, orbitArt, ringInks, shelfHtml, wheelArt } from './homeArt';
import { LESSON_ORDER } from './guide';
import { ELEMENTS, balanceOf } from './alchemy';
import { stats, type Stats } from './stats';
import { checkBadges, allBadges, type Badge } from './achievements';
import { badgeItem } from './badges/medal';
import { celebrate, wireBadges } from './badges/show';
import { choose, notice, toast } from './modal';
import { SkyWheel, WHEEL_BODIES } from './backdrop';
import { PathSky } from './pathSky';
import { Story, type Slide } from './story';
import { StarField } from './starfield';
import { ACCENT, applyDayAccent, dayAccent, onAccentChange } from './day-accent';
import { drawDayCard } from './share-day';
import { sharePoster } from './poster';
import { recapDue, recapWeek, putAway, weekStats, weekLine } from './week';
import { call } from './rpc';
import { natalPoints } from './natal';
import { ASPECT_TYPES } from './ephemeris';
import type { SkyEvent, TimelineHit } from './compute';
import { initInstall, installHtml, installAct } from './install';
import type { Door, BookId } from './pages';
import { grandHtml, wireGrand } from './grand';
import { TodayCard } from './today-card';
import { splashLeaves } from './splash';
import { TINT } from './planetTint';
import { tileNotes, tileMine } from './tileNews';
import { eclipseIcon } from './eclipses';
import { dragToDay, readMove, type MoveRef } from './cal/move';
import { chrismLine, glanceParts, glanceData, todayBarHtml, glanceMode, setGlanceMode, staysOpen, noteHeld, monthData, monthOf, shiftMonth, glanceAction, setGlanceFilter, quickAddHtml, quickChipsHtml, quickPreviewHtml, quickSave, readQuick, type GlanceFilter } from './cal/glance';
import { showKeys } from './shortcuts';
import { daysBetween, getEvent, isLunar, keyOf, moveOccurrence, movesWhole, noon, occurrences, removeEvent, putEvent, shiftDay, skipDay, type Occurrence } from './cal/model';

export interface HomeHooks {
  open(door: Door): void;
  sky(): void;
  book(book: BookId, path?: string): void;
  openChart(): void;
  welcome(): void;
  /** Open a planet's own page. */
  /** Opens a body's page, at one of its sections ('exact', 'cycle') when given. */
  planet(id: BodyId, section?: string): void;
  /** Opens the full Calendar page: at an address ("day/2026-12-21") when given, with the event editor open on top
   *  when `editor` is given (a null id for a new event). */
  /** Opens the page of a day. */
  day(key: string): void;
  calendar(arg?: string, editor?: { id: string | null; date: string }): void;
  /** The person's events changed here (quick add): the rest of the app draws them again. */
  eventsChanged(): void;
}

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const SUN_KEY = 'orrery.sunsign';
/** The day's element colour and two neighbours: the wash on the leading tile, the wheel's halo, the door discs. */
const AURORA: Record<string, [string, string, string]> = {
  Fire: ['255,110,80', '255,70,150', '255,180,80'], Earth: ['130,210,120', '40,190,170', '210,215,110'],
  Air: ['255,200,90', '255,110,150', '140,130,255'], Water: ['90,170,255', '130,105,255', '70,225,215'],
};
const LESSON_NAMES: Record<string, string> = { elements: 'The four elements', signs: 'The signs', cards: 'The cards', metals: 'The metals', work: 'The Great Work', spreads: 'Spreads', decans: 'The decans', hours: 'Planetary hours', chart: 'Your chart', together: 'All together' };

function bigThree(c: Chart): string {
  const at = (id: string) => signOf(c.placements.find((p) => p.id === id)!.lon);
  return `☉ ${at('sun').name} · ☽ ${at('moon').name}${c.asc !== null ? ` · AC ${signOf(c.asc).name}` : ''}`;
}
/** A progress ring: `frac` of the circle drawn, with text in the middle. */
/** Whole sentences up to about `max` characters (always at least the first), so a card never stops mid-sentence. */
export function whole(text: string, max = 150): string {
  const parts = text.match(/[^.!?]+[.!?]+(\s|$)/g)?.map((x) => x.trim()) ?? [text];
  let out = parts[0];
  for (const p of parts.slice(1)) { if ((out + ' ' + p).length > max) break; out += ' ' + p; }
  return out;
}
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

export function ring(frac: number, inner: string, size = 64): string {
  const r = 26, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
  return `<span class="hp-ring" style="--c:${c.toFixed(1)};--o:${(c * (1 - f)).toFixed(1)};width:${size}px;height:${size}px"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="tr"/><circle cx="32" cy="32" r="${r}" class="fg"/></svg><span>${inner}</span></span>`;
}
const ASPECT_NAME: Record<number, string> = { 0: 'meets', 60: 'sextiles', 90: 'squares', 120: 'trines', 180: 'opposes' };
const BODIES_GLYPH = (id: string) => (BODIES as Record<string, { glyph: string }>)[id]?.glyph ?? '';
function greeting(h: number) { return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

/** A small Moon drawn at its phase: the lit part as an SVG path. */
export function moonSvg(angle: number, size = 44): string {
  const r = 20, waxing = angle < 180, f = Math.cos((angle * Math.PI) / 180); // 1 new, -1 full
  const rx = Math.abs(f) * r, outer = waxing ? 1 : 0, inner = f > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
  const d = `M22 2 A${r} ${r} 0 0 ${outer} 22 42 A${rx.toFixed(2)} ${r} 0 0 ${inner} 22 2Z`;
  // near New Moon the lit sliver is too thin to see: a faint rim keeps the disc readable as the Moon
  const rim = f > 0.97 ? `<circle cx="22" cy="22" r="${r - 0.4}" class="rim"/>` : '';
  return `<svg class="h-moon" viewBox="0 0 44 44" width="${size}" height="${size}" aria-hidden="true"><circle cx="22" cy="22" r="${r}" class="dark"/>${rim}<path d="${d}" class="lit"/></svg>`;
}

const RETRO_BODIES: BodyId[] = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
const deg = (lon: number) => `${Math.floor(((lon % 30) + 30) % 30)}°`;
const CHIP_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const MINOR_CHIPS: BodyId[] = ['chiron', 'node', 'snode'];
/** The time as the hero shows it: hours and minutes large, the seconds ticking beside them. */
function clockHtml(d: Date): string {
  const p = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }).formatToParts(d), v = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${v('hour')}:${v('minute')}<span class="s">${v('second')}</span>${v('dayPeriod') ? `<small>${v('dayPeriod')}</small>` : ''}`;
}
/** The Moon's real face, with tonight's shadow on it and a veil that slides away as it rises. */
function moonFace(angle: number, id = 'hh', veil = true): string {
  const wax = angle <= 180, a = wax ? angle : 360 - angle, rx = Math.abs(Math.cos((a * Math.PI) / 180)) * 100;
  return `<svg class="hh-moonsvg" viewBox="-106 -106 212 212" role="img" aria-label="The Moon tonight"><defs><clipPath id="${id}-clip"><circle r="100"/></clipPath><filter id="${id}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6"/></filter>
    <radialGradient id="${id}-shade" cx="35%" cy="32%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient></defs>
    <g clip-path="url(#${id}-clip)"><image href="${innerWidth < 760 ? 'textures/moon-640.jpg' : 'textures/moon.jpg'}" x="-200" y="-100" width="400" height="200" preserveAspectRatio="none"/><circle r="100" fill="url(#${id}-shade)"/>
    <path d="M0 -106 A106 106 0 0 0 0 106 A${rx.toFixed(1)} 106 0 0 ${a < 90 ? 0 : 1} 0 -106 Z" fill="rgba(3,4,12,.93)" filter="url(#${id}-soft)"${wax ? '' : ' transform="scale(-1 1)"'}/>
    ${veil ? `<rect class="hh-veil${wax ? '' : ' wane'}" x="-110" y="-110" width="220" height="220" fill="rgb(3,4,12)" filter="url(#${id}-soft)"/>` : ''}</g><circle class="hh-rim" r="100"/></svg>`;
}
/** "today", "tomorrow", "in 6 days": how far off a day is, counted in calendar days. */
const daysOff = (now: Date, to: Date) => { const n = daysBetween(keyOf(now), keyOf(to)); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`; };
/** Where the Moon is between one New Moon and the next, and which of the two lights comes first. */
function lunationHtml(moon: MoonInfo, now: Date): string {
  const full = !!moon.nextFull && (!moon.nextNew || moon.nextFull < moon.nextNew), next = full ? moon.nextFull : moon.nextNew;
  return `<span class="rc-lun" style="--at:${((moon.angle / 360) * 100).toFixed(1)}%" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><u></u></span>${next ? `<p class="rc-next">${full ? 'Full' : 'New'} Moon ${daysOff(now, next)}</p>` : ''}`;
}
/** How a chart is made up of the four elements, the Sun, Moon and Ascendant counting most. */
function elementsHtml(c: Chart): string {
  const b = balanceOf([...c.placements, ...(c.asc !== null ? [{ id: 'asc', lon: c.asc }] : [])]);
  return `<span class="rc-els"><span class="rc-elbar" aria-hidden="true">${ELEMENTS.filter((e) => b.score[e]).map((e) => `<u style="flex-grow:${b.score[e]};--sc:${ACCENT[e]}"></u>`).join('')}</span>${ELEMENTS.map((e) => `<small style="--sc:${ACCENT[e]}">${e} <b>${Math.round((b.score[e] / b.total) * 100)}%</b></small>`).join('')}</span>`;
}
/** The Sun's way through its sign, across the top of the calendar. */
function seasonHtml(now: Date): string {
  const lon = geo('sun', now).lon, s = signOf(lon), next = nextIngress('sun', now, 40);
  return `<div class="rc-season" style="--sc:${ACCENT[s.element]}"><i aria-hidden="true">${s.glyph}\ufe0e</i><p><b>Sun in ${s.name}</b>${next ? `<small>${SIGNS[next.sign].name} ${daysOff(now, next.date)}</small>` : ''}</p><span class="rc-bar" aria-hidden="true"><u style="width:${(((lon % 30) / 30) * 100).toFixed(1)}%"></u></span></div>`;
}
const shortDate = (d: Date) => d.toLocaleDateString([], { month: 'short', day: 'numeric' });

/** Tablets and wider get Home as a dashboard: everything laid out at once, with a bar of sections to jump between.
 *  From 1180px it is the full desktop grid (`.wide`); between 760px and that, the tablet one (`.tab`). */
const WIDE = matchMedia('(min-width: 1180px)');
const DASH = matchMedia('(min-width: 760px)');
const NAV = [['h-sky', 'Sky'], ['h-worlds', 'Worlds'], ['h-cal', 'Calendar'], ['h-today', 'Today'], ['h-practice', 'Practice'], ['h-library', 'Library'], ['h-explore', 'Explore']] as const;
const NAV_HTML = `<div class="d-bar"><nav class="d-nav" aria-label="Sections of Home"><span class="d-nav-ink" aria-hidden="true"></span>${NAV.map(([id, name], i) => `<a href="#${id}" data-nav="${id}"${i ? '' : ' aria-current="true"'}>${name}</a>`).join('')}<button type="button" class="d-keys" data-h="keys" title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">?</button></nav></div>`;

export class Home {
  private el: HTMLElement | null = null;
  private drawnAt = 0;
  private clock = 0;
  private secs = 0;
  private heroAt = 0;
  private heroHd = 0;
  private allBadges = false;
  private wheel = new SkyWheel();
  private story = new Story((a) => this.run(a));
  private weekOpen = false;
  private moreOpen = false;
  /** the calendar glance: the day opened in place, and the quick-add line with the day chosen for it */
  private calSel: string | null = null;
  /** the month the glance shows in month mode ("2026-12"); null for this month */
  private calMonth: string | null = null;
  /** an event on its way to another day: waiting for the day to be chosen, or (with `drag`) in hand */
  private calMove: { m: MoveRef; occ: Occurrence; drag: boolean } | null = null;
  private today = new TodayCard(() => this.el, { chart: () => this.myChart(), lunar: () => glanceData(() => this.calFill())?.idx, chrism: (now) => chrismLine(now, glanceData(() => this.calFill())?.idx ?? null), day: (k) => this.hooks.day(k), cast: () => this.hooks.welcome() });
  private qaText = '';
  private qaDay: string | null = null;
  private weekSky: { key: string; past: SkyEvent[] | null; ahead: SkyEvent[] | null; mine: TimelineHit[] | null } = { key: '', past: null, ahead: null, mine: null };
  private fresh = new Set<string>();
  private sky: StarField | null = null;

  constructor(private hooks: HomeHooks) {
    addEventListener('pageshow', (e) => { if (e.persisted) { this.course = courseNow(); this.refreshPath(); if (this.el && !this.el.closest('section')?.hidden) this.draw(true); /* reading may have earned a badge */ } });
    addEventListener('storage', (e) => { if (e.key === 'orrery.progress') this.refreshPath(); if (e.key === 'orrery.library') this.refreshLib(); });
    wireBadges();
    initInstall(() => { if (this.el && !this.el.closest('section')?.hidden) this.draw(true); });
  }

  /** The ten planets where they stand now, each in its own colour with a small globe: retrograde ones marked, the next
   *  thing to happen to each (a station, a change of sign, an exact aspect) beneath, and, with a chart saved, the house of
   *  yours it is passing through, lit when it touches one of your planets. Chiron and the Nodes smaller beneath, and the
   *  Moon if it is void of course. Each opens its own page. */
  private chipsHtml(now: Date): string {
    const voc = voidOfCourse(now), chart = this.myChart(), notes = tileNotes([...CHIP_BODIES, ...MINOR_CHIPS], now, CHIP_BODIES);
    // a note is a button of its own beneath its tile, opening the page at the section that lists what it is about: an
    // exact aspect at "Exact ahead", a change of sign or a station at "Ahead & behind", an eclipse at "Eclipses"
    const noteBtn = (b: BodyId) => { const note = notes.get(b); if (!note) return '';
      const at = note.kind === 'aspect' ? 'exact' : note.kind === 'eclipse' ? 'eclipse' : 'cycle',
        where = at === 'exact' ? 'its exact aspects ahead' : at === 'eclipse' ? 'the eclipses ahead' : 'what is ahead and behind', said = `${BODIES[b].name} ${note.long}`;
      return `<button class="hh-note k-${note.kind}" data-h="planet-${b}/${at}" title="${esc(said)}: see ${where}" aria-label="${esc(said)}. See ${where}"><span>${note.kind === 'eclipse' ? esc(note.short).replace(/^\S+ (Solar|Lunar) /, (_, w) => `${eclipseIcon(w === 'Solar')} <b class="hh-ew">${w} </b>`) : esc(note.short)}</span></button>`; };
    const chips = CHIP_BODIES.map((b, i) => {
      const lon = geo(b, now).lon, sg = signOf(lon), rx = b !== 'sun' && b !== 'moon' && speed(b, now) < 0, name = BODIES[b].name;
      const note = notes.get(b), mine = chart ? tileMine(lon, chart) : null, t = mine?.touch;
      const words = [`${name} at ${deg(lon)} ${sg.name}`, rx ? 'retrograde' : '', note?.long ?? '',
        mine?.house ? `in your ${ordinal(mine.house)} house` : '', t ? `${t.name} your ${BODIES[t.point].name}` : ''].filter(Boolean).join(', ');
      return `<div class="hh-tile${note ? ' noted' : ''}" style="--i:${i};--pl:${TINT[b]};--gx:${i}"><button class="hh-chip${rx ? ' rx' : ''}${t ? ' touch' : ''}" data-h="planet-${b}" title="${esc(words)}: open its page" aria-label="${esc(words)}. Open its page">`
        + `<span class="hh-globe" aria-hidden="true"><b>${BODIES_GLYPH(b)}</b></span><span class="hh-name">${esc(name)}</span><em>${deg(lon)} ${sg.glyph}</em>`
        + `${rx ? '<i>℞</i>' : ''}`
        + `${mine?.house ? `<u class="hh-house" aria-hidden="true">${mine.house}</u>` : t ? '<u class="hh-house" aria-hidden="true">✦</u>' : ''}</button>`
        + `${noteBtn(b)}</div>`;
    }).join('');
    // Chiron and the Nodes, smaller, beneath the ten, each with its note beneath when something is near
    const minor = MINOR_CHIPS.map((b) => { const lon = geo(b, now).lon, sg = signOf(lon), rx = b === 'chiron' && speed(b, now) < 0, note = notes.get(b);
      const words = [`${BODIES[b].name} at ${deg(lon)} ${sg.name}`, rx ? 'retrograde' : '', note?.long ?? ''].filter(Boolean).join(', ');
      return `<div class="hh-mtile${note ? ' noted' : ''}" style="--pl:${TINT[b]}"><button class="hh-mini${rx ? ' rx' : ''}" data-h="planet-${b}" title="${esc(words)}: open its page" aria-label="${esc(words)}. Open its page"><b>${BODIES_GLYPH(b)}</b><span>${esc(BODIES[b].name)}</span><em>${deg(lon)} ${sg.glyph}</em>${rx ? '<i>℞</i>' : ''}</button>${noteBtn(b)}</div>`; }).join('');
    return `<div class="hh-chips${chart ? ' mine' : ''}" aria-label="The planets now">${chips}<div class="hh-minis">${minor}</div>${chart && CHIP_BODIES.length ? `<p class="hh-key">${chart.cusps ? '<u>5</u> the house of your chart each is passing through · ' : ''}<u class="lit">${chart.cusps ? '5' : '✦'}</u> touching one of your planets</p>` : ''}${voc?.voidNow ? `<span class="hh-void">Moon void of course until ${esc(voc.ends.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }))}</span>` : ''}</div>`;
  }

  private myChart(): Chart | null {
    const p = loadProfile(), store = loadStore();
    const b = store.charts.find((c) => c.id === p.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
    try { return b ? buildChart(b, store.system) : null; } catch { return null; }
  }

  private sunSign(chart: Chart | null): Sign | null {
    if (chart) return signOf(chart.placements.find((p) => p.id === 'sun')!.lon);
    const n = Number(localStorage.getItem(SUN_KEY));
    return localStorage.getItem(SUN_KEY) !== null && SIGNS[n] ? SIGNS[n] : null;
  }

  /** Draws the page into its section. Called each time Home is shown. */
  render(section: HTMLElement) {
    const el = section.querySelector<HTMLElement>('.page-in') ?? section;
    const first = !this.el;
    this.el = el;
    el.classList.remove('guide');
    el.classList.add('home');
    if (first) {
      this.today.wire(section);
      section.addEventListener('click', (e) => this.click(e));
      section.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.matches('[data-qa-in]')) { this.qaText = t.value; this.qaFill(false); } });
      let sx: { x: number; y: number } | null = null;
      section.addEventListener('touchstart', (e) => { const t = e.touches[0]; sx = t && e.touches.length === 1 && (e.target as HTMLElement).closest('.gl-month') ? { x: t.clientX, y: t.clientY } : null; }, { passive: true });
      section.addEventListener('touchend', (e) => {
        const t = e.changedTouches[0]; if (!sx || !t) { sx = null; return; }
        const dx = t.clientX - sx.x, dy = t.clientY - sx.y; sx = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) this.calAct('mon', dx < 0 ? 'next' : 'prev');
      }, { passive: true });
      this.holdToAdd(section);
      dragToDay(section, {
        start: (m) => { this.calMove = this.moving(m, true); return this.calMove?.occ.ev.text ?? null; },
        turn: (dir) => this.calAct('mon', dir),
        drop: (_, to) => void this.moveTo(to),
        cancel: () => { this.calMove = null; this.calLeave(); this.calFill(); },
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.calMove && !this.calMove.drag && !section.hidden) { e.preventDefault(); e.stopPropagation(); this.calAct('move-off', ''); } }, true);
      section.addEventListener('submit', (e) => { if (!(e.target as HTMLElement).matches('[data-qa]')) return; e.preventDefault(); this.qaSave(); });
      section.insertAdjacentHTML('afterbegin', '<canvas class="stars" aria-hidden="true"></canvas>');
      this.sky = new StarField(section.querySelector<HTMLCanvasElement>('.stars')!, () => !section.hidden);
    }
    this.sky?.start();
    this.draw();
    wireGrand(section, () => !section.hidden); wireGrand.wake();
    if (first) this.touch(section);
    window.clearInterval(this.clock);
    this.clock = window.setInterval(() => this.tick(section), 30000);
    window.clearInterval(this.secs);
    this.secs = window.setInterval(() => {
      if (section.hidden) { window.clearInterval(this.secs); return; }
      const c = this.el?.querySelector<HTMLElement>('[data-clock]'); if (!c || document.hidden) return;
      // only the seconds change from tick to tick: their text is set in place, and the rest is redrawn when the minute turns
      const html = clockHtml(new Date()), sec = /<span class="s">(\d+)<\/span>/.exec(html)?.[1], s = c.querySelector('.s');
      if (sec && s?.firstChild && c.innerHTML.replace(/(<span class="s">)\d+/, `$1${sec}`) === html) s.firstChild.nodeValue = sec; else c.innerHTML = html;
      c.classList.remove('tick'); void c.offsetWidth; c.classList.add('tick');
    }, 1000);
  }

  private tick(section: HTMLElement) {
    if (section.hidden) { window.clearInterval(this.clock); return; }
    // the readout itself changes slowly: redraw it every ten minutes, and when the day turns
    if (Date.now() - this.drawnAt > 10 * 60000) { this.draw(true); return; }
    // today's bar moves on with the clock
    const tl = this.el?.querySelector<HTMLElement>('[data-gl-tl]');
    if (tl) tl.innerHTML = todayBarHtml(new Date(), glanceData(() => this.calFill()));
    this.today.fill(); // the Chrism line comes and goes by the clock
  }

  private draw(quiet = false) {
    const el = this.el; if (!el) return;
    const now = new Date(); this.drawnAt = now.getTime();
    const got = checkBadges(now);
    if (got.length) { this.fresh = new Set(got.map((b) => b.id)); this.celebrate(got); }
    const chart = this.myChart(), sun = this.sunSign(chart), name = loadProfile().name;
    const moon = moonInfo(now), moonSign = signOf(geo('moon', now).lon);
    const day = applyDayAccent(now), element = day.element, acc = day.rgb;
    el.dataset.el = element.toLowerCase();
    el.style.setProperty('--acc', `rgb(${acc})`); el.style.setProperty('--acc-rgb', acc);
    const host = el.closest<HTMLElement>('section') ?? el;
    (AURORA[element] ?? AURORA.Air).forEach((c, i) => host.style.setProperty(`--a${i + 1}`, c));
    this.wheel.accent = acc;
    this.wheel.setNatal(chart ? chart.placements.filter((q) => (WHEEL_BODIES as string[]).includes(q.id)).map((q) => ({ id: q.id as BodyId, lon: q.lon })) : [], chart?.asc ?? null, chart?.cusps ?? null);
    const date = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });

    const progress = loadProgress(), lesson = LESSON_ORDER.find((id) => !progress.lessons[id]?.done);
    const grand = grandHtml({ tarot: 'Major Arcana · four suits', alchemy: lesson ? `Next lesson · ${LESSON_NAMES[lesson] ?? lesson}` : 'All ten lessons passed', astrology: `Sun in ${signOf(geo('sun', now).lon).name} · Moon in ${moonSign.name}`, kabbalah: `Path of the day · ${moonSign.letter}` });
    const at = (id: string) => signOf(chart!.placements.find((q) => q.id === id)!.lon);
    const skyNow = TEN.map((id) => ({ id, lon: geo(id, now).lon }));
    const mine = chart
      ? `<button class="bt t-chart" data-h="chart">${wheelArt(chart.placements, chart.asc ?? 0, chart.cusps)}<p class="k">My chart</p><ul class="tc-three">${(['sun', 'moon'] as const).map((id) => `<li>${globe(id, '')}<span><small>${BODIES[id].name} ${deg(chart.placements.find((q) => q.id === id)!.lon)}</small><b>${at(id).name}</b></span></li>`).join('')}${chart.asc !== null ? `<li>${globe('asc', 'AC')}<span><small>Rising ${deg(chart.asc)}</small><b>${signOf(chart.asc).name}</b></span></li>` : ''}</ul>${elementsHtml(chart)}<span class="pill">Open my chart ›</span></button>`
      : `<button class="bt t-chart" data-h="chart">${wheelArt([])}<p class="k">My chart</p><p class="big">Cast your chart</p><p class="clamp">Add your birth date, time and place to see your Sun, Moon and rising sign here.</p><span class="pill">Start ›</span></button>`;
    // the hero rises once each time Home is opened; on the first visit it waits for the opening sweep to clear.
    // A quiet redraw soon after carries on from where the rising had got to, and a later one shows it still.
    if (!quiet || !this.heroAt) { const sp = document.getElementById('splash'); this.heroAt = performance.now(); this.heroHd = sp && !sp.classList.contains('gone') ? Math.max(0, (splashLeaves - performance.now()) / 1000 - .1) : 0; }
    const since = (performance.now() - this.heroAt) / 1000;
    el.style.setProperty('--hd', `${(this.heroHd - since).toFixed(3)}s`);
    const hero = `<header id="h-sky" class="hh${since > 7 ? ' still' : ''}" aria-label="Today’s sky">
      <i class="hh-shoot" aria-hidden="true"></i><i class="hh-shoot two" aria-hidden="true"></i>
      <div class="hh-lead">
        <p class="hh-date">${esc(now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</p>
        <h2 class="hh-greet">${greeting(now.getHours())}${name ? `,<br><span>${esc(name)}.</span>` : '.'}</h2>
        <p class="hh-clock" data-clock aria-label="The time now">${clockHtml(now)}</p>
        <p class="hh-sub"><span class="m-elt">${element} day</span> <i>·</i> ${esc(moon.name)} in ${moonSign.name}</p>
        <div class="m-acts"><button class="m-story" data-h="story-0"><span class="m-dots" aria-hidden="true"><i></i><i></i><i></i><i></i></span>Today’s story</button>
        <button class="m-share" data-h="share" aria-label="Share today as an image" title="Share today"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg></button></div>
      </div>
      <figure class="hh-moon">
        <div class="hh-orb">${moonFace(moon.angle)}</div>
        <figcaption><b>${esc(moon.name)}</b><span>${Math.round(moon.illum * 100)}% lit · Moon at ${deg(geo('moon', now).lon)} ${moonSign.glyph} ${moonSign.name}</span>
          <small>${moon.nextFull ? `Full ${esc(shortDate(moon.nextFull))}` : ''}${moon.nextFull && moon.nextNew ? ' · ' : ''}${moon.nextNew ? `New ${esc(shortDate(moon.nextNew))}` : ''}</small></figcaption>
      </figure>
      <div class="hh-today">${this.today.html(now)}</div>
      <div class="hh-path">${this.pathHtml()}</div>
      <figure class="hh-wheel">
        <p class="m-live"><span class="m-pulse" aria-hidden="true"></span>Live sky${chart ? '<span class="m-legend"><i class="sky"></i>Sky now <i class="me"></i>Your chart</span>' : ''}</p>
        <div class="hh-wbox"><div class="m-wheel-box"></div></div><figcaption class="m-cap" aria-live="polite">${this.capHtml(chart)}</figcaption>
        <button class="m-open" data-h="sky2d">Open the full chart wheel <span aria-hidden="true">›</span></button>
      </figure>
      ${this.chipsHtml(now)}
      <div class="hh-mine">${mine}</div>
    </header>`;

    const T = (cls: string, h: string, inner: string) => `<button data-h="${h}" class="bt ${cls}">${inner}</button>`;
    // the week in review: one line until it is opened
    const due = recapDue(now);
    const week = this.weekOpen ? `<div class="bt t-week">${this.weekHtml(now, chart)}</div>`
      : due ? `<button class="bt t-weekb" data-h="week"><span class="k">Your week</span><span class="w">${esc(weekLine(weekStats(now)))}</span><span class="pill">Open ›</span></button>` : '';

    // today: one reading leads, three smaller ones follow
    const tiles: string[] = [];
    if (chart) {
      const tr = dayTransits(chart, now), top = tr[0], md = moonDay(chart, now);
      const art = top ? `<p class="rc-meet" aria-hidden="true">${globe(top.a.a, BODIES_GLYPH(top.a.a))}<span class="s">${top.a.type.glyph}</span>${globe(top.a.b, BODIES_GLYPH(top.a.b) || (top.a.b === 'asc' ? 'AC' : 'MC'))}</p>` : '';
      tiles.push(T('t-day lead', 'story-0', `${wheelArt(skyNow)}<p class="k">Your day</p>${art}${top
        ? `<p class="big">${esc(top.headline)}</p><p class="clamp">${esc(whole(top.text, 220))}</p><p class="tg">${pointName(top.a.a)} ${top.a.type.glyph} your ${pointName(top.a.b)} · ${top.a.orb.toFixed(1)}°${tr.length > 1 ? ` · ${tr.length - 1} more transits` : ''}</p>`
        : '<p class="big">A quiet sky for you</p><p class="clamp">No major transits are close to your chart today: a day that is yours to shape.</p>'}<span class="pill">Read today’s story ›</span>`));
      tiles.push(T('t-moon', 'story-1', `${lightArt()}<p class="k">The Moon</p><div class="rc-moon" aria-hidden="true">${moonFace(moon.angle, 'tm', false)}</div><p class="num m">${ordinal(md.house)} <small>${md.solar ? 'solar ' : ''}house</small></p><p class="sm">${esc(cap(HOUSE_TOPIC[md.house].split(',')[0]))} · in ${moonSign.name}</p>${lunationHtml(moon, now)}`));
    } else {
      tiles.push(T('t-day lead t-cast', 'cast', `${wheelArt(skyNow)}<p class="k">Make it yours</p><p class="big">Cast your chart</p><p class="clamp">Add your birth date, time and place, and Home becomes a daily reading of your own chart.</p><span class="pill">Start ›</span>`));
      tiles.push(T('t-moon', 'story-0', `${lightArt()}<p class="k">The Moon</p><div class="rc-moon" aria-hidden="true">${moonFace(moon.angle, 'tm', false)}</div><p class="num m">${Math.round(moon.illum * 100)}<small>% lit</small></p><p class="sm">${esc(moon.name)} in ${moonSign.name}</p>${lunationHtml(moon, now)}`));
    }
    if (sun) {
      const f = signForecast(sun, now);
      tiles.push(T(`wide t-sign el-${sun.element.toLowerCase()}`, `story-${chart ? 2 : 1}`, `<p class="k">${esc(sun.name)} today${chart ? '' : ' <span class="chg" data-h="unsign">change</span>'}</p>${lightArt(`<img src="tarot/${sun.card.slug}.webp" alt="" loading="lazy" decoding="async">`)}<p class="rc-sig" aria-hidden="true">${sun.glyph}\ufe0e</p><p class="clamp">${esc(whole(f.lines[0]))}</p><p class="rc-chips"><span>${sun.element}</span><span>${sun.modality}</span><span>Ruled by ${BODIES[sun.ruler].name}</span></p>`));
    } else {
      tiles.push(`<div class="bt wide t-pick">${lightArt()}<p class="k">Your Sun sign</p><p class="sm">Pick it for a forecast from today’s sky.</p><div class="signs">${SIGNS.map((x, i) => `<button data-sign="${i}" style="--sc:${ACCENT[x.element]}" title="${x.name}" aria-label="${x.name}">${x.glyph}</button>`).join('')}</div></div>`);
    }

    const st = stats(now);
    const more: string[] = [];
    if (st.weak) more.push(`<button class="bt full t-weak" data-h="weak" data-path="${esc(st.weak.review)}">${lightArt()}<span class="k">Weakest link</span><span class="w">${esc(st.weak.name)} <small>${st.weak.pct}% right</small></span><span class="pill">Review ›</span></button>`);
    more.push(`<div class="bt full t-badges">${lightArt()}${this.badgesHtml()}</div>`);
    const install = installHtml(); if (install) more.push(`<div class="bt full t-install">${install}</div>`);

    const open = this.moreOpen || !!el.querySelector<HTMLDetailsElement>('details.m-more')?.open || this.weekOpen;
    const typing = document.activeElement instanceof HTMLInputElement && document.activeElement.matches('[data-qa-in]') ? document.activeElement.selectionStart : null;
    // on a tablet or wider everything is laid out at once as a dashboard; on a phone the calendar and the rest fold under "More"
    const dash = DASH.matches, wide = WIDE.matches;
    // the Library's card stays out of the fold on a phone, just above it
    const lib = `<section class="d-sec d-library" id="h-library" aria-label="Library"><p class="m-sect">Library</p><div class="lb-box">${this.libHtml(now)}</div></section>`;
    const rest = `${week}<section class="d-sec d-today" id="h-today" aria-label="Today"><p class="m-sect">Today</p><div class="bento today">${tiles.join('')}</div></section>
      <section class="d-sec d-practice" id="h-practice" aria-label="Practice"><p class="m-sect">Practice</p><div class="d-prac">${this.practiceHtml(now, st)}<div class="bento d-more">${more.join('')}</div></div></section>
      ${dash ? lib : ''}
      <section class="d-sec d-explore" id="h-explore" aria-label="Explore"><p class="m-sect">Explore</p><div class="bento doors">${this.doors(now, chart)}</div></section>`;
    const cal = `<div class="d-sec d-cal" id="h-cal">${this.calHtml(now)}</div>`, refocus = this.today.focus();
    el.innerHTML = `${ringInks()}${dash ? NAV_HTML : ''}${hero}<section class="d-sec d-worlds" id="h-worlds" aria-label="Worlds">${grand}</section>
      <div class="d-grid">${dash ? `${cal}<div class="m-more m-flat">${rest}</div>` : `${lib}<details class="m-more"${open ? ' open' : ''}><summary><span>More</span><small>Your calendar, practice, badges and the rest</small></summary>${cal}${rest}</details>`}</div>`;
    el.classList.toggle('wide', wide); el.classList.toggle('tab', dash && !wide);
    this.moreOpen = open; refocus();
    if (typing !== null) { const i = el.querySelector<HTMLInputElement>('[data-qa-in]'); i?.focus({ preventScroll: true }); i?.setSelectionRange(typing, typing); }
    el.querySelectorAll<HTMLElement>('.bt, .glass').forEach((t, i) => t.style.setProperty('--i', String(i)));
    this.wheel.mount(el.querySelector<HTMLElement>('.m-wheel-box')!);
    this.wirePath();
    el.classList.toggle('quiet', quiet);
    if (!quiet) this.countUp(el);
    this.wireNav();
  }

  /** The course the learning tile shows: the one chosen here or opened last. */
  private course: ShownId = courseNow();
  /** The other two sides, once each has been fetched: missing before that, and null if it could not be. */
  private sides: Partial<Record<ShownId, ((l: LearnState, today: string) => Side) | null>> = {};
  /** The tarot side of the tile: the next lesson on the Path and today's card. */
  private tarotSide(l: LearnState, now: Date): Side & { face: string } {
    const today = dayKey(now), v = levelInfo(l.xp, pathXp(l)), n = nextLesson(l.done), u = n && unitOf(n.id), cod = cardOfDay(now), fresh = !pathXp(l);
    const met = Object.values(l.cards), due = met.filter((c) => isDue(c, today)).length, bright = met.filter((c) => ['colour', 'gold'].includes(stageOf(c))).length;
    return {
      face: u?.sky ?? cod.slug, to: `learn.html#${n ? `l=${n.id}` : 'practice'}`, art: unitArt(u?.id ?? 'u12', u ? u.lessons.filter((x) => l.done[x.id]).length / u.lessons.length : 1, false), fresh, rewards: 'learn.html#rewards',
      over: fresh ? 'Learn the tarot' : u ? `Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}` : 'The Path · finished', title: n?.title ?? 'Keep your cards bright', go: fresh ? 'Begin' : n ? 'Continue' : 'Practise',
      line: fresh ? 'A few minutes a day, card by card, with quests and rewards along the way.' : `Level ${v.level} ${v.rank}`,
      daily: `<a class="hp-cod" href="learn.html#l=cod"><img src="tarot/${cod.slug}.webp" alt="" draggable="false" decoding="async"/><span><small>Card of the day</small><b>${esc(cod.title)}</b></span><em>${l.day.cod ? 'Met today' : '+10 XP'}</em></a>`,
      stats: [['profile.html', String(l.xp), `XP, ${v.need - v.into} to level ${v.level + 1}`], ['learn.html#path', `${LESSONS.filter((x) => l.done[x.id]).length}<i>/${LESSONS.length}</i>`, 'lessons done'], ['learn.html#deck', `${met.length}<i>/78</i>`, `cards met, ${bright} in colour`], ['learn.html#practice', String(due), due ? 'ready to practise' : 'to practise, all bright', due > 0]],
    };
  }
  /** Learning at a glance, for each course: the next lesson, the week's streak and the day's card, sky or lamp. The slim line unfolds to the quests and the numbers. */
  private pathHtml(): string {
    const now = new Date(), today = dayKey(now), p = loadProgress(), l = openDay(learnOf(p), today, this.course), v = levelInfo(l.xp), fire = streak(today, p), c = this.course, wait = c !== 'tarot' && this.sides[c] === undefined;
    // until the astrology or Kabbalah side has been fetched, or if it cannot be, the tile is a plain way into the course
    const s: Side = c === 'tarot' ? this.tarotSide(l, now) : this.sides[c]?.(l, today) ?? (c === 'tree' ? { art: '', to: 'tree.html', over: 'The Tree', title: 'Learn Kabbalah', line: 'Light the Tree of Life, lamp by lamp.', go: 'Open', fresh: true, daily: '', stats: [], rewards: 'tree.html#rewards' } : { art: '', to: 'wheel.html', over: 'The Wheel', title: 'Learn astrology', line: 'Light a wheel of your own, lesson by lesson.', go: 'Open', fresh: true, daily: '', stats: [], rewards: 'wheel.html#rewards' });
    const tab = (id: ShownId, name: string) => `<button type="button" data-h="course-${id}" aria-pressed="${this.course === id}">${name}</button>`;
    const top = `<div class="hp-sw" role="group" aria-label="What to learn">${tab('tarot', 'Tarot')}${tab('sky', 'Astrology')}${tab('tree', 'Kabbalah')}</div>
      <div class="hp-main${wait ? ' wait' : ''}"><a class="hp-card" href="${s.to}" tabindex="-1" aria-hidden="true">${s.art}</a>
      <div class="hp-t"><p class="hp-over">${s.over}</p><h3>${esc(s.title)}</h3>
        <p class="hp-lv">${s.line}</p>
        ${s.fresh ? '' : `<span class="hp-bar" role="img" aria-label="${v.into} of ${v.need} XP to level ${v.level + 1}"><u style="width:${Math.round(v.share * 100)}%"></u></span>`}
        <a class="hp-go" href="${s.to}">${s.go}</a></div></div>`;
    const open = `<section class="h-path${{ tarot: '', sky: ' sky', tree: ' sky kab' }[c]}${s.fresh ? ' new' : ''}"${'face' in s ? ` data-face="${s.face}"` : ''}${s.colour ? ` style="--mc:${s.colour}"` : ''} aria-label="${{ tarot: 'The Path: learn the tarot', sky: 'The Wheel: learn astrology', tree: 'The Tree: learn Kabbalah' }[c]}">${top}`;
    if (!l.xp) return `${open}</section>`;
    const paid = l.day.paid.length, days = Array.from({ length: 7 }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i))), on7 = days.filter((d) => p.days.includes(d)).length;
    const dots = `<span class="hp-dots" role="img" aria-label="Practised on ${on7} of the last 7 days">${days.map((d) => `<i class="${p.days.includes(d) ? 'on' : ''}${d === today ? ' now' : ''}"></i>`).join('')}</span>`;
    const quests = l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="hp-q" style="--k:${on ? 1 : at / q.goal}" aria-hidden="true">${on ? '✓' : ''}</span><span>${q.name}</span><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></li>`; }).join('');
    return `${open}
      ${s.fresh ? '' : s.daily}
      <details class="hp-more"${this.pathOpen ? ' open' : ''}><summary>${dots}<span class="hp-line"><b>${fire.count}</b> day${fire.count === 1 ? '' : 's'}</span><span class="hp-line q"><b>${paid}</b> of 3 quests</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg></summary>
        <a class="hp-quests" href="${s.rewards}"><p>Today’s quests <span>${paid} of 3</span></p><ul>${quests}</ul></a>
        ${s.fresh ? '' : `<div class="hp-stats2">${s.stats.map(([href, big, small, on]) => `<a href="${href}"${on ? ' class="on"' : ''}><b>${big}</b><small>${small}</small></a>`).join('')}</div>`}</details></section>`;
  }
  private pathOpen = false;
  private pathSky: PathSky | null = null;
  /** Puts the weather behind the tarot side, and remembers whether the tile is unfolded so that a redraw does not close it. */
  private wirePath() {
    const at = this.el?.querySelector<HTMLElement>('.h-path'); if (!at) return;
    if (at.dataset.face) (this.pathSky ??= new PathSky()).mount(at, at.dataset.face);
    at.querySelector('details')?.addEventListener('toggle', (e) => { this.pathOpen = (e.target as HTMLDetailsElement).open; });
    void this.fetchSide();
  }
  /** Fetches the astrology or the Kabbalah side the first time it is wanted, and draws it if it is the one being shown. */
  private async fetchSide() {
    const c = this.course; if (c === 'tarot' || this.sides[c]) return;
    try { this.sides[c] = c === 'sky' ? (await import('./wheel/tile')).skySide : (await import('./tree/tile')).treeSide; } catch { if (this.sides[c] === null) return; this.sides[c] = null; /* offline before it was ever loaded */ }
    if (this.course === c) this.refreshPath();
  }
  private setCourse(c: ShownId) {
    keepCourse(c); this.course = c;
    this.refreshPath(); this.el?.querySelector<HTMLElement>(`[data-h="course-${c}"]`)?.focus({ preventScroll: true });
  }
  /** Coming back from a lesson with the browser's back button can bring the old page back whole, so the tile is read again. */
  private refreshPath() {
    const at = this.el?.querySelector<HTMLElement>('.hh-path'); if (!at) return;
    const on = at.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.h : undefined;
    at.innerHTML = this.pathHtml(); this.wirePath(); if (on) at.querySelector<HTMLElement>(`[data-h="${on}"]`)?.focus({ preventScroll: true });
  }

  /** Your calendar at a glance: the countdown to your Chrism window, the coming week (a tapped day opens its page),
   *  a line to add an event in plain words, then what is next. The Moon's moments and the sky arrive a moment later. */
  private calHtml(now: Date): string {
    const today = keyOf(now), data = glanceData(() => this.calFill());
    const p = glanceParts(now, data, this.glanceOpts());
    return `<section class="glass h-cal" aria-label="Your calendar">${arcArt()}<p class="k">Your calendar<span class="hc-acts"><button class="chg" data-gl="month/${today}">Open the calendar ›</button></span></p>
      ${seasonHtml(now)}<div data-gl-top>${p.top}</div>${quickAddHtml(now, data, this.qaText, this.qaDay, this.calSel)}<div data-gl-list>${p.list}</div></section>`;
  }
  /** The glance's options on Home: the countdown, today's bar, the week or month toggle and the filters. */
  private glanceOpts() {
    const month = this.calMonth ?? monthOf(keyOf(new Date()));
    return { countdown: true, filters: true, bar: true, toggle: true, sel: this.calSel, moving: this.calMove && !this.calMove.drag ? this.calMove.occ.ev.text : null, month, monthData: glanceMode() === 'month' ? monthData(month, () => this.calFill()) : null };
  }
  /** Draws the glance again in place (the quick-add line, being typed in, is left alone). */
  private calFill() {
    const el = this.el; if (!el) return;
    const now = new Date(), data = glanceData(() => this.calFill());
    const p = glanceParts(now, data, this.glanceOpts());
    if (this.calMove?.drag) {
      // with an event in hand only the grid turns: the row it came from has to stay for the finger holding it
      const t = document.createElement('template'); t.innerHTML = p.top;
      for (const s of ['.gl-sh', '.gl-month']) { const to = t.content.querySelector(s); if (to) el.querySelector(s)?.replaceWith(to); }
      return;
    }
    const top = el.querySelector<HTMLElement>('[data-gl-top]'), list = el.querySelector<HTMLElement>('[data-gl-list]');
    if (top) top.innerHTML = p.top;
    if (list) list.innerHTML = p.list;
    this.today.fill();
    this.qaFill(true);
  }
  /** The quick-add chips (when asked) and the line's reading. */
  private qaFill(chips: boolean) {
    const el = this.el; if (!el) return;
    const now = new Date(), data = glanceData(() => this.calFill());
    const c = el.querySelector<HTMLElement>('[data-qa-chips]'), pv = el.querySelector<HTMLElement>('[data-qa-prev]');
    if (chips && c) c.innerHTML = `${quickChipsHtml(now, data, this.qaDay, this.calSel)}<button type="button" class="gl-chip more" data-gl="qa-more/">More options…</button>`;
    if (pv) pv.innerHTML = quickPreviewHtml(this.qaText, now, data, this.qaDay);
  }
  private qaFocus() { const i = this.el?.querySelector<HTMLInputElement>('[data-qa-in]'); i?.focus({ preventScroll: true }); i?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
  /** Adds the quick-add line as an event, then opens its day so it can be seen there. Undoing takes it out again and
   *  puts the line back as it was, to be put right, unless another has been started. */
  private qaSave() {
    const now = new Date(), data = glanceData(() => this.calFill());
    const q = readQuick(this.qaText, now, data, this.qaDay);
    if (!q) { toast('Add a few words for what it is'); this.qaFocus(); return; }
    if (q.problem) { toast(q.problem); return; }
    const ev = quickSave(this.qaText, now, data, this.qaDay); if (!ev) return;
    const was = { text: this.qaText, day: this.qaDay, sel: this.calSel, month: this.calMonth };
    const line = (text: string, day: string | null) => { this.qaText = text; this.qaDay = day; const i = this.el?.querySelector<HTMLInputElement>('[data-qa-in]'); if (i) i.value = text; };
    line('', null); this.calSel = ev.date;
    if (glanceMode() === 'month') this.calMonth = monthOf(ev.date) === monthOf(keyOf(now)) ? null : monthOf(ev.date);
    this.hooks.eventsChanged();
    this.calFill();
    if (matchMedia('(pointer: coarse)').matches) this.el?.querySelector<HTMLInputElement>('[data-qa-in]')?.blur(); // the keyboard would lie over the Undo
    toast(`Added “${ev.text}”`, 7000, { label: 'Undo', run: () => {
      removeEvent(ev.id);
      if (!this.qaText.trim()) line(was.text, was.day);
      this.calSel = was.sel; this.calMonth = was.month; this.calLeave();
      this.hooks.eventsChanged();
      this.calFill();
      if (matchMedia('(pointer: fine)').matches) this.qaFocus(); // on a phone the keyboard would jump up
    } });
  }
  /** What a button in the glance asks for. */
  /** Hold a day of the glance (a tile of the week or a day of the month), or right-click it, to add to that day.
   *  The hold is felt at about half a second and acts when the finger lifts, so the line's keyboard can open. */
  private holdToAdd(section: HTMLElement) {
    const dayOf = (t: EventTarget | null) => { const c = (t as HTMLElement | null)?.closest?.<HTMLElement>('.gl-mc, .gl-d'); const g = c?.dataset.gl; return c && !this.calMove && g?.startsWith('day/') ? { cell: c, key: g.slice(4) } : null; };
    let hold: { cell: HTMLElement; key: string; x: number; y: number; timer: number; ready: boolean } | null = null;
    let held = 0; // when a touch hold last added: the tap the lifting finger makes must not open the day, nor take the focus
    const end = () => { if (!hold) return; clearTimeout(hold.timer); hold.cell.classList.remove('gl-hold', 'gl-held'); hold = null; };
    const add = (key: string, touch: boolean) => { if (touch) held = Date.now(); noteHeld(); this.el?.querySelector('.gl-mhint')?.remove(); this.calAct('add', key); };
    section.addEventListener('pointerdown', (e) => {
      end();
      const d = e.pointerType !== 'mouse' && e.isPrimary ? dayOf(e.target) : null; if (!d) return;
      d.cell.classList.add('gl-hold');
      const h = { ...d, x: e.clientX, y: e.clientY, ready: false, timer: 0 };
      h.timer = window.setTimeout(() => { if (hold !== h) return; h.ready = true; h.cell.classList.add('gl-held'); navigator.vibrate?.(12); }, 480);
      hold = h;
    });
    section.addEventListener('pointermove', (e) => { if (hold && Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) end(); });
    section.addEventListener('pointerup', () => { const h = hold; end(); if (h?.ready) add(h.key, true); });
    section.addEventListener('touchend', (e) => { if (Date.now() - held < 400 && dayOf(e.target)) e.preventDefault(); }, { passive: false });
    section.addEventListener('pointercancel', end);
    section.addEventListener('contextmenu', (e) => {
      const d = dayOf(e.target); if (!d) return;
      e.preventDefault(); // no menu over a day: the hold is ours
      if (hold) { if (!hold.ready) { clearTimeout(hold.timer); hold.ready = true; hold.cell.classList.add('gl-held'); } return; } // a touch hold acts on lifting
      if (Date.now() - held > 800) add(d.key, false); // a right-click, or the menu key
    });
    section.addEventListener('click', (e) => { if (Date.now() - held < 700 && dayOf(e.target)) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /** Closes the opened day when the month or week now shown is not its own. */
  private calLeave() { const today = keyOf(new Date()); if (this.calSel && !this.calMove?.drag && !staysOpen(this.calSel, glanceMode(), this.calMonth ?? monthOf(today), today)) this.calSel = null; }

  /** The time of an event a move is about, found again with the Moon's moments of its month. */
  private moving(m: MoveRef, drag: boolean): { m: MoveRef; occ: Occurrence; drag: boolean } | null {
    const ev = getEvent(m.id), again = () => this.calFill(); if (!ev) return null;
    const idx = (glanceMode() === 'month' ? monthData(monthOf(m.from), again)?.idx : null) ?? glanceData(again)?.idx;
    const occ = occurrences(ev, m.date, m.date, idx).find((o) => o.date === m.date);
    return occ ? { m, occ, drag } : null;
  }
  /** Opens a day in the glance, turning to its month, and leaves the focus on it. */
  private calShow(key: string) {
    this.calSel = key; if (glanceMode() === 'month') this.calMonth = monthOf(key) === monthOf(keyOf(new Date())) ? null : monthOf(key);
    this.calLeave(); this.calFill(); this.el?.querySelector<HTMLElement>('.gl-mc.sel, .gl-d.sel')?.focus({ preventScroll: true });
  }
  /** Deletes an event of the opened day: a repeating one asks whether every time goes. Offers to undo. */
  private async deleteEvent(m: MoveRef) {
    const ev = getEvent(m.id); if (!ev) return;
    const all = ev.repeat ? await choose(`Delete “${ev.text}” on this day only, or every time it repeats?`, 'Every time', 'This day only', true) : true;
    if (all === null) return;
    if (all) removeEvent(ev.id); else skipDay(ev.id, m.date);
    this.hooks.eventsChanged(); this.calShow(m.from);
    const day = noon(m.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    toast(!ev.repeat ? `Deleted “${ev.text}”` : all ? `Deleted every “${ev.text}”` : `Deleted “${ev.text}” on ${day}`, 7000, { label: 'Undo', run: () => { putEvent(ev); this.hooks.eventsChanged(); this.calShow(m.from); } });
  }
  /** Puts the event in hand (or waiting) on a day: a repeating one asks whether every time moves. Offers to undo. */
  private async moveTo(day: string) {
    const mv = this.calMove; this.calMove = null; if (!mv) return;
    const show = (key: string) => this.calShow(key);
    if (day === mv.m.from) { show(day); return; }
    const { ev } = mv.occ; let whole = false;
    if (movesWhole(ev)) {
      const all = await choose(`Move “${ev.text}” on this day only, or every time it repeats?`, 'Every time', 'This day only', true);
      if (all === null) { show(mv.m.from); return; }
      whole = all;
    }
    // the day it was taken from goes to the day chosen: an event over several days keeps its length
    const by = daysBetween(mv.m.from, day), done = moveOccurrence(mv.occ, shiftDay(mv.occ.date, by), whole);
    if (!done) { show(mv.m.from); return; }
    this.hooks.eventsChanged(); show(day);
    const said = (k: string) => noon(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    const when = mv.occ.allDay && mv.occ.last > mv.occ.date ? `${said(shiftDay(mv.occ.date, by))} – ${said(shiftDay(mv.occ.last, by))}` : said(day);
    toast(whole ? `Moved every “${ev.text}”: this one is now ${when}` : `Moved “${ev.text}” to ${when}${isLunar(ev.repeat) ? '; the others still follow the Moon' : ''}`, 7000, { label: 'Undo', run: () => { done.undo(); this.hooks.eventsChanged(); show(mv.m.from); } });
  }

  private calAct(kind: string, arg: string) {
    if (this.calMove && !this.calMove.drag) {
      if (kind === 'day') { void this.moveTo(arg); return; }
      if (['close', 'hours', 'month', 'lunar', 'add', 'edit', 'del', 'qa-more'].includes(kind)) this.calMove = null; // off to something else
    }
    switch (kind) {
      case 'move': {
        const m = readMove(arg), same = m && this.calMove?.m.id === m.id && this.calMove.m.date === m.date;
        this.calMove = m && !same ? this.moving(m, false) : null; this.calFill();
        if (this.calMove) { this.el?.querySelector('.gl-moving')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); this.el?.querySelector<HTMLElement>('.gl-mc.sel, .gl-d.sel')?.focus({ preventScroll: true }); }
        break;
      }
      case 'del': { const m = readMove(arg); if (m) void this.deleteEvent(m); break; }
      case 'move-off': this.calMove = null; this.calLeave(); this.calFill(); break;
      case 'day': this.hooks.day(arg); break;
      case 'close': this.calSel = null; this.calFill(); break;
      case 'hours': this.hooks.calendar(`day/${arg}`); break;
      case 'month': case 'lunar': this.hooks.calendar(`${kind}/${arg}`); break;
      case 'add': this.qaDay = arg; this.qaFill(true); this.qaFocus(); break;
      case 'qa-day': this.qaDay = this.qaDay === arg ? null : arg; this.qaFill(true); this.qaFocus(); break;
      case 'qa-more': { const q = readQuick(this.qaText, new Date(), glanceData(() => this.calFill()), this.qaDay), date = q?.date ?? this.qaDay ?? this.calSel ?? keyOf(new Date()); this.hooks.calendar(`month/${date}`, { id: null, date }); break; }
      case 'edit': { const [id, date] = arg.split('/'); this.hooks.calendar(`month/${date}`, { id, date }); break; }
      case 'filter': setGlanceFilter(arg as GlanceFilter); this.calFill(); break;
      case 'mode': setGlanceMode(arg === 'month' ? 'month' : 'week'); this.calMonth = null; this.calLeave(); this.calFill(); break;
      case 'chrism': this.calMonth = monthOf(arg) === monthOf(keyOf(new Date())) ? null : monthOf(arg); this.calSel = arg; this.calFill(); break;
      case 'mon': this.calMonth = arg === 'now' ? null : shiftMonth(this.calMonth ?? monthOf(keyOf(new Date())), arg === 'prev' ? -1 : 1); if (this.calMonth === monthOf(keyOf(new Date()))) this.calMonth = null; this.calLeave(); this.calFill(); break;
      case 'settings': document.querySelector<HTMLElement>('#dock [data-sheet="settings"]')?.click(); break;
    }
  }

  /** Numbers run up from nothing when the page arrives. */
  private countUp(el: HTMLElement) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = [...el.querySelectorAll<HTMLElement>('[data-n]')].map((n) => ({ n, to: Number(n.dataset.n) })).filter((x) => x.to > 0);
    if (!items.length) return;
    const t0 = performance.now(), ms = 900;
    for (const x of items) x.n.textContent = '0';
    const step = (t: number) => {
      const k = Math.min(1, Math.max(0, (t - t0 - 250) / ms)), e = 1 - Math.pow(1 - k, 3);
      for (const x of items) x.n.textContent = String(Math.round(x.to * e));
      if (k < 1 && el.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /** The note under the wheel: the picked planet, or a hint. */
  private capHtml(chart: Chart | null): string {
    const key = this.wheel.picked, nat = this.wheel.natal(), sky = this.wheel.planets(), cross = this.wheel.contacts();
    if (!key) {
      if (!nat.length) return '<span class="hint">Tap a planet</span>';
      const k = cross[0];
      return k ? `<span class="m-close"><small>Closest today</small>${BODIES[sky[k.t].id].glyph} ${esc(BODIES[sky[k.t].id].name)} ${ASPECT_NAME[k.angle]} your ${BODIES[nat[k.n].id].glyph} ${esc(BODIES[nat[k.n].id].name)}</span><span class="hint">Tap a planet on either ring</span>` : '<span class="hint">Tap a planet on either ring</span>';
    }
    const natal = key.startsWith('n:'), id = (natal ? key.slice(2) : key) as BodyId;
    const lon = natal ? nat.find((q) => q.id === id)?.lon : sky.find((x) => x.id === id)?.lon; if (lon === undefined) return '';
    const sg = signOf(lon), deg = Math.floor(lon % 30), b = BODIES[id], retro = !natal && sky.find((x) => x.id === id)?.retro;
    const house = chart?.cusps ? ` · your ${ordinal(houseOf(lon, chart.cusps))} house` : '';
    const i = natal ? nat.findIndex((q) => q.id === id) : sky.findIndex((x) => x.id === id);
    const touch = cross.filter((k) => (natal ? k.n : k.t) === i).slice(0, 3)
      .map((k) => natal ? `${BODIES[sky[k.t].id].glyph} ${esc(BODIES[sky[k.t].id].name)} ${ASPECT_NAME[k.angle]} it` : `${ASPECT_NAME[k.angle]} your ${BODIES[nat[k.n].id].glyph} ${esc(BODIES[nat[k.n].id].name)}`);
    const line = touch.length ? (natal ? `Today: ${touch.join(', ')}` : `Today it ${touch.join(', ')}`) : esc(b.blurb);
    return `<b>${natal ? 'Your natal ' : ''}${b.glyph} ${esc(b.name)}</b> ${deg}° ${sg.glyph} ${esc(sg.name)}${retro ? ' ℞' : ''}${house}<br><span class="hint">${line}</span>`;
  }

  /** Cards lean towards the finger and catch the light where it rests. */
  private touch(section: HTMLElement) {
    onAccentChange(() => { if (this.el?.isConnected) this.draw(true); });
    this.wheel.onPick = () => { const c = this.el?.querySelector('.m-cap'); if (c) c.innerHTML = this.capHtml(this.myChart()); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let hot: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('.bt');
      if (hot && hot !== t) { hot.classList.remove('hot'); hot.style.removeProperty('--rx'); hot.style.removeProperty('--ry'); }
      hot = t; if (!t) return;
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const k = Math.min(1, 260 / Math.max(r.width, r.height)); // big tiles lean less
      t.classList.add('hot');
      t.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`); t.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
      t.style.setProperty('--ry', `${((x - 0.5) * 9 * k).toFixed(2)}deg`); t.style.setProperty('--rx', `${((0.5 - y) * 9 * k).toFixed(2)}deg`);
    };
    // the hero leans from the pointer, in layers; a soft light follows it over the glass panels
    let raf = 0, last: PointerEvent | null = null;
    section.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; last = e; if (raf) return; raf = requestAnimationFrame(() => {
      raf = 0; const p = last!; const hh = this.el?.querySelector<HTMLElement>('.hh');
      if (hh) { const r = hh.getBoundingClientRect(); if (p.clientY < r.bottom + 40) { hh.style.setProperty('--hx', ((p.clientX - r.left) / r.width - 0.5).toFixed(3)); hh.style.setProperty('--hy', ((p.clientY - r.top) / r.height - 0.5).toFixed(3)); } }
      const g = (p.target as HTMLElement).closest<HTMLElement>('.glass');
      if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--sx', `${(p.clientX - r.left).toFixed(0)}px`); g.style.setProperty('--sy', `${(p.clientY - r.top).toFixed(0)}px`); }
    }); }, { passive: true });
    section.addEventListener('pointerleave', () => { const hh = this.el?.querySelector<HTMLElement>('.hh'); hh?.style.setProperty('--hx', '0'); hh?.style.setProperty('--hy', '0'); });
    const leave = () => { if (hot) { hot.classList.remove('hot'); hot.style.removeProperty('--rx'); hot.style.removeProperty('--ry'); hot = null; } };
    section.addEventListener('pointermove', move, { passive: true });
    section.addEventListener('pointerdown', move, { passive: true });
    section.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') leave(); });
    section.addEventListener('pointercancel', leave);
    section.addEventListener('pointerleave', leave);
    section.addEventListener('scroll', leave, { passive: true });
    // the stars slide a little slower than the page itself
    section.addEventListener('scroll', () => { if (this.sky) { this.sky.shift = -section.scrollTop * 0.05; this.sky.nudge(); } }, { passive: true });
  }

  /** Practice, as one instrument: today's three things, the streak, the two rings and the counts.
   *  Before anything has been practised it is an invitation instead of a row of zeros. */
  private practiceHtml(now: Date, st: Stats): string {
    const done = st.rituals.filter((r) => r.done).length, n = st.rituals.length;
    const wd = (k: string) => new Date(k + 'T12:00:00').toLocaleDateString([], { weekday: 'narrow' });
    const rituals = `<ul class="pr-rit">${st.rituals.map((r) => `<li class="r-${r.id}"><button data-h="r-${r.id}" class="${r.done ? 'done' : ''}"><span class="ck" aria-hidden="true">${r.done ? '✓' : ''}</span><b>${r.label}</b><small>${esc(r.hint)}</small></button></li>`).join('')}</ul>`;
    const fresh = !st.streak && !st.lessons.done && !st.cards.learned && !st.read && !st.journal.entries && !st.readings && !st.week.some((d) => d.on);
    if (fresh) {
      return `<section class="glass pr pr-new">${lightArt()}${flameArt(0)}<div class="pr-hi"><p class="k">Begin here</p><p class="big">Three small things a day</p>
        <p class="clamp">A few flashcards, one line in the journal, a lesson or a quiz. Your streak, rings and counts take shape here as you go.</p></div>${rituals}</section>`;
    }
    const num = (v: number) => `<b${v ? ` data-n="${v}"` : ' class="z"'}>${v}</b>`;
    return `<section class="glass pr">${lightArt()}
      <div class="pr-c pr-today"><p class="k">Today <span class="cnt">${done} of ${n}</span></p><div class="pr-row">${ring(done / n, `<b>${done}/${n}</b>`, 64)}${rituals}</div></div>
      <div class="pr-c pr-streak">${flameArt(st.streak)}<p class="k">Streak ${this.weekOpen || recapDue(now) ? '' : '<span class="chg" data-h="week">week ›</span>'}</p>
        <p class="num">${num(st.streak)}<small>${st.streak ? `day${st.streak === 1 ? '' : 's'} in a row` : 'A new streak starts today'}</small></p>
        <ol class="sdots">${st.week.map((d, i) => `<li class="${d.on ? 'on' : ''}${i === 6 ? ' now' : ''}" title="${d.day}"><i></i><small>${wd(d.day)}</small></li>`).join('')}</ol></div>
      <div class="pr-c pr-rings">
        <button data-h="alchemy">${ring(st.lessons.done / st.lessons.total, `${st.lessons.done}`, 56)}<span><b>Lessons</b><small>${st.lessons.done} of ${st.lessons.total} passed</small></span></button>
        <button data-h="cards">${ring(st.cards.learned / st.cards.total, `${st.cards.learned}`, 56)}<span><b>Flashcards</b><small>${st.cards.due ? `${st.cards.due} due today` : `${st.cards.learned} learned`}</small></span></button>
      </div>
      <div class="pr-counts"><button data-h="read">${num(st.read)}<small>${st.read ? 'entries read' : 'Read your first entry'}</small></button><button data-h="today">${num(st.journal.entries)}<small>${st.journal.entries ? 'journal entries' : 'Write a first line'}</small></button><button data-h="readings">${num(st.readings)}<small>${st.readings ? 'readings saved' : 'Save a reading'}</small></button></div>
    </section>`;
  }

  /** The Library's list of books, once fetched; until then (or offline with nothing kept) the card does without it. */
  private books: Index | null = null;
  private booksAsked = false;
  private loadBooks() {
    if (this.books || this.booksAsked) return;
    this.booksAsked = true;
    fetch('library/index.json').then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Index>; })
      .then((x) => { this.books = x; this.refreshLib(); }).catch(() => { this.booksAsked = false; /* asked again the next time Home is drawn */ });
  }
  private refreshLib() {
    const box = this.el?.querySelector<HTMLElement>('.lb-box'); if (!box) return;
    const had = box.contains(document.activeElement);
    box.innerHTML = this.libHtml(new Date());
    if (had) box.querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }
  /** Reading in the Library: where to go on, the streak, time read, how far through each book, and what was marked. */
  private libHtml(now: Date): string {
    this.loadBooks();
    const r = reading(this.books ?? { books: [] }, dayKey(now)), all = '<a class="chg" href="library.html">Open the Library ›</a>';
    const n = (v: number, one: string) => `${v}\u00a0${one}${v === 1 ? '' : 's'}`;
    const books = this.books?.books ?? [], shelf = shelfHtml(books, r.books);
    if (r.fresh) {
      return `<section class="glass lb lb-new">${lightArt()}<div><p class="k">Your reading</p><p class="big">Begin reading</p>
        <p class="clamp">Hall, Bullinger, Blavatsky and the Bible. Your place, reading time and streak are kept here as you read.</p><a class="lb-go" href="library.html">Open the Library ›</a></div>${shelf}</section>`;
    }
    const nx = r.next, pct = Math.round((nx?.f ?? 0) * 100), most = Math.max(600, ...r.days.map((d) => d.secs));
    const stat = (v: string | number, label: string, sub = '') => `<li><b${v ? '' : ' class="z"'}>${v}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</li>`;
    const week = `<ol class="rc-week" aria-label="Time read in the last 7 days">${r.days.map((d, i) => { const when = new Date(d.day + 'T12:00:00'); return `<li class="${d.secs ? 'on' : ''}${i === 6 ? ' now' : ''}" title="${esc(when.toLocaleDateString([], { weekday: 'long' }))}: ${span(d.secs)}"><i style="--v:${((d.secs / most) * 100).toFixed(1)}%"></i><small>${when.toLocaleDateString([], { weekday: 'narrow' })}</small><span class="vh">${span(d.secs)}</span></li>`; }).join('')}</ol>`;
    return `<section class="glass lb">${lightArt()}<p class="k">Your reading ${all}</p>
      <div class="lb-l">${nx ? `<a class="lb-next" href="${esc(nx.href)}">${coverHtml(books.find((b) => b.id === r.books[0]?.id && b.title === nx.book) ?? books.find((b) => b.title === nx.book))}<span><small>${nx.started ? 'Continue reading' : 'Next chapter'}</small><b>${esc(nx.title)}</b><small>${esc(nx.book)}</small><span class="rc-bar" aria-hidden="true"><u style="width:${pct}%"></u></span><small>${pct}% of this chapter</small></span></a>` : ''}
      <div class="lb-wk"><p><b>${span(r.week)}</b> in the last 7 days</p>${week}</div></div>
      <ul class="lb-stats">
        ${stat(r.streak, `day${r.streak === 1 ? '' : 's'} in a row`, r.today ? 'Read today' : r.streak ? 'Read today to keep it' : 'Starts with a minute’s reading')}
        ${stat(span(r.secs), 'read in all')}
        ${this.books ? stat(r.done, `section${r.done === 1 ? '' : 's'} finished`, `of ${r.total}`) : ''}
        ${stat(r.hl + r.marks, 'marked', `${n(r.hl, 'highlight')} · ${n(r.notes, 'note')} · ${n(r.marks, 'bookmark')}`)}
      </ul>${shelf}
    </section>`;
  }

  /** Draws today as a picture and hands it to the share sheet (or saves it). */
  private async shareDay(btn: HTMLElement | null) {
    if (btn?.classList.contains('busy')) return;
    btn?.classList.add('busy');
    try {
      const now = new Date(), chart = this.myChart(), sun = this.sunSign(chart), moon = moonInfo(now), ms = signOf(geo('moon', now).lon);
      const acc = dayAccent(now), top = chart ? dayTransits(chart, now)[0] : undefined;
      let kicker = 'The sky today', headline = `${moon.name} in ${ms.name}`, detail = '';
      if (top) { kicker = 'My strongest transit'; headline = top.headline; detail = `${pointName(top.a.a)} ${top.a.type.glyph} my ${pointName(top.a.b)}`; }
      else if (sun) { kicker = `${sun.name} today`; headline = signForecast(sun, now).lines[0]; }
      const canvas = await drawDayCard({
        date: now, name: loadProfile().name ?? '', accent: acc.rgb, hue: acc.hue, element: acc.element, kicker, headline, detail,
        moon: `${moon.name} in ${ms.name}`, card: cardOfDay(now).title,
        natal: this.wheel.natal(), asc: chart?.asc ?? null, cusps: chart?.cusps ?? null,
      });
      const how = await sharePoster(canvas, now);
      if (how === 'saved') toast('Saved today’s picture');
    } catch { toast('Could not make the picture'); }
    finally { btn?.classList.remove('busy'); }
  }

  /** The slides of today's story. */
  private slides(now: Date): Slide[] {
    const chart = this.myChart(), sun = this.sunSign(chart), moon = moonInfo(now), card = cardOfDay(now), out: Slide[] = [];
    if (chart) {
      const top = dayTransits(chart, now)[0], md = moonDay(chart, now);
      out.push(top
        ? { kicker: 'Your strongest transit', title: top.headline, body: top.text, art: `<span class="g">${BODIES_GLYPH(top.a.a)}</span><span class="g s">${top.a.type.glyph}</span><span class="g">${BODIES_GLYPH(top.a.b) || (top.a.b === 'asc' ? 'AC' : 'MC')}</span>`, action: { label: 'All your transits', act: 'transits' } }
        : { kicker: 'Your day', title: 'A quiet sky for you', body: 'No major transits are close to your chart today: a day that is yours to shape.', art: '<span class="g">✶</span>' });
      out.push({ kicker: `The Moon · ${moon.name}`, title: `Through your ${ordinal(md.house)} ${md.solar ? 'solar ' : ''}house`, body: md.text, art: moonSvg(moon.angle, 150), action: { label: 'Open your chart', act: 'chart' } });
    } else {
      const ms = signOf(geo('moon', now).lon);
      out.push({ kicker: 'The Moon', title: `${moon.name} in ${ms.name}`, body: `${Math.round(moon.illum * 100)}% lit. ${moon.angle < 180 ? 'A growing Moon: a time to build and begin.' : 'A waning Moon: a time to finish, sort and release.'}`, art: moonSvg(moon.angle, 150) });
    }
    if (sun) { const f = signForecast(sun, now); out.push({ kicker: 'Your sign', title: `${sun.name} today`, body: f.lines.slice(0, 3).join(' '), art: `<span class="g">${sun.glyph}</span>` }); }
    out.push({ kicker: 'Card of the day', title: card.title, body: card.meaning, art: `<img src="tarot/${card.slug}.webp" alt="">`, action: { label: 'Read the card', act: 'day-card' } });
    const st = stats(now), left = st.rituals.filter((r) => !r.done);
    out.push(left.length
      ? { kicker: 'Your practice', title: `${left.length} thing${left.length === 1 ? '' : 's'} for today`, body: left.map((r) => `${r.label}: ${r.hint}.`).join(' '), art: ring((3 - left.length) / 3, `<b>${3 - left.length}/3</b>`, 150), action: { label: `Start with ${left[0].label.toLowerCase()}`, act: `r-${left[0].id}` } }
      : { kicker: 'Your practice', title: 'All done for today', body: `Flashcards, journal and practice are all done.${st.streak > 1 ? ` That makes ${st.streak} days in a row.` : ''}`, art: ring(1, '<b>✓</b>', 150) });
    if (!chart) out.push({ kicker: 'Make it yours', title: 'Cast your chart', body: 'With your birth date, time and place, the story each morning follows the planets touching your own chart.', art: '<span class="g">◉</span>', action: { label: 'Cast my chart', act: 'cast' } });
    return out;
  }

  private weekHtml(now: Date, chart: Chart | null): string {
    if (!this.weekOpen && !recapDue(now)) return '';
    const w = recapWeek(now), st = weekStats(now);
    this.loadWeekSky(now, chart, w.key);
    const fmt = (d: Date) => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const chips = [
      st.newCards && `${st.newCards} new card${st.newCards === 1 ? '' : 's'}`,
      st.answers && `${st.answers} daily question${st.answers === 1 ? '' : 's'} answered`,
      st.journal && `${st.journal} journal entr${st.journal === 1 ? 'y' : 'ies'}`,
      st.readings && `${st.readings} reading${st.readings === 1 ? '' : 's'}`,
    ].filter(Boolean) as string[];
    const dn = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return `<section class="h-week">
      <p class="k">Your week · ${fmt(w.from)} – ${fmt(w.to)} <span class="chg" data-h="week-away">${recapDue(now) ? 'Done' : 'Close'}</span>${recapDue(now) ? '<span class="chg fold" data-h="week-fold">Fold</span>' : ''}</p>
      <p class="big">${esc(weekLine(st))}</p>
      <ol class="wk-days">${st.days.map((d, i) => `<li class="${d ? 'on' : d === null ? 'later' : ''}"><i></i><small>${dn[i]}</small></li>`).join('')}</ol>
      ${chips.length ? `<p class="wk-chips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</p>` : ''}
      ${st.badges.length ? `<p class="wk-badges">Badges earned: ${st.badges.map((b) => `<b><span aria-hidden="true">${b.glyph}</span> ${esc(b.name)}</b>`).join(' ')}</p>` : ''}
      <div class="wk-cols">
        <div><h4>The sky this week</h4><ul class="wk-ev" data-wk="past">${this.eventsHtml(this.weekSky.past)}</ul></div>
        <div><h4>The week ahead</h4><ul class="wk-ev" data-wk="ahead">${this.eventsHtml(this.weekSky.ahead, this.weekSky.mine)}</ul></div>
      </div>
    </section>`;
  }

  private eventsHtml(ev: SkyEvent[] | null, mine: TimelineHit[] | null = null): string {
    if (!ev) return '<li class="wk-wait">Reading the sky…</li>';
    const day = (t: number) => new Date(t).toLocaleDateString([], { weekday: 'short', day: 'numeric' });
    // sign changes, stations, lunations and eclipses first; exact aspects only fill a quiet week
    const main = ev.filter((e) => e.kind !== 'aspect'), big = (main.length >= 4 ? main : [...main, ...ev.filter((e) => e.kind === 'aspect').slice(0, 4 - main.length)].sort((x, y) => x.t - y.t)).slice(0, 5);
    const items = big.map((e) => ({ t: e.t, html: `<li><span class="wk-d">${day(e.t)}</span><span class="wk-g" aria-hidden="true">${e.glyphs}</span>${esc(e.text)}</li>` }));
    for (const h of (mine ?? []).slice(0, 3)) {
      const type = ASPECT_TYPES.find((a) => a.angle === h.angle);
      items.push({ t: h.t, html: `<li class="mine"><span class="wk-d">${day(h.t)}</span><span class="wk-g" aria-hidden="true">${BODIES_GLYPH(h.a)} ${type?.glyph ?? ''}</span>${esc(pointName(h.a))} ${esc(type?.name.toLowerCase() ?? '')} your ${esc(pointName(h.b))}</li>` });
    }
    const rows = items.sort((x, y) => x.t - y.t).map((x) => x.html);
    return rows.length ? rows.join('') : '<li class="wk-wait">A quiet week in the sky: no sign changes, stations or lunations.</li>';
  }

  private loadWeekSky(now: Date, chart: Chart | null, key: string) {
    if (this.weekSky.key === key) return;
    this.weekSky = { key, past: null, ahead: null, mine: null };
    const w = recapWeek(now), start = w.from.getTime(), soFar = Math.min(7, Math.max(0.1, (now.getTime() - start) / 864e5));
    const fill = () => {
      if (this.weekSky.key !== key || !this.el) return;
      const p = this.el.querySelector('[data-wk="past"]'), a = this.el.querySelector('[data-wk="ahead"]');
      if (p) p.innerHTML = this.eventsHtml(this.weekSky.past);
      if (a) a.innerHTML = this.eventsHtml(this.weekSky.ahead, this.weekSky.mine);
    };
    const t0 = now.getTime();
    void call('eventsFor', start, soFar, false).then((ev) => { if (this.weekSky.key === key) { this.weekSky.past = ev; fill(); } }).catch(() => {});
    void Promise.all([
      call('eventsFor', t0, 7, false),
      chart ? call('timeline', natalPoints(chart), t0, 7, ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) : Promise.resolve([] as TimelineHit[]),
    ]).then(([ev, mine]) => { if (this.weekSky.key === key) { this.weekSky.ahead = ev; this.weekSky.mine = mine.filter((h) => ['sun', 'moon', 'asc', 'mc', 'mercury', 'venus', 'mars'].includes(h.b)); fill(); } }).catch(() => {});
  }

  private celebrate(got: Badge[]) {
    // a badge is struck over Home once it is on show and nothing else has the screen; otherwise a line says so
    const go = (tries: number) => {
      const sp = document.getElementById('splash'), away = document.hidden || !this.el?.isConnected || !!this.el.closest('section')?.hidden;
      if (!away && sp && !sp.classList.contains('gone') && tries) { window.setTimeout(() => go(tries - 1), 500); return; }
      const busy = away || document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement || !!document.querySelector('.onboard:not([hidden]), #modal:not([hidden])');
      if (!busy) { celebrate(got); return; }
      notice(got.length === 1 ? `${got[0].glyph}  Badge earned: ${got[0].name}` : got.length <= 3 ? `✦  Badges earned: ${got.map((b) => b.name).join(', ')}` : `✦  ${got.length} badges earned: see them under Your progress`);
    };
    window.setTimeout(() => go(20), 900);
  }

  private badgesHtml(): string {
    const all = allBadges(), earned = all.filter((x) => x.on).sort((a, b) => b.on!.localeCompare(a.on!)), near = (x: (typeof all)[number]) => (x.at ? x.at[0] / x.at[1] : 0), locked = all.filter((x) => !x.on).sort((a, b) => near(b) - near(a));
    const shown = this.allBadges ? [...earned, ...locked] : [...earned.slice(0, 5), ...locked.slice(0, Math.max(1, 6 - Math.min(5, earned.length)))];
    // the badge nearest to being earned, named with what it asks for
    const n = locked.find((x) => !x.b.secret && x.at && x.at[0] > 0 && x.at[0] < x.at[1]), pct = n ? Math.min(99, Math.max(1, Math.round(near(n) * 100))) : 0;
    const next = n ? `<div class="rc-near"><p><small>Nearest to earning</small><b>${esc(n.b.name)}</b><span>${esc(n.b.how)}</span></p><em>${pct}%</em><span class="rc-bar" aria-hidden="true"><u style="width:${pct}%"></u></span></div>` : '';
    return `<div class="hp-badges">
      <p class="k">Badges · ${earned.length} of ${all.length} <span class="chg" data-h="badges">${this.allBadges ? 'fewer' : 'see all'} ›</span></p>
      <ul class="bdgs${this.allBadges ? '' : ' row'}">${shown.map((x, i) => badgeItem(x.b, { on: !!x.on, hide: !!x.b.secret && !x.on, at: x.at, date: x.on, fresh: this.fresh.has(x.b.id) }, i)).join('')}</ul>${next}
    </div>`;
  }

  private doors(now: Date, chart: Chart | null): string {
    const today = dayKey(now), p = loadProgress();
    const st = streak(today, p), cards = dueToday(today, p), due = cards.length, deck = deckStats(p);
    const next = LESSON_ORDER.findIndex((id) => !p.lessons[id]?.done), passed = LESSON_ORDER.map((id) => !!p.lessons[id]?.done), done = passed.filter(Boolean).length, id = LESSON_ORDER[next];
    const back = RETRO_BODIES.filter((b) => b !== 'chiron' && speed(b, now) < 0), sg = (b: BodyId) => signOf(geo(b, now).lon).name;
    const bar = (v: number, of: number, words: string) => `<span class="rc-foot"><span class="rc-bar" aria-hidden="true"><u style="width:${((v / of) * 100).toFixed(1)}%"></u></span><small>${words}</small></span>`;
    const c = cards[0], doors: { id: string; cls: string; art: string; title: string; hint: string; foot: string }[] = [
      { id: 'sky', cls: 'rc-sky', art: orbitArt(now), title: 'The sky now', hint: `Sun in ${sg('sun')}, Moon in ${sg('moon')}`,
        foot: `<span class="rc-foot"><span class="rc-chips">${back.length ? back.map((b) => `<span style="--sc:${TINT[b]}">${BODIES_GLYPH(b)}\ufe0e ${BODIES[b].name} ℞</span>`).join('') : '<span>Every planet direct</span>'}</span>${chart ? `<small>Yours: ${esc(bigThree(chart))}</small>` : ''}</span>` },
      { id: 'alchemy-lessons', cls: 'rc-les', art: lessonArt(passed, next), title: 'Lessons', hint: id ? `Next: ${LESSON_NAMES[id] ?? id}` : 'All ten lessons passed', foot: bar(done, passed.length, `${done} of ${passed.length} passed`) },
      { id: 'cards', cls: 'rc-fc', art: cardsArt(c ? c.chain[c.step - 1].is : '', c?.ask ?? ''), title: 'Flashcards', hint: `${due ? `${due} due today` : 'All caught up'}${st.count ? `, ${st.count}-day streak` : ''}`, foot: bar(deck.learned, deck.total, `${deck.learned} of ${deck.total} learned`) },
    ];
    return doors.map((d) => `<button class="bt door ${d.cls}" data-h="${d.id}">${d.art}
      <span class="dt"><b>${d.title}</b><small>${esc(d.hint)}</small></span>${d.foot}<span class="dc" aria-hidden="true">›</span></button>`).join('');
  }

  private click(e: Event) {
    const t = e.target as HTMLElement;
    const s = t.closest<HTMLElement>('[data-sign]');
    if (s) { try { localStorage.setItem(SUN_KEY, s.dataset.sign!); } catch { /* storage unavailable */ } this.draw(); return; }
    const nav = t.closest<HTMLAnchorElement>('[data-nav]');
    if (nav) { e.preventDefault(); this.jump(nav.dataset.nav!); return; }
    const g = glanceAction(t);
    if (g) { this.calAct(g.kind, g.arg); return; }
    const h = t.closest<HTMLElement>('[data-h]')?.dataset.h; if (!h) return;
    if (h === 'keys') { showKeys(); return; }
    if (h.startsWith('course-')) { this.setCourse(h.slice(7) as ShownId); return; }
    if (h.startsWith('install')) { void installAct(h).then((again) => { if (again) this.draw(true); }); return; }
    if (h.startsWith('story')) { this.openStory(Number(h.split('-')[1]) || 0); return; }
    if (h.startsWith('planet-')) { const [id, at] = h.slice(7).split('/'); this.hooks.planet(id as BodyId, at); return; }
    this.run(h, t);
  }

  /** Scrolls a section of Home into view, beneath the bar of sections. */
  jump(id: string) {
    const to = this.el?.querySelector<HTMLElement>(`#${id}`), page = this.el?.closest<HTMLElement>('.page'); if (!to || !page) return;
    const fold = to.closest('details'); if (fold && !fold.open) fold.open = true;
    // layout offsets, not the box on screen: a section yet to rise into view is still drawn lower than it sits
    let y = 0; for (let n: HTMLElement | null = to; n && n !== page; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    y -= id === 'h-sky' ? 110 : 84;
    // the section asked for stays lit while the page scrolls to it, even beside a neighbour that shows more
    this.navHold = id; this.navLight?.(id);
    page.scrollTo({ top: Math.max(0, y), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  private spy: IntersectionObserver | null = null;
  private rise: IntersectionObserver | null = null;
  private navHold: string | null = null;
  private navLight: ((id: string) => void) | null = null;
  private risen = new Set<string>();
  private spyPage: HTMLElement | null = null;
  /** Lights the section in view on the bar of sections, with an ink that slides beneath it; and lays Home out again when the
   *  window crosses between phone and dashboard widths. */
  private wireNav() {
    const el = this.el, page = el?.closest<HTMLElement>('.page'); if (!el || !page) return;
    // until the person scrolls by themselves
    if (!this.spyPage) { const free = () => { this.navHold = null; }; ['wheel', 'touchstart'].forEach((k) => page.addEventListener(k, free, { passive: true })); page.addEventListener('keydown', (e) => { if (/^(Arrow|Page|Home|End| )/.test(e.key)) free(); }); }
    if (!this.spyPage) { const again = () => { if (this.el && !this.el.closest('section')?.hidden) this.draw(true); }; WIDE.addEventListener('change', again); DASH.addEventListener('change', again); }
    this.spy?.disconnect();
    // sections rise into view as they are reached, once each; a redraw keeps the ones already shown
    this.rise?.disconnect();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.toggle('reveal', DASH.matches && !still);
    if (el.classList.contains('reveal')) {
      this.rise = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); this.risen.add(x.target.id); this.rise?.unobserve(x.target); } }), { root: page, rootMargin: '0px 0px -8% 0px' });
      el.querySelectorAll<HTMLElement>('.d-sec').forEach((s) => { if (this.risen.has(s.id)) s.classList.add('in'); else this.rise!.observe(s); });
    }
    const nav = el.querySelector<HTMLElement>('.d-nav'); if (!nav) { this.spyPage = page; return; }
    const ink = nav.querySelector<HTMLElement>('.d-nav-ink')!;
    const light = (id: string) => {
      nav.querySelectorAll<HTMLAnchorElement>('[data-nav]').forEach((a) => { const on = a.dataset.nav === id; a.toggleAttribute('aria-current', on); if (on) { ink.style.width = `${a.offsetWidth}px`; ink.style.transform = `translateX(${a.offsetLeft}px)`; } });
    };
    this.navLight = light;
    const seen = new Map<string, number>();
    this.spy = new IntersectionObserver((es) => {
      es.forEach((x) => seen.set(x.target.id, x.isIntersecting ? x.intersectionRect.height : 0));
      if (this.navHold) return;
      let best = 'h-sky', most = 0; NAV.forEach(([id]) => { const v = seen.get(id) ?? 0; if (v > most + 40) { most = v; best = id; } });
      light(best);
    }, { root: page, rootMargin: '-90px 0px -35% 0px', threshold: [0, .1, .25, .5, .75, 1] });
    NAV.forEach(([id]) => { const s = el.querySelector(`#${id}`); if (s) this.spy!.observe(s); });
    requestAnimationFrame(() => light(nav.querySelector<HTMLAnchorElement>('[aria-current]')?.dataset.nav ?? 'h-sky'));
    this.spyPage = page;
  }

  private openStory(at = 0) {
    const now = new Date();
    this.story.open(this.slides(now), `rgb(${dayAccent(now).rgb})`, at);
  }

  /** Does what a button on Home (or in the story) asks. */
  private run(h: string, t: HTMLElement | null = null) {
    switch (h) {
      case 'badges': this.allBadges = !this.allBadges; this.fresh.clear(); { const b = this.el?.querySelector('.hp-badges'); if (b) b.outerHTML = this.badgesHtml(); } break;
      case 'week': this.weekOpen = true; this.draw(true); this.el?.querySelector('.h-week')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); break;
      case 'week-fold': this.weekOpen = false; this.draw(true); break;
      case 'week-away': if (recapDue(new Date())) putAway(new Date()); this.weekOpen = false; this.draw(true); break;
      case 'unsign': try { localStorage.removeItem(SUN_KEY); } catch { /* storage unavailable */ } this.draw(); break;
      case 'cast': this.hooks.welcome(); break;
      case 'share': void this.shareDay(t); break;
      case 'sky': this.hooks.sky(); break;
      case 'sky2d': this.hooks.open({ view: '2d' }); break;
      case 'today': this.hooks.open({ sheet: 'today' }); break;
      case 'calendar': this.hooks.calendar(); break;
      case 'transits': this.hooks.open({ sheet: 'me', tab: 'transits' }); break;
      case 'chart': if (this.myChart()) this.hooks.openChart(); else this.hooks.welcome(); break;
      case 'astrology': location.href = 'astrology.html'; break;
      case 'tarot': location.href = 'tarot.html'; break;
      case 'day-card': location.href = `deck.html#${cardOfDay(new Date()).slug}`; break;
      case 'alchemy': location.href = 'alchemy.html'; break;
      case 'cards': case 'r-cards': this.hooks.book('alchemy', 'practice/flashcards'); break;
      case 'r-journal': this.hooks.open({ sheet: 'today' }); break;
      case 'r-lesson': case 'alchemy-lessons': { const next = LESSON_ORDER.find((id) => !loadProgress().lessons[id]?.done); this.hooks.book('alchemy', next ? `lessons/${next}` : 'practice/quiz'); break; }
      case 'read': this.hooks.book('astrology'); break;
      case 'readings': this.hooks.open({ sheet: 'me', tab: 'readings' }); break;
      case 'weak': { const [b, ...rest] = (t?.closest<HTMLElement>('[data-path]')?.dataset.path ?? '').split('/'); if (b === 'astrology' || b === 'tarot' || b === 'alchemy') this.hooks.book(b, rest.join('/')); break; }
      default: return;
    }
  }
}
