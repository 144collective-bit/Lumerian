// The live parts of the Alchemy book: the wheel of the elements, the balance of the elements in the
// sky and in your chart, and the quiz. Loaded with the rest of the guide; ../guide.ts calls in here.
import { geo, type BodyId } from '../ephemeris';
import { BODIES, SIGNS, DECK, type Element } from '../correspondences';
import { cardInfo } from '../cards';
import { buildChart, loadStore } from '../natal';
import { loadProfile } from '../profile';
import { OPERATIONS } from '../arcana';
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

// ---------- quiz ----------
interface Q { ask: string; options: string[]; right: number; why: string }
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
];

interface QuizState { q: Q; answered: number | null; streak: number; best: number; asked: number; right: number }
let quiz: QuizState | null = null;
const loadBest = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch { return 0; } };
function next(): Q { return pick(MAKERS)(); }
function quizInner(): string {
  const s = quiz!, q = s.q, done = s.answered !== null;
  return `<p class="alc-score"><span>Streak <b>${s.streak}</b></span><span>Best <b>${s.best}</b></span><span>${s.right} of ${s.asked} right</span></p>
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
  if (kind === 'quiz' && quiz) {
    if (arg === 'next') { quiz.q = next(); quiz.answered = null; }
    else if (quiz.answered === null) {
      const i = Number(arg); quiz.answered = i; quiz.asked++;
      if (i === quiz.q.right) { quiz.right++; quiz.streak++; if (quiz.streak > quiz.best) { quiz.best = quiz.streak; try { localStorage.setItem(KEY, String(quiz.best)); } catch { /* storage unavailable */ } } }
      else quiz.streak = 0;
    }
    const host = root.querySelector<HTMLElement>('[data-s="alc-quiz"]');
    if (host) { host.innerHTML = quizInner(); host.querySelector<HTMLElement>(arg === 'next' ? '.alc-opts button' : '[data-alc="quiz:next"]')?.focus(); }
  }
}
