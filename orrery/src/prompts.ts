// Journal prompts: one question for each day, drawn from the most notable thing in that day's sky
// (an eclipse, a lunation, a station, a sign change, a transit to the person's chart, an exact
// aspect), then the Moon's sign and the card of the day. The pieces are hand-written; the order is
// fixed, so a day has the same prompt on every device.
import { geo, ASPECT_TYPES, type BodyId } from './ephemeris';
import { BODIES, SIGNS, signOf, type TarotCard } from './correspondences';
import { buildChart, natalPoints, loadStore } from './natal';
import { loadProfile } from './profile';
import { NATAL_MEANS, transitReading } from './lore';
import { call } from './rpc';
import type { SkyEvent, TimelineHit } from './compute';

/** What each planet's movements are about, to complete "in ___". */
export const DOMAIN: Record<string, string> = {
  sun: 'your life and sense of purpose', moon: 'your feelings and needs', mercury: 'your thinking and conversations',
  venus: 'love and what you value', mars: 'your desires and efforts', jupiter: 'your growth and beliefs',
  saturn: 'your commitments and limits', uranus: 'your freedom and need for change', neptune: 'your dreams and ideals',
  pluto: 'your power and what you hold on to', chiron: 'your old wounds and how they heal',
};
/** Shorter names for the same, for questions that pair two planets. */
const SHORT: Record<string, string> = {
  sun: 'your purpose', moon: 'your feelings', mercury: 'your thinking', venus: 'your loves', mars: 'your drive', jupiter: 'your growth',
  saturn: 'your commitments', uranus: 'your freedom', neptune: 'your dreams', pluto: 'your power', chiron: 'your wounds',
};
/** What each sign asks for, completing "where do you want to ___?". In zodiac order. */
export const SIGN_MODE = [
  'make a bold start', 'slow down and build something that lasts', 'ask more questions', 'feel more at home',
  'be seen and enjoy yourself', 'tend to the details', 'find a fairer balance', 'go deeper',
  'aim further', 'take responsibility', 'do things your own way', 'let go and trust',
];
/** A question for each aspect, between two areas of life (A, B). */
const SKY_ASPECT: Record<number, (a: string, b: string) => string> = {
  0: (a, b) => `What happens when ${a} and ${b} meet?`,
  60: (a, b) => `What small step could join ${a} and ${b}?`,
  90: (a, b) => `Where are ${a} and ${b} pulling against each other, and what would ease it?`,
  120: (a, b) => `How are ${a} and ${b} helping each other along?`,
  180: (a, b) => `How could you hold ${a} and ${b} in balance?`,
};
/** The question that follows a transit to your chart, by aspect. */
const TRANSIT_ASK: Record<number, string> = {
  0: 'What is beginning here?',
  60: 'What small opening could you take?',
  90: 'Where do you feel the pressure, and what would you do about it?',
  120: 'What is coming easily, and how could you make use of it?',
  180: 'Who or what is showing you this, and what do you see?',
};
/** A question for each of the Major Arcana, in order. */
const MAJOR_ASK = [
  'Where could you step into the unknown with an open heart?',
  'What do you already have to hand that you are not using?',
  'What do you know without being told?',
  'What are you growing, and what does it need from you?',
  'Where would a clear structure help?',
  'What teaching or tradition are you leaning on, and does it still fit?',
  'What choice is really about your values?',
  'Where are you heading, and what is pulling you off course?',
  'Where could gentleness be stronger than force?',
  'What would you hear if you went quiet for a while?',
  'What is turning in your life, and what is yours to steer?',
  'What would be fair here, to others and to yourself?',
  'What could you see differently if you stopped struggling?',
  'What is ending, and what is making room?',
  'What two things are you learning to blend?',
  'What has a hold on you that you could loosen?',
  'What is being shaken loose, and what is left standing?',
  'What gives you hope right now?',
  'What feels uncertain, and what is your intuition saying about it?',
  'What is making you glad to be alive?',
  'What is calling you, and are you ready to answer?',
  'What has come full circle?',
];
const SUIT_DOMAIN: Record<string, string> = { Wands: 'your energy and will', Cups: 'your feelings and relationships', Swords: 'your thoughts and conflicts', Pentacles: 'your work, body and money' };
const NUMBER_ASK: Record<number, (d: string) => string> = {
  1: (d) => `What is just beginning in ${d}?`,
  2: (d) => `What choice, or what balance, is ${d} asking of you?`,
  3: (d) => `What is growing in ${d}?`,
  4: (d) => `Where does ${d} need steadiness, and where is it stuck?`,
  5: (d) => `What is the difficulty in ${d} teaching you?`,
  6: (d) => `Where is ${d} finding its way back to harmony?`,
  7: (d) => `In ${d}, what would you stand up for, and what would you let go?`,
  8: (d) => `What in ${d} needs patient, steady work?`,
  9: (d) => `What do you hope for, or fear, in ${d}?`,
  10: (d) => `What is completing in ${d}, and what comes after it?`,
};
const COURT_ASK: Record<string, (d: string) => string> = {
  Page: (d) => `What are you curious to learn about ${d}?`,
  Knight: (d) => `Where are you charging ahead in ${d}, and is it the right way?`,
  Queen: (d) => `How could you tend ${d} with more care?`,
  King: (d) => `Where are you being asked to lead in ${d}?`,
};

