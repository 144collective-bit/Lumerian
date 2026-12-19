// The live parts of the Alchemy book: the wheel of the elements, the balance of the elements in the
// sky and in your chart, and the quiz. Loaded with the rest of the guide; ../guide.ts calls in here.
import { geo, type BodyId } from '../ephemeris';
import { BODIES, SIGNS, DECK, type Element } from '../correspondences';
import { cardInfo } from '../cards';
import { buildChart, loadStore } from '../natal';
import { loadProfile } from '../profile';
import { OPERATIONS } from '../arcana';
import { loadProgress, recordLesson, PASS, dayKey, streak, tally, weakest as weakLinks } from '../progress';
import { TOPICS, MAKER_TOPIC } from '../topics';
import { dueToday, grade, deckStats, cardById, type Grade } from '../flashcards';
import { LESSON_ARTICLES, LESSON_CHECKS } from './alchemy';
import { dignities, cardElement, meeting, METALS, isClassical, type Classical } from '../alchemy';
import { ELEMENTS, ELEMENT_LORE, qualities, opposite, neighbours, signsOf, courtRankOf, SUIT_OF, elementGlyph, balanceOf, skyBalance, strongest, weakest, type Balance } from '../alchemy';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const link = (book: string, path: string, inner: string, cls = '') => `<a href="#p=${book}${path ? `&g=${path}` : ''}" data-book="${book}" data-g="${path}"${cls ? ` class="${cls}"` : ''}>${inner}</a>`;
const low = (s: string) => s.toLowerCase();
const card = (slug: string) => DECK.find((c) => c.slug === slug)!;
const cardPath = (slug: string) => `${slug.split('-')[0] === 'major' ? 'majors' : slug.split('-')[0]}/${slug}`;
const cardLink = (slug: string, label = card(slug).title) => link('tarot', cardPath(slug), esc(label));
const SKY: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const COLOR: Record<Element, string> = { Fire: '#e2683c', Air: '#e6c65c', Water: '#4f93d8', Earth: '#79b25e' };
const ADJ: Record<Element, string> = { Fire: 'fiery', Air: 'airy', Water: 'watery', Earth: 'earthy' };
const RANK = ['', '', '', '', '', '', '', '', '', '', '', 'Page', 'Knight', 'Queen', 'King'];

// ---------- the wheel ----------
let picked: Element = 'Fire';
const POS: Record<Element, [number, number]> = { Fire: [92, 92], Air: [228, 92], Water: [228, 228], Earth: [92, 228] };