/** A question from a tarot card. */
export function cardPrompt(card: TarotCard): string {
  if (card.slug.startsWith('major-')) return `${card.title}: ${MAJOR_ASK[Number(card.slug.slice(6))]}`;
  const [suit, n] = [card.title.split(' of ')[1], Number(card.slug.split('-')[1])], d = SUIT_DOMAIN[suit];
  const ask = n <= 10 ? NUMBER_ASK[n](d) : COURT_ASK[card.title.split(' ')[0]]?.(d) ?? NUMBER_ASK[1](d);
  return `${card.title}: ${ask}`;
}

const nameToId = new Map(Object.entries(BODIES).map(([id, b]) => [b.name, id]));
const signIndex = (name: string) => SIGNS.findIndex((s) => s.name === name);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** How much a body's movements count, slow planets most. */
const WEIGHT: Record<string, number> = { pluto: 9, neptune: 8, uranus: 7, saturn: 6, chiron: 5, jupiter: 5, mars: 4, sun: 3, venus: 3, mercury: 2, moon: 1 };

/** A prompt for one sky event, or null if it is of no use as one. */
export function eventPrompt(e: SkyEvent): string | null {
  if (e.kind === 'eclipse') return e.body === 'sun'
    ? `${e.text}. A new chapter that could not have been planned. What are you ready to begin?`
    : `${e.text}. Something reaches its end and comes into view. What are you ready to release?`;
  const sign = signIndex(e.text.split(' in ').pop()!.trim()), ingress = e.text.match(/^(\w+) enters (\w+)$/);
  if (e.kind === 'lunation' && sign >= 0) return e.text.startsWith('New')
    ? `${e.text}. Name one intention for the month ahead: where do you want to ${SIGN_MODE[sign]}?`
    : `${e.text}. What has come to light, and where do you need to ${SIGN_MODE[sign]}?`;
  if (e.kind === 'station' && e.body && sign >= 0) return e.text.includes('retrograde')
    ? `${e.text}. What in ${DOMAIN[e.body]} is asking to be revisited rather than pushed forward?`
    : `${e.text}. What have you been reconsidering in ${DOMAIN[e.body]} that is now ready to move?`;
  if (e.kind === 'ingress' && ingress && e.body) { const s = signIndex(ingress[2]); if (s >= 0) return `${e.text}. Where in ${DOMAIN[e.body]} do you want to ${SIGN_MODE[s]}?`; }
  if (e.kind === 'aspect') {
    const type = ASPECT_TYPES.find((a) => e.text.includes(` ${a.name.toLowerCase()} `));
    const [a, b] = type ? e.text.split(` ${type.name.toLowerCase()} `).map((n) => nameToId.get(n.trim())) : [];
    if (type && a && b && SKY_ASPECT[type.angle]) return `${e.text}. ${SKY_ASPECT[type.angle](SHORT[a], SHORT[b])}`;
  }
  return null;
}

/** A prompt for a transit to the person's chart. */
export function transitPrompt(h: TimelineHit): string | null {
  const type = ASPECT_TYPES.find((a) => a.angle === h.angle), reading = transitReading(h.a, h.b, h.angle), natal = NATAL_MEANS[h.b];
  if (!type || !reading || !natal || !TRANSIT_ASK[h.angle]) return null;
  const target = h.b === 'asc' ? 'Ascendant' : h.b === 'mc' ? 'Midheaven' : BODIES[h.b as BodyId]?.name ?? h.b;
  return `${BODIES[h.a].name} ${type.name.toLowerCase()} your ${target}: ${reading.headline.toLowerCase()}. ${TRANSIT_ASK[h.angle]}`;
}