function wheelSvg(): string {
  const q = (x: number, y: number, t: string, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="q">${t}</text>`;
  const node = (e: Element) => {
    const [x, y] = POS[e], on = e === picked, signs = signsOf(e).map(({ s }) => s.glyph).join(' ');
    return `<g class="el${on ? ' on' : ''}" data-alc="el:${e}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${e}, ${qualities(e)}" style="--c:${COLOR[e]}">
      <circle cx="${x}" cy="${y}" r="${on ? 46 : 40}"/><text x="${x}" y="${y - 6}" class="g">${elementGlyph(e)}</text>
      <text x="${x}" y="${y + 14}" class="n">${e}</text><text x="${x}" y="${y + 28}" class="s">${signs}</text></g>`;
  };
  return `<svg class="alc-wheel" viewBox="0 0 320 320" aria-label="The four elements between the four qualities">
    <path class="diamond" d="M160 14 L306 160 L160 306 L14 160 Z"/>
    <path class="side" d="M92 92 L228 92 L228 228 L92 228 Z"/>
    <path class="opp" d="M92 92 L228 228 M228 92 L92 228"/>
    ${q(160, 10, 'HOT')}${q(160, 318, 'COLD')}${q(316, 164, 'WET', 'end')}${q(4, 164, 'DRY', 'start')}
    ${ELEMENTS.map(node).join('')}</svg>`;
}

function detail(now: Date): string {
  const e = picked, L = ELEMENT_LORE[e], suit = SUIT_OF[e], rank = courtRankOf(e);
  const here = SKY.filter((id) => SIGNS[Math.floor(((geo(id, now).lon % 360) + 360) % 360 / 30)].element === e);
  const courts = ['wands', 'cups', 'swords', 'pentacles'].map((s) => {
    const slug = `${s}-${rank}`, of = (Object.keys(SUIT_OF) as Element[]).find((x) => SUIT_OF[x] === s)!;
    return `<li>${cardLink(slug)} <small>${e} of ${of}</small></li>`;
  }).join('');
  const own = [11, 12, 13, 14].map((r) => {
    const slug = `${suit}-${r}`, el = ELEMENTS.find((x) => courtRankOf(x) === r)!;
    return `<li>${cardLink(slug)} <small>${el} of ${e}</small></li>`;
  }).join('');
  const turns = neighbours(e).map((n) => `<li>${e} ${n.change} and becomes ${link('alchemy', `elements/${low(n.to)}`, `<b>${n.to}</b>`)} <small>keeps its ${n.keeps}</small></li>`).join('');
  return `<div class="alc-detail" style="--c:${COLOR[e]}">
    <h3><span class="g" aria-hidden="true">${elementGlyph(e)}</span> ${e} <small>${qualities(e)} · ${L.verb}</small></h3>
    <p>${esc(L.gift[0].toUpperCase() + L.gift.slice(1))}. Too much: ${esc(L.excess)}.</p>
    <dl class="alc-facts">
      <div><dt>Signs</dt><dd>${signsOf(e).map(({ s }) => link('astrology', `signs/${low(s.name)}`, `${s.glyph} ${s.name}`) + ` <small>${low(s.modality)}</small>`).join('<br>')}</dd></div>
      <div><dt>Tarot</dt><dd>${link('tarot', suit, `The suit of ${suit[0].toUpperCase() + suit.slice(1)}`)}<br>${cardLink(`${suit}-01`)} <small>the root</small><br>${cardLink(L.trump)} <small>the elemental trump</small></dd></div>
      <div><dt>Temperament</dt><dd>${L.temperament} <small>${L.humour.toLowerCase()}</small><br>${L.season} · ${L.direction}</dd></div>
      <div><dt>In the sky now</dt><dd>${here.length ? here.map((id) => `${BODIES[id].glyph} ${BODIES[id].name}`).join(', ') : '<small>no planet</small>'}</dd></div>
    </dl>
    <div class="alc-cols"><div><h4>${e} in every suit</h4><ul>${courts}</ul></div><div><h4>The court of ${suit}</h4><ul>${own}</ul></div></div>
    <h4>How it turns</h4><ul class="alc-turns">${turns}<li>Its opposite is ${link('alchemy', `elements/${low(opposite(e))}`, `<b>${opposite(e)}</b>`)} <small>it shares no quality</small></li></ul>
    <p class="alc-more">${link('alchemy', `elements/${low(e)}`, `Read about ${e} ›`)}</p></div>`;
}

/** Pick the wheel's element, for a link such as #p=alchemy&g=wheel/water. */
export function pickElement(name: string) {
  const e = (name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()) as Element;
  if (ELEMENT_LORE[e]) picked = e;
}

/** The wheel and the picked element's ties, for the Alchemy front page. */
export function wheel(now: Date): string {
  return `<section class="alc" data-s="alc-wheel"><div class="alc-grid">${wheelSvg()}${detail(now)}</div>
    <p class="legend centre">Tap an element. Neighbours share a quality and turn into each other; opposites, joined by the dotted lines, share none.</p></section>`;
}

// ---------- balance ----------
function myBalance(): { b: Balance; name: string } | null {
  try {
    const p = loadProfile(), store = loadStore(), birth = store.charts.find((c) => c.id === p.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
    if (!birth) return null;
    const c = buildChart(birth, store.system), pts: { id: string; lon: number }[] = c.placements.map((x) => ({ id: x.id, lon: x.lon }));
    if (c.asc !== null) pts.push({ id: 'asc', lon: c.asc });
    return { b: balanceOf(pts), name: birth.name };
  } catch { return null; }
}
const glyphOf = (id: string) => (id === 'asc' ? 'AC' : BODIES[id as BodyId]?.glyph ?? '');
function bars(b: Balance): string {
  return `<ul class="alc-bars">${ELEMENTS.map((e) => {
    const pct = b.total ? Math.round((b.score[e] / b.total) * 100) : 0;
    return `<li style="--c:${COLOR[e]}"><span class="l">${elementGlyph(e)} ${e}</span><span class="bar"><i style="width:${pct}%"></i></span><span class="p">${pct}%</span><span class="who">${b.who[e].map(glyphOf).join(' ')}</span></li>`;
  }).join('')}</ul>`;
}
function reading(b: Balance, you: boolean): string {
  const hi = strongest(b), lo = weakest(b), L = ELEMENT_LORE[lo], H = ELEMENT_LORE[hi];
  const none = b.score[lo] === 0;
  return `<p>${you ? 'You lead with' : 'The sky leans to'} <b>${hi}</b>: ${esc(H.gift)}. ${you ? 'Watch for' : 'The risk is'} ${esc(H.excess)}.</p>
    <p>${none ? `There is no ${lo}` : `${lo} is weakest`}${you ? ' in your chart' : ' now'}. To bring it in:</p>
    <ul class="alc-bring">${L.bring.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <p class="small">${cardLink(`${SUIT_OF[lo]}-01`)} · ${cardLink(L.trump)} · ${link('alchemy', `elements/${low(lo)}`, `About ${lo}`)}</p>`;
}
export function balance(now: Date): string {
  const sky = skyBalance(now), me = myBalance();
  return `<div class="alc-balance"><section><h3 class="g-head">Your chart${me ? ` <small>${esc(me.name)}</small>` : ''}</h3>
      ${me ? bars(me.b) + reading(me.b, true) : `<p>Cast your birth chart to see your own balance of the elements.</p><div class="btn-row"><button data-gact="door" data-ref="me">Cast my chart</button></div>`}</section>
    <section><h3 class="g-head">The sky now</h3>${bars(sky)}${reading(sky, false)}</section></div>`;
}

// ---------- elemental dignities, worked by hand ----------
/** The cards the demo cycles through: one of each element, and a planet's card, which has none. */
const DEMO = ['wands-03', 'cups-07', 'swords-05', 'pentacles-08', 'major-01'];
let demo = [1, 0, 1];   // Fire between two Waters: the clearest case, ill dignified
const HOW_SAY = { same: 'the same element: strengthens', friendly: 'friendly: supports', neutral: 'neutral: no effect', contrary: 'contrary: weakens' } as const;
function demoInner(): string {
  const slugs = demo.map((i) => DEMO[i]), d = dignities(slugs);
  const slot = (k: number) => {
    const e = cardElement(slugs[k]), x = d[k];
    return `<li class="dg-slot${k === 1 ? ' mid' : ''}"${e ? ` style="--c:${COLOR[e]}"` : ''}>
      <button data-alc="dig:${k}" aria-label="Card ${k + 1}: ${esc(card(slugs[k]).title)}, ${e ?? 'no element'}. Tap for the next card">
        <img src="tarot/${slugs[k]}.webp" alt="" loading="lazy"><span class="dg-el">${e ? `${elementGlyph(e)} ${e}` : '☿ a planet'}</span></button>
      <p class="dg-score"><b>${x.score > 0 ? '+' : ''}${x.score}</b> ${esc(x.label)}</p></li>`;
  };
  const mid = d[1], e = cardElement(slugs[1]);
  const why = e ? mid.by.map((b) => `${card(slugs[b.k]).title} is ${cardElement(slugs[b.k]) ?? 'a planet’s card'}: ${HOW_SAY[meeting(e, cardElement(slugs[b.k]))]}`).join('. ') + '.' : 'The Magician is Mercury’s card, so it takes no side: it is at ease with every element, and its neighbours are judged without it.';
  return `<ol class="dg-row">${[0, 1, 2].map(slot).join('')}</ol>
    <p class="dg-why"><b>The middle card, ${esc(card(slugs[1]).title)}:</b> ${esc(why)}</p>
    <p class="legend-line">Tap a card to change it. Same element +2, friendly +1, neutral 0, contrary −1.</p>`;
}
/** Three cards, each tappable, and how their elements weigh on one another. */
export const dignityDemo = () => `<section class="alc-dignity" data-s="alc-dignity" aria-live="polite">${demoInner()}</section>`;

// ---------- the connection map ----------
type Sel = { k: 'p'; id: Classical } | { k: 's'; i: number } | { k: 'e'; e: Element };
let sel: Sel = { k: 'p', id: 'sun' };
const SEVEN_C: Classical[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
const polar = (r: number, deg: number): [number, number] => [170 + r * Math.cos((deg * Math.PI) / 180), 170 + r * Math.sin((deg * Math.PI) / 180)];
const signAt = (i: number) => polar(128, -90 + i * 30 + 15), planetAt = (k: number) => polar(62, -90 + (k * 360) / 7);
const EL_AT: Record<Element, [number, number]> = { Fire: [28, 28], Air: [312, 28], Water: [312, 312], Earth: [28, 312] };
/** What lights up for a selection: planets, signs and elements. */
function lit(x: Sel): { p: Set<Classical>; s: Set<number>; e: Set<Element> } {
  const p = new Set<Classical>(), sg = new Set<number>(), e = new Set<Element>();
  if (x.k === 'p') { p.add(x.id); SIGNS.forEach((s, i) => { if (s.ruler === x.id) { sg.add(i); e.add(s.element); } }); }
  if (x.k === 's') { const s = SIGNS[x.i]; sg.add(x.i); e.add(s.element); if (isClassical(s.ruler)) p.add(s.ruler); }
  if (x.k === 'e') { e.add(x.e); SIGNS.forEach((s, i) => { if (s.element === x.e) { sg.add(i); if (isClassical(s.ruler)) p.add(s.ruler); } }); }
  return { p, s: sg, e };
}
function mapSvg(): string {
  const L = lit(sel), lines: string[] = [];
  for (const i of L.s) {
    const [sx, sy] = signAt(i), s = SIGNS[i];
    if (isClassical(s.ruler) && L.p.has(s.ruler)) { const [px, py] = planetAt(SEVEN_C.indexOf(s.ruler)); lines.push(`<line x1="${px}" y1="${py}" x2="${sx}" y2="${sy}"/>`); }
    if (L.e.has(s.element)) { const [ex, ey] = EL_AT[s.element]; lines.push(`<line class="to-el" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" style="stroke:${COLOR[s.element]}"/>`); }
  }
  const on = (b: boolean) => (b ? ' on' : '');
  const planets = SEVEN_C.map((id, k) => { const [x, y] = planetAt(k); return `<g class="mn${on(L.p.has(id))}" data-alc="map:p-${id}" role="button" tabindex="0" aria-label="${BODIES[id].name}, ${METALS[id].name}"><circle cx="${x}" cy="${y}" r="17"/><text x="${x}" y="${y + 6}">${BODIES[id].glyph}</text></g>`; }).join('');
  const signs = SIGNS.map((s, i) => { const [x, y] = signAt(i); return `<g class="mn sg${on(L.s.has(i))}" data-alc="map:s-${i}" role="button" tabindex="0" aria-label="${s.name}" style="--c:${COLOR[s.element]}"><circle cx="${x}" cy="${y}" r="16"/><text x="${x}" y="${y + 6}">${s.glyph}</text></g>`; }).join('');
  const els = ELEMENTS.map((e) => { const [x, y] = EL_AT[e]; return `<g class="mn el${on(L.e.has(e))}" data-alc="map:e-${e}" role="button" tabindex="0" aria-label="${e}" style="--c:${COLOR[e]}"><circle cx="${x}" cy="${y}" r="22"/><text x="${x}" y="${y + 7}">${elementGlyph(e)}</text></g>`; }).join('');
  return `<svg class="alc-map" viewBox="0 0 340 340" aria-label="Planets, signs and elements, and how they connect"><circle class="ring" cx="170" cy="170" r="128"/><circle class="ring" cx="170" cy="170" r="62"/>${lines.join('')}${planets}${signs}${els}</svg>`;
}
function mapDetail(): string {
  const L = lit(sel), row = (head: string, items: string[]) => (items.length ? `<div class="mp-row"><h3>${head}</h3><p>${items.join(' · ')}</p></div>` : '');
  const signs = [...L.s].map((i) => SIGNS[i]);
  let title = '';
  if (sel.k === 'p') { const m = METALS[sel.id]; title = `${BODIES[sel.id].glyph} ${BODIES[sel.id].name} · ${link('alchemy', `metals/${m.id}`, m.name)} · ${BODIES[sel.id].day ?? ''}`; }
  if (sel.k === 's') { const s = SIGNS[sel.i]; title = `${s.glyph} ${link('astrology', `signs/${low(s.name)}`, s.name)} · ${low(s.modality)} ${s.element} · ${esc(s.process)}`; }
  if (sel.k === 'e') title = `${elementGlyph(sel.e)} ${link('alchemy', `elements/${low(sel.e)}`, sel.e)} · ${qualities(sel.e)} · the ${cap(SUIT_OF[sel.e])}`;
  return `<div class="mp-detail"><p class="mp-title">${title}</p>
    ${row('Planets and metals', [...L.p].map((id) => `${BODIES[id].glyph} ${link('astrology', `planets/${id}`, BODIES[id].name)} → ${link('alchemy', `metals/${METALS[id].id}`, METALS[id].name)}`))}
    ${row('Signs', signs.map((s) => link('astrology', `signs/${low(s.name)}`, `${s.glyph} ${s.name}`)))}
    ${row('Trumps', [...[...L.p].map((id) => cardLink(METALS[id].trump)), ...signs.map((s) => cardLink(s.card.slug))])}
    ${row('Elements and suits', [...L.e].map((e) => `${link('alchemy', `elements/${low(e)}`, `${elementGlyph(e)} ${e}`)} → ${link('tarot', `structure/${SUIT_OF[e]}`, cap(SUIT_OF[e]))}`))}
    ${row('Operations of the Work', signs.map((s) => esc(s.process)))}</div>`;
}
/** Tap a planet, sign or element and see everything it ties to across the three arts. */
export const connectionMap = () => `<section class="alc-mapwrap" data-s="alc-map"><p class="legend-line">Tap a planet, a sign or an element.</p>${mapSvg()}${mapDetail()}</section>`;

// ---------- your chart as the Great Work ----------
const STAGES: { id: string; name: string; body: Classical; ask: string }[] = [
  { id: 'nigredo', name: 'Nigredo, the blackening', body: 'saturn', ask: 'What here is heavy, slow or stuck, and what would patient attention make of it?' },
  { id: 'albedo', name: 'Albedo, the whitening', body: 'moon', ask: 'What do you need to wash clean and see calmly, without the old stories?' },
  { id: 'citrinitas', name: 'Citrinitas, the yellowing', body: 'mercury', ask: 'What are you beginning to understand, and how could you put it into words?' },
  { id: 'rubedo', name: 'Rubedo, the reddening', body: 'sun', ask: 'What would living fully as yourself here look like, day to day?' },
];
const HOUSE_SAY = ['', 'self and body', 'money and values', 'words and siblings', 'home and roots', 'pleasure and children', 'work and health', 'partners', 'shared things and change', 'beliefs and travel', 'calling and reputation', 'friends and hopes', 'solitude and the unseen'];
/** Your chart read as the four stages of the Work: Saturn's lead, the Moon's silver, Mercury's dawn, the Sun's gold. */
export function myWork(): string {
  try {
    const pr = loadProfile(), store = loadStore(), birth = store.charts.find((c) => c.id === pr.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
    if (!birth) return `<p>Cast your birth chart to read it as the Great Work.</p><div class="btn-row"><button data-gact="door" data-ref="me">Cast my chart</button></div>`;
    const c = buildChart(birth, store.system), at = (id: BodyId) => c.placements.find((x) => x.id === id)!;
    const sunSign = SIGNS[Math.floor(at('sun').lon / 30) % 12], sunI = SIGNS.indexOf(sunSign);
    const b = myBalance()!.b, lack = weakest(b);
    return `<div class="alc-work"><p class="mp-title">${esc(birth.name)}: your operation is <b>${esc(sunSign.process)}</b>, the Sun’s work in ${sunSign.glyph} ${sunSign.name}. ${esc(OPERATIONS[sunI])}</p>
      <ol class="work-steps">${STAGES.map((st) => {
        const p = at(st.body), s = SIGNS[Math.floor(p.lon / 30) % 12], m = METALS[st.body];
        return `<li><h3>${link('alchemy', `work/${st.id}`, esc(st.name))}</h3>
          <p>${BODIES[st.body].glyph} ${BODIES[st.body].name} in ${s.glyph} ${s.name}${p.house ? `, the ${p.house}${['th', 'st', 'nd', 'rd'][p.house % 10 > 3 || [11, 12, 13].includes(p.house) ? 0 : p.house % 10]} house of ${HOUSE_SAY[p.house]}` : ''}: your ${link('alchemy', `metals/${m.id}`, m.name.toLowerCase())}, worked through ${s.element} and ${cardLink(s.card.slug)}.</p>
          <p class="alc-prompt">${esc(st.ask)}</p></li>`;
      }).join('')}</ol>
      <p class="note">The element your chart has least of is ${link('alchemy', `elements/${low(lack)}`, `${elementGlyph(lack)} ${lack}`)}: the Work goes better with some of it added. ${esc(ELEMENT_LORE[lack].bring[0])}.</p></div>`;
  } catch { return '<p>Your chart could not be read.</p>'; }
}

// ---------- quiz ----------
interface Q { ask: string; options: string[]; right: number; why: string; t?: string }
const KEY = 'orrery.alchemy.quiz';
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
function shuffle<T>(list: T[]): T[] { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function choices(right: string, pool: string[]): { options: string[]; right: number } {
  const options = shuffle([right, ...shuffle(pool.filter((x) => x !== right)).slice(0, 3)]);
  return { options, right: options.indexOf(right) };
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const SEVEN: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
export const MAKERS: (() => Q)[] = [
  () => { const s = pick(SIGNS); return { ask: `${s.glyph} ${s.name} belongs to which element?`, ...choices(s.element, ELEMENTS), why: `${s.name} is ${s.modality.toLowerCase()} ${s.element}, with ${signsOf(s.element).filter((x) => x.s !== s).map((x) => x.s.name).join(' and ')}.` }; },
  () => { const e = pick(ELEMENTS); return { ask: `Which tarot suit is ${elementGlyph(e)} ${e}?`, ...choices(cap(SUIT_OF[e]), ['Wands', 'Cups', 'Swords', 'Pentacles']), why: `${cap(SUIT_OF[e])} are ${e}: ${ELEMENT_LORE[e].gift}.` }; },
  () => { const id = pick(SEVEN), b = BODIES[id]; return { ask: `Which metal belongs to ${b.glyph} ${b.name}?`, ...choices(b.metal!, SEVEN.map((x) => BODIES[x].metal!)), why: `${b.metal} is ${b.name}’s metal, and ${b.day} is its day.` }; },
  () => { const s = pick(SIGNS); return { ask: `Which trump belongs to ${s.glyph} ${s.name}?`, ...choices(s.card.title, SIGNS.map((x) => x.card.title)), why: `The Golden Dawn gave ${s.name} to ${s.card.title}, on the path of the letter ${s.letter}.` }; },
  () => { const i = Math.floor(Math.random() * 12), s = SIGNS[i]; return { ask: `Which operation of the Work does the Sun perform in ${s.glyph} ${s.name}?`, ...choices(s.process, SIGNS.map((x) => x.process)), why: `${s.process}: ${OPERATIONS[i]}` }; },
  () => {
    const suit = pick(['wands', 'cups', 'swords', 'pentacles']), r = 11 + Math.floor(Math.random() * 4), slug = `${suit}-${r}`;
    const of = (Object.keys(SUIT_OF) as Element[]).find((x) => SUIT_OF[x] === suit)!, is = ELEMENTS.find((x) => courtRankOf(x) === r)!;
    const right = `${is} of ${of}`, pool = ELEMENTS.flatMap((a) => ELEMENTS.map((b) => `${a} of ${b}`));
    return { ask: `The ${card(slug).title} is which element of which?`, ...choices(right, pool.filter((x) => x.endsWith(of) || x.startsWith(is))), why: `${RANK[r]}s are the ${ADJ[is]} part of a suit, and ${cap(suit)} are ${of}.` };
  },
  () => { const e = pick(ELEMENTS); return { ask: `Which two qualities make ${elementGlyph(e)} ${e}?`, ...choices(cap(qualities(e)), ELEMENTS.map((x) => cap(qualities(x)))), why: `${e} is ${qualities(e)}; its opposite, ${opposite(e)}, is ${qualities(opposite(e))}.` }; },
  () => {
    const suit = pick(['wands', 'cups', 'swords', 'pentacles']), n = 2 + Math.floor(Math.random() * 9), slug = `${suit}-${String(n).padStart(2, '0')}`, i = cardInfo(slug);
    const s = SIGNS[i.sign!], el = s.element;
    return { ask: `The ${card(slug).title} is a decan of which sign?`, ...choices(s.name, signsOf(el).map((x) => x.s.name).concat(SIGNS.filter((x) => x.element !== el).map((x) => x.name).slice(0, 3))), why: `${cap(suit)} are ${el}, and ${n <= 4 ? 'Two to Four' : n <= 7 ? 'Five to Seven' : 'Eight to Ten'} fall in ${s.name}${i.body ? `; this decan is ruled by ${BODIES[i.body].name}` : ''}.` };
  },
  () => { const e = pick(ELEMENTS); return { ask: `Which is the elemental trump of ${elementGlyph(e)} ${e}?`, ...choices(card(ELEMENT_LORE[e].trump).title, ELEMENTS.map((x) => card(ELEMENT_LORE[x].trump).title)), why: `${card(ELEMENT_LORE[e].trump).title} carries ${e}, on the path of ${ELEMENT_LORE[e].letter}.` }; },
  // 9: how two cards' elements meet in a spread
  () => {
    const [a, b] = shuffle(ELEMENTS).slice(0, 2), m = meeting(a, b);
    const say = { same: 'They strengthen each other', friendly: 'Friendly: they help', neutral: 'Neutral: little effect', contrary: 'Contrary: they weaken each other' };
    const why = m === 'friendly' ? `${a} and ${b} share the active quality (both ${ELEMENT_LORE[a].hot ? 'hot' : 'cold'}).` : m === 'neutral' ? `${a} and ${b} share only the passive quality (both ${ELEMENT_LORE[a].wet ? 'wet' : 'dry'}).` : `${a} and ${b} are opposites and share no quality.`;
    return { ask: `In a spread, a card of ${cap(SUIT_OF[a])} sits beside one of ${cap(SUIT_OF[b])}. How do they meet?`, ...choices(say[m], Object.values(say).slice(1)), why };
  },
  // 10: the planet of a weekday
  () => { const id = pick(SEVEN), b = BODIES[id]; return { ask: `Which planet rules ${b.day}?`, ...choices(`${b.glyph} ${b.name}`, SEVEN.map((x) => `${BODIES[x].glyph} ${BODIES[x].name}`)), why: `${b.day} is ${b.name}’s day, and its first hour after sunrise is ${b.name}’s too. Its metal is ${b.metal!.toLowerCase()}.` }; },
  // 11: the ruler of a sign
  () => { const s = pick(SIGNS), r = BODIES[s.ruler]; return { ask: `Which planet rules ${s.glyph} ${s.name}?`, ...choices(`${r.glyph} ${r.name}`, SEVEN.map((x) => `${BODIES[x].glyph} ${BODIES[x].name}`)), why: `${r.name} rules ${SIGNS.filter((x) => x.ruler === s.ruler).map((x) => x.name).join(' and ')}.` }; },
  // 12: a whole chain, from a trump to its sign's ruler's metal
  () => { const s = pick(SIGNS), r = BODIES[s.ruler]; return { ask: `${s.card.title} is a sign’s trump. Follow it to the sign’s ruler: which metal?`, ...choices(r.metal!, SEVEN.map((x) => BODIES[x].metal!)), why: `${s.card.title} is ${s.name}, ${s.element}, ruled by ${r.name}, whose metal is ${r.metal!.toLowerCase()}.` }; },
];

// ---------- the lessons' checks ----------
interface Check { id: string; qs: Q[]; given: (number | null)[]; i: number }
let check: Check | null = null;
const LESSON_IDS = LESSON_ARTICLES.map((a) => a.id);
/** A lesson opens when the one before it has been passed. */
export const lessonOpen = (id: string, p = loadProgress()) => { const k = LESSON_IDS.indexOf(id); return k <= 0 || !!p.lessons[LESSON_IDS[k - 1]]?.done; };
function newCheck(id: string): Check {
  const qs: Q[] = [];
  for (const m of LESSON_CHECKS[id] ?? [6, 6, 6]) {
    let q = MAKERS[m](), tries = 0;
    while (qs.some((x) => x.ask === q.ask) && tries++ < 20) q = MAKERS[m]();
    qs.push({ ...q, t: MAKER_TOPIC[m] });
  }
  return { id, qs, given: qs.map(() => null), i: 0 };
}
function checkInner(id: string): string {
  const p = loadProgress(), k = LESSON_IDS.indexOf(id), done = p.lessons[id];
  if (!lessonOpen(id, p)) {
    const prev = LESSON_ARTICLES[k - 1];
    return `<p class="state">🔒 This check opens after the one before it.</p><p>Pass ${link('alchemy', `lessons/${prev.id}`, esc(prev.title))} first: two of its three questions right.</p>`;
  }
  if (!check || check.id !== id) check = newCheck(id);
  const c = check, score = c.given.filter((g, j) => g === c.qs[j].right).length;
  const head = `<p class="les-head">Check ${Math.min(c.i + 1, 3)} of 3${done?.done ? ' · <b>passed</b>' : ''}${done ? ` · best ${done.best}/3` : ''}</p>`;
  if (c.i >= c.qs.length) {
    const pass = score >= PASS, next = LESSON_ARTICLES[k + 1];
    return `${head}<p class="state">${score} of 3 right. ${pass ? 'Passed.' : 'Two are needed to pass.'}</p>
      <div class="btn-row">${pass && next ? link('alchemy', `lessons/${next.id}`, `Next: ${esc(next.title)} ›`, 'btn primary') : ''}<button data-alc="les:again">${pass ? 'Take it again' : 'Try again'}</button></div>
      ${pass && !next ? `<p>That is the whole path. Keep going with the ${link('alchemy', 'practice/quiz', 'quiz')} and the ${link('alchemy', 'practice/map', 'connection map')}.</p>` : ''}`;
  }
  const q = c.qs[c.i], g = c.given[c.i];
  return `${head}<p class="alc-q">${esc(q.ask)}</p><div class="alc-opts">${q.options.map((o, j) => {
    const cls = g === null ? '' : j === q.right ? ' right' : j === g ? ' wrong' : '';
    return `<button data-alc="les:a${j}" class="${cls.trim()}"${g !== null ? ' aria-disabled="true"' : ''}>${g !== null && j === q.right ? '✓ ' : g === j ? '✗ ' : ''}${esc(o)}</button>`;
  }).join('')}</div>${g !== null ? `<p class="alc-why">${esc(q.why)}</p><div class="btn-row"><button data-alc="les:next" class="primary">${c.i < 2 ? 'Next question' : 'See my score'}</button></div>` : ''}`;
}
/** A lesson's three-question check, or a note that it is still locked. */
export const lessonCheck = (id: string) => `<section class="alc-quiz les-check" data-s="les-check" data-id="${id}" aria-live="polite">${checkInner(id)}</section>`;

/** Open the connection map on a planet, sign or element, for links such as #p=alchemy&g=map/p-mars. */
export function selectOnMap(arg: string) {
  const [k, v] = [arg.slice(0, 1), arg.slice(2)];
  if (k === 'p' && isClassical(v)) sel = { k: 'p', id: v };
  else if (k === 's' && Number(v) >= 0 && Number(v) < 12) sel = { k: 's', i: Number(v) };
  else if (k === 'e' && (ELEMENTS as string[]).includes(v)) sel = { k: 'e', e: v as Element };
}

// ---------- flashcards: chains across the three arts ----------
interface Session { day: string; queue: string[]; flipped: boolean; done: number }
let session: Session | null = null;
function fcSession(): Session {
  const day = dayKey(new Date());
  if (!session || session.day !== day) session = { day, queue: dueToday(day).map((c) => c.id), flipped: false, done: 0 };
  return session;
}
function fcInner(): string {
  const s = fcSession(), st = deckStats(), sk = streak(s.day);
  const head = `<p class="alc-score"><span><b>${s.queue.length}</b> to go today</span><span><b>${st.learned}</b> of ${st.total} learned</span>${sk.count ? `<span>🔥 <b>${sk.count}</b>-day streak</span>` : ''}</p>`;
  const c = s.queue.length ? cardById(s.queue[0]) : undefined;
  if (!c) {
    const tomorrow = dueToday(dayKey(new Date(Date.now() + 864e5))).length;
    return `${head}<p class="state">${s.done ? `Done for today: ${s.done} card${s.done === 1 ? '' : 's'}.` : 'Nothing due today.'}</p><p>${tomorrow ? `${tomorrow} card${tomorrow === 1 ? '' : 's'} tomorrow.` : 'Come back tomorrow.'} Meanwhile, try the ${link('alchemy', 'practice/quiz', 'quiz')} or the ${link('alchemy', 'practice/map', 'connection map')}.</p>`;
  }
  const chain = c.chain.slice(0, c.step + 1).map((l, k) => {
    const hidden = k === c.step && !s.flipped;
    return `<li class="${k === c.step ? 'fc-ask' : ''}"><span class="fc-l">${esc(l.label)}</span><b>${hidden ? '?' : esc(l.is)}</b></li>`;
  }).join('<li class="fc-arrow" aria-hidden="true">→</li>');
  return `${head}<div class="fc-card${s.flipped ? ' flipped' : ''}"><ol class="fc-chain">${chain}</ol><p class="alc-q">${esc(c.ask)}</p></div>
    <div class="btn-row">${s.flipped
      ? `<button data-alc="fc:again">Again <small>missed it</small></button><button data-alc="fc:good" class="primary">Good</button><button data-alc="fc:easy">Easy</button>`
      : `<button data-alc="fc:flip" class="primary">Show the answer</button>`}</div>`;
}
/** Today's flashcards. */
export const flashcardsHtml = () => `<section class="alc-quiz fc" data-s="alc-fc" aria-live="polite">${fcInner()}</section>`;

// ---------- the aspects in the elements ----------
const ASPECT_ROWS: [string, string, number][] = [['Conjunction', '☌', 0], ['Semi-sextile', '⚺', 1], ['Sextile', '⚹', 2], ['Square', '□', 3], ['Trine', '△', 4], ['Quincunx', '⚻', 5], ['Opposition', '☍', 6]];
const MEET_SAY = { same: 'the same element', friendly: 'share the active quality', neutral: 'share only the passive quality', contrary: 'share nothing' };
/** Each aspect, counted in signs, with the pairs of elements it joins and how they meet. */
export function aspectElements(): string {
  const rows = ASPECT_ROWS.map(([name, glyph, k]) => {
    const pairs = new Map<string, ReturnType<typeof meeting>>();
    for (let i = 0; i < 12; i++) {
      const a = SIGNS[i].element, b = SIGNS[(i + k) % 12].element, key = [a, b].sort().join('|');
      pairs.set(key, meeting(a, b));
    }
    const chips = [...pairs].map(([key, m]) => { const [a, b] = key.split('|') as Element[]; return `<span class="ae-pair m-${m}">${elementGlyph(a)}${a === b ? '' : ` ${elementGlyph(b)}`} <small>${a === b ? a : `${a}–${b}`}</small></span>`; }).join(' ');
    const ms = new Set(pairs.values()), say = [...ms].map((m) => MEET_SAY[m]).join(' or ');
    return `<tr><th scope="row"><span aria-hidden="true">${glyph}</span> ${name}<br><small>${k} sign${k === 1 ? '' : 's'} apart, ${k * 30}°</small></th><td>${chips}<br><small>${cap(say)}</small></td></tr>`;
  }).join('');
  return `<table class="ae-table"><thead><tr><th scope="col">Aspect</th><th scope="col">Joins</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="legend-line">Active qualities: hot (Fire, Air) and cold (Water, Earth). Passive: wet (Air, Water) and dry (Fire, Earth).</p>`;
}

// ---------- the recap: lessons, weak links, and the practice calendar ----------
let calShift = 0;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** A month of practised days, Monday first: coloured by the element written about, or a plain mark. */
function calendarInner(): string {
  const now = new Date(), first = new Date(now.getFullYear(), now.getMonth() + calShift, 1), y = first.getFullYear(), mo = first.getMonth();
  const p = loadProgress(), on = new Set(p.days), today = dayKey(now), len = new Date(y, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  let count = 0;
  const cells: string[] = Array.from({ length: lead }, () => '<td></td>');
  for (let d = 1; d <= len; d++) {
    const key = dayKey(new Date(y, mo, d)), log = p.log[key], did = on.has(key) || !!log;
    if (did) count++;
    const e = log?.e, say = `${d} ${MONTHS[mo]}: ${did ? `practised${e ? `, ${e}` : ''}` : key > today ? 'still to come' : 'not practised'}`;
    cells.push(`<td class="${did ? 'did' : ''}${key === today ? ' today' : ''}${key > today ? ' later' : ''}"${e ? ` style="--c:${COLOR[e]}"` : ''} aria-label="${say}" title="${say}"><span>${d}</span>${e ? `<i aria-hidden="true">${elementGlyph(e)}</i>` : did ? '<i aria-hidden="true">•</i>' : ''}</td>`);
  }
  while (cells.length % 7) cells.push('<td></td>');
  const rows = Array.from({ length: cells.length / 7 }, (_, r) => `<tr>${cells.slice(r * 7, r * 7 + 7).join('')}</tr>`).join('');
  return `<div class="cal-head"><button data-alc="cal:prev" aria-label="Previous month">‹</button><b>${MONTHS[mo]} ${y}</b><button data-alc="cal:next" aria-label="Next month"${calShift >= 0 ? ' disabled' : ''}>›</button></div>
    <table class="pcal"><thead><tr>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <p class="legend-line">${count} day${count === 1 ? '' : 's'} practised this month · ${ELEMENTS.map((e) => `<span class="pcal-key" style="--c:${COLOR[e]}">${elementGlyph(e)} ${e}</span>`).join(' ')} · • practised without a log answer</p>`;
}
/** The recap page: every lesson's idea and score, the weakest links, and the calendar. */
export function recapHtml(): string {
  const p = loadProgress(), st = deckStats(), sk = streak(dayKey(new Date()));
  const passed = LESSON_ARTICLES.filter((a) => p.lessons[a.id]?.done).length;
  const rows = LESSON_ARTICLES.map((a) => {
    const l = p.lessons[a.id], open = lessonOpen(a.id, p);
    const state = l?.done ? `<span class="g-mark done">✓ ${l.best}/3</span>` : l ? `<span class="g-mark todo">best ${l.best}/3 · try again</span>` : open ? '<span class="g-mark todo">not taken</span>' : '<span class="g-mark lock">🔒</span>';
    return `<li>${link('alchemy', `lessons/${a.id}`, esc(a.title))} ${state}<br><small>${esc(a.kicker)}</small></li>`;
  }).join('');
  const weak = weakLinks(p);
  const weakHtml = weak.length
    ? `<ul class="recap-weak">${weak.map((w) => { const t = TOPICS[w.topic]; const [book, ...rest] = t.review.split('/'); return `<li><b>${esc(t.name)}</b> <small>${w.right} of ${w.of} right</small> ${link(book, rest.join('/'), 'Review ›')}</li>`; }).join('')}</ul>
      <div class="btn-row"><button class="primary" data-alc="weak:go">Practise ${weak.length === 1 ? 'this' : 'these'} in the quiz</button></div>`
    : `<p>${Object.keys(p.tries).length ? 'No weak spots: every kind of link you have answered three times or more is above 80% right.' : 'Answer some checks, quiz questions or flashcards and the links you miss most will show here.'}</p>`;
  return `<section class="recap" data-s="alc-recap">
    <p class="alc-score"><span><b>${passed}</b>/10 lessons</span><span><b>${st.learned}</b>/${st.total} cards learned</span><span>${sk.count ? `🔥 <b>${sk.count}</b>-day streak` : 'No streak yet'}</span></p>
    <h3>The lessons</h3><ol class="recap-lessons">${rows}</ol>
    <h3>Your weakest links</h3>${weakHtml}
    <h3>Practice calendar</h3><div data-s="alc-cal">${calendarInner()}</div></section>`;
}

interface QuizState { q: Q; answered: number | null; streak: number; best: number; asked: number; right: number }
let quiz: QuizState | null = null;
const loadBest = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
/** Topics the quiz keeps to, after "Practise these" on the recap; null for all. */
let quizFocus: string[] | null = null;
function next(): Q {
  const pool = MAKERS.map((_, k) => k).filter((k) => !quizFocus || quizFocus.includes(MAKER_TOPIC[k]));
  const k = pick(pool.length ? pool : MAKERS.map((_, j) => j));
  return { ...MAKERS[k](), t: MAKER_TOPIC[k] };
}
function quizInner(): string {
  const s = quiz!, q = s.q, done = s.answered !== null;
  const focus = quizFocus ? `<p class="quiz-focus">Practising your weak spots: ${quizFocus.map((t) => esc(TOPICS[t].name.toLowerCase())).join(', ')} <button class="link" data-alc="quiz:all">All topics</button></p>` : '';
  return `${focus}<p class="alc-score"><span>Streak <b>${s.streak}</b></span><span>Best <b>${s.best}</b></span><span>${s.right} of ${s.asked} right</span></p>
    <p class="alc-q">${esc(q.ask)}</p>
    <div class="alc-opts">${q.options.map((o, i) => `<button data-alc="quiz:${i}"${done ? ' disabled' : ''} class="${done && i === q.right ? 'right' : done && i === s.answered ? 'wrong' : ''}">${done && i === q.right ? '✓ ' : done && i === s.answered ? '✗ ' : ''}${esc(o)}</button>`).join('')}</div>
    ${done ? `<p class="alc-why${s.answered === q.right ? ' ok' : ''}">${s.answered === q.right ? 'Right. ' : `Not quite: it is ${esc(q.options[q.right])}. `}${esc(q.why)}</p><div class="btn-row"><button class="primary" data-alc="quiz:next">Next question</button></div>` : ''}`;
}
export function quizHtml(): string {
  quiz ??= { q: next(), answered: null, streak: 0, best: loadBest(), asked: 0, right: 0 };
  return `<section class="alc-quiz" data-s="alc-quiz" aria-live="polite">${quizInner()}</section>`;
}

/** A tap on a live part of the Alchemy book. */
export function alchemyAct(root: HTMLElement, act: string, now: Date) {
  const [kind, arg] = act.split(':');
  if (kind === 'el') {
    picked = arg as Element;
    const host = root.querySelector<HTMLElement>('[data-s="alc-wheel"]');
    if (host) { host.outerHTML = wheel(now); root.querySelector<HTMLElement>(`[data-alc="el:${arg}"]`)?.focus(); }
    return;
  }
  if (kind === 'dig') {
    const k = Number(arg); demo[k] = (demo[k] + 1) % DEMO.length;
    const host = root.querySelector<HTMLElement>('[data-s="alc-dignity"]');
    if (host) { host.innerHTML = demoInner(); host.querySelector<HTMLElement>(`[data-alc="dig:${k}"]`)?.focus(); }
    return;
  }
  if (kind === 'les') {
    const host = root.querySelector<HTMLElement>('[data-s="les-check"]'), id = host?.dataset.id;
    if (!host || !id) return;
    if (!check || check.id !== id) check = newCheck(id);
    const c = check;
    if (arg === 'again') check = newCheck(id);
    else if (arg === 'next') { c.i++; if (c.i === c.qs.length) recordLesson(id, c.given.filter((g, j) => g === c.qs[j].right).length); }
    else if (arg.startsWith('a') && c.given[c.i] === null) { c.given[c.i] = Number(arg.slice(1)); tally(c.qs[c.i].t, c.given[c.i] === c.qs[c.i].right); }
    host.innerHTML = checkInner(id);
    host.querySelector<HTMLElement>('[data-alc="les:next"], .alc-opts button, .btn-row a, [data-alc="les:again"]')?.focus();
    return;
  }
  if (kind === 'cal') {
    calShift = Math.min(0, calShift + (arg === 'next' ? 1 : -1));
    const host = root.querySelector<HTMLElement>('[data-s="alc-cal"]');
    if (host) { host.innerHTML = calendarInner(); host.querySelector<HTMLElement>(`[data-alc="cal:${calShift >= 0 ? 'prev' : arg}"]`)?.focus(); }
    return;
  }
  if (kind === 'fc') {
    const ss = fcSession(), id = ss.queue[0];
    if (arg === 'flip') ss.flipped = true;
    else if (id && ss.flipped) {
      grade(id, arg as Grade, ss.day);
      ss.queue.shift(); ss.flipped = false;
      if (arg === 'again') ss.queue.push(id); else ss.done++;
    }
    const host = root.querySelector<HTMLElement>('[data-s="alc-fc"]');
    if (host) { host.innerHTML = fcInner(); host.querySelector<HTMLElement>('.btn-row button.primary, .btn-row button')?.focus(); }
    return;
  }
  if (kind === 'map') {
    selectOnMap(arg);
    const host = root.querySelector<HTMLElement>('[data-s="alc-map"]');
    if (host) { host.outerHTML = connectionMap(); root.querySelector<HTMLElement>(`[data-alc="map:${arg}"]`)?.focus(); }
    return;
  }
  if (kind === 'weak') {
    quizFocus = weakLinks().map((w) => w.topic);
    if (!quizFocus.length) quizFocus = null;
    quiz = null;
    location.hash = '#p=alchemy&g=practice/quiz';
    return;
  }
  if (kind === 'quiz' && quiz) {
    if (arg === 'all') { quizFocus = null; quiz.q = next(); quiz.answered = null; }
    else if (arg === 'next') { quiz.q = next(); quiz.answered = null; }
    else if (quiz.answered === null) {
      const i = Number(arg); quiz.answered = i; quiz.asked++; tally(quiz.q.t, i === quiz.q.right);
      if (i === quiz.q.right) { quiz.right++; quiz.streak++; if (quiz.streak > quiz.best) { quiz.best = quiz.streak; try { localStorage.setItem(KEY, String(quiz.best)); } catch { /* storage unavailable */ } } }
      else quiz.streak = 0;
    }
    const host = root.querySelector<HTMLElement>('[data-s="alc-quiz"]');
    if (host) { host.innerHTML = quizInner(); host.querySelector<HTMLElement>(arg === 'next' ? '.alc-opts button' : '[data-alc="quiz:next"]')?.focus(); }
  }
}