/** Every prompt for a day, the strongest first. */
export function journalPrompts(date: Date, events: SkyEvent[], hits: TimelineHit[], card: TarotCard): string[] {
  const rank = (e: SkyEvent) => ({ eclipse: 100, lunation: 90, station: 70, ingress: 50, aspect: 20 }[e.kind] + (WEIGHT[e.body ?? ''] ?? 0));
  const sky = [...events].sort((a, b) => rank(b) - rank(a)), out: string[] = [];
  const add = (p: string | null) => { if (p && !out.includes(p)) out.push(p); };
  // the big events first, then transits to your own chart (slow planets first), then the lesser aspects
  for (const e of sky.filter((x) => rank(x) >= 50)) add(eventPrompt(e));
  for (const h of [...hits].sort((a, b) => (WEIGHT[b.a] ?? 0) - (WEIGHT[a.a] ?? 0))) add(transitPrompt(h));
  for (const e of sky.filter((x) => rank(x) < 50)) add(eventPrompt(e));
  const moon = signOf(geo('moon', date).lon);
  add(`The Moon is in ${moon.name}. Where do you want to ${SIGN_MODE[SIGNS.indexOf(moon)]} today?`);
  add(cardPrompt(card));
  return out.map(cap);
}

/** The natal points of the chart marked as the person's own, if there is one. */
export function myPoints(): { id: string; lon: number }[] | null {
  const me = loadProfile().me, store = loadStore(), b = store.charts.find((c) => c.id === me);
  return b ? natalPoints(buildChart(b, store.system)) : null;
}

const SOON: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
const cache = new Map<string, Promise<string[]>>();
const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The prompts for a day (YYYY-MM-DD), worked out once and kept. */
export function promptsFor(key: string, card: TarotCard): Promise<string[]> {
  const pts = myPoints(), id = `${key}|${loadProfile().me ?? ''}|${loadStore().system}`;
  let p = cache.get(id);
  if (!p) {
    const from = new Date(key + 'T00:00:00').getTime(), noon = new Date(key + 'T12:00:00');
    p = Promise.all([
      call('eventsFor', from, 1, false).catch(() => [] as SkyEvent[]),
      pts ? call('timeline', pts, from, 1, SOON).catch(() => [] as TimelineHit[]) : Promise.resolve([] as TimelineHit[]),
    ]).then(([ev, hits]) => journalPrompts(noon, ev.filter((e) => keyOf(new Date(e.t)) === key), hits.filter((h) => keyOf(new Date(h.t)) === key), card));
    cache.set(id, p);
  }
  return p;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/**
 * Fills `host` with the day's prompt, a button for another, and one that puts the prompt into the
 * journal entry as a heading. `textarea` finds the entry box; an input event is sent so it saves.
 */
export function mountPrompt(host: HTMLElement, key: string, card: TarotCard, textarea: () => HTMLTextAreaElement | null) {
  host.classList.add('jprompt');
  host.dataset.key = key;
  host.innerHTML = '<p class="jp-text"><i>Finding a question for the day…</i></p>';
  let list: string[] = [], i = 0;
  const draw = () => {
    host.innerHTML = `<p class="jp-label">A question for the day${list.length > 1 ? ` <small>${i + 1} of ${list.length}</small>` : ''}</p><p class="jp-text"><i>${esc(list[i])}</i></p>
      <div class="jp-row">${list.length > 1 ? '<button data-jp="next" aria-label="Another question">↻ Another</button>' : ''}<button data-jp="use">Write about this</button></div>`;
  };
  host.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-jp]'); if (!b || !list.length) return;
    if (b.dataset.jp === 'next') { i = (i + 1) % list.length; draw(); host.querySelector<HTMLElement>('[data-jp="next"]')?.focus(); return; }
    const ta = textarea(); if (!ta) return;
    const q = list[i];
    if (!ta.value.includes(q)) ta.value = ta.value.trim() ? `${ta.value.replace(/\s+$/, '')}\n\n${q}\n` : `${q}\n`;
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length);
  };
  void promptsFor(key, card).then((p) => { if (host.dataset.key !== key || !host.isConnected) return; list = p; i = 0; draw(); })
    .catch(() => { list = [cardPrompt(card)]; draw(); });
}

