// The end of the Path: a real shuffle, a Celtic Cross for yourself, and your own words. Nothing here is marked. A table
// left half read is kept on this device; a finished one is saved, if you like, with your readings and in your journal.
import { cardInfo } from '../cards';
import { DECK } from '../correspondences';
import { deal, journalText, stock, type Own } from './deal';
import { dayKey } from '../progress';
import { LORE } from './course';
import { TURNS } from './turned';
import { PLACES } from './table';
import { clothHtml } from './cloth';
import { esc, title, cardImg } from './play';
import type { Result } from './state';
import { sfx } from './sfx';

const KEY = 'orrery.own';
const json = <T>(k: string, d: T): T => { try { return (JSON.parse(localStorage.getItem(k) ?? 'null') as T) ?? d; } catch { return d; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

async function keep(o: Own): Promise<boolean> {
  const d = new Date(o.t); let sky = '';
  try { const [{ geo }, { signOf }] = await Promise.all([import('../ephemeris'), import('../correspondences')]); sky = `Drawn with the Sun in ${signOf(geo('sun', d).lon).name} and the Moon in ${signOf(geo('moon', d).lon).name}`; } catch { /* the reading is kept without its sky */ }
  const j = json<Record<string, string>>('orrery.journal', {}), day = dayKey(d);
  j[day] = (j[day] ? j[day].trimEnd() + '\n' : '') + journalText(o);
  const a = put('orrery.readings', [{ t: o.t, spread: 'celtic', question: o.q.trim(), cards: o.cards, sky }, ...json<unknown[]>('orrery.readings', [])].slice(0, 50)), b = put('orrery.journal', j);
  return a && b;
}

export function own(o: { id: string; host: HTMLElement; weather(slug: string, from: HTMLElement | null): void; quit(): void; done(r: Result, saved: boolean): void }): () => void {
  const { host } = o, still = matchMedia('(prefers-reduced-motion: reduce)').matches; let gone = false;
  const old = json<Own | null>(KEY, null), good = !!old && Array.isArray(old.cards) && old.cards.length === 10 && old.cards.every((c) => DECK.some((x) => x.slug === c.slug)) && Array.isArray(old.words);
  let me: Own = good ? old! : { t: 0, q: '', rev: true, cards: [], at: -1, words: [], sum: '' };
  host.innerHTML = `<div class="pl-top"><button class="pl-x" aria-label="Leave your table"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button><div class="pl-bar"><i></i></div><span class="pl-run"></span></div><div class="pl-body" tabindex="-1"></div><div class="pl-foot"></div>`;
  const body = host.querySelector<HTMLElement>('.pl-body')!, foot = host.querySelector<HTMLElement>('.pl-foot')!, bar = host.querySelector<HTMLElement>('.pl-bar i')!;
  const save = () => { if (me.cards.length) put(KEY, me); };
  const page = (cls: string, html: string, share: number, btns: [string, () => void, string?][]) => {
    body.className = `pl-body t-own ${cls}`; body.innerHTML = html; body.scrollTop = 0; bar.style.transform = `scaleX(${Math.max(0.02, share)})`;
    foot.innerHTML = `<div class="ow-btns n${btns.length}">${btns.map(([t, , c], i) => `<button class="btn ${c ?? ''}" data-b="${i}">${t}</button>`).join('')}</div>`;
    foot.querySelectorAll<HTMLElement>('.btn').forEach((b, i) => b.addEventListener('click', () => { if (!gone) btns[i][1](); }));
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); body.focus({ preventScroll: true });
  };
  const write = (id: string, label: string, value: string, hint: string, set: (v: string) => void) => {
    const slot = body.querySelector<HTMLElement>('.ow-write')!; slot.innerHTML = `<label class="lbl" for="${id}">${label}</label><textarea id="${id}" rows="3" maxlength="600" placeholder="${hint}">${esc(value)}</textarea>`;
    slot.querySelector('textarea')!.addEventListener('input', (e) => { set((e.target as HTMLTextAreaElement).value); save(); });
  };
  const slugs = () => me.cards.map((c) => c.slug), over = () => me.cards.flatMap((c, k) => (c.rev ? [k] : []));

  function begin() {
    me = { t: 0, q: '', rev: true, cards: [], at: -1, words: [], sum: '' }; try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
    page('ow-ask', `<p class="lbl over">Your own table</p><h2>What would you like to ask?</h2><p class="teach">Nobody marks this one. Questions that begin with What or How work best.</p><input class="ow-q" type="text" maxlength="160" aria-label="Your question" placeholder="What do I need to see about…"/>
      <label class="ow-rev"><input type="checkbox" checked/><span>Let some cards land reversed</span></label><p class="teach small">You can leave the question empty, and just hold it in mind.</p>`, 0, [['Shuffle the deck', () => { me.q = body.querySelector<HTMLInputElement>('.ow-q')!.value; me.rev = body.querySelector<HTMLInputElement>('.ow-rev input')!.checked; sfx.tap(); mixing(); }]]);
    const q = body.querySelector<HTMLInputElement>('.ow-q')!; q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); q.blur(); } });
  }
  function mixing() {
    page('ow-mix', `<div class="ow-pile" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><h2>${me.q.trim() ? esc(me.q.trim()) : 'Hold your question in mind'}</h2><p class="teach">All seventy-eight cards are turning. Stop when it feels right.</p>`, 0.04, [['Stop', () => {
      me.cards = deal(me.rev); me.t = Date.now(); me.at = -1; me.words = PLACES.map(() => ''); save(); sfx.turn(); laid();
    }]]);
  }
  function laid() {
    page('ow-laid', `${clothHtml({ slugs: slugs(), down: PLACES.map((_, k) => k) }, undefined, 'dealt')}<h2>Your ten cards</h2><p class="teach">Turn them one at a time. For each one, look first, and then say what you see.</p>`, 0.06, [['Turn the first card', () => card(0)]]);
  }
  function card(k: number) {
    me.at = k; save(); const c = me.cards[k], p = PLACES[k], i = cardInfo(c.slug);
    const help = c.rev ? `${TURNS[c.slug]?.why ?? `Upright it is “${i.upright}”.`} Is it blocked, too much, turned inward, or fading?` : LORE[c.slug]?.line ?? '';
    page('ow-card', `<div class="ct-by">${clothHtml({ slugs: slugs(), lit: [k], turned: over(), down: PLACES.flatMap((_, n) => (n > k ? [n] : [])) })}<div class="q-card ow-big${c.rev ? ' rev' : ''}" data-slug="${c.slug}"><div class="q-face">${cardImg(c.slug, true)}</div></div></div>
      <p class="lbl over">${k + 1} of 10 · ${esc(p.name)}</p><h2>${esc(p.asks)}</h2><p class="ow-keys"><b>${esc(title(c.slug))}${c.rev ? ', reversed' : ''}</b><span>${esc(c.rev ? i.reversed : i.upright)}</span></p><p class="teach small">${esc(help)}</p><div class="ow-write"></div>`, 0.08 + k * 0.085,
      [...(k ? [['Back', () => card(k - 1), 'ghost'] as [string, () => void, string]] : []), [k < 9 ? 'Next card' : 'The whole table', () => (k < 9 ? card(k + 1) : whole())]]);
    write('ow-t', 'Your own words, if you like', me.words[k], 'What does it say to you, here?', (v) => { me.words[k] = v; });
    o.weather(c.slug, body.querySelector('.ow-big')); sfx.turn();
  }
  function whole() {
    me.at = 10; save();
    const end = async (saved: boolean) => {
      foot.querySelectorAll('button').forEach((b) => { b.disabled = true; }); const kept = saved && await keep(me); if (gone) return;
      if (saved && !kept) { if (!foot.querySelector('.ow-no')) foot.insertAdjacentHTML('afterbegin', '<p class="teach small ow-no" role="alert">This device has no room to save it. Copy your words first, or finish without saving.</p>'); foot.querySelectorAll('button').forEach((b) => { b.disabled = false; }); return; }
      try { localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
      stop(); o.done({ id: o.id, kind: 'own', right: 0, of: 0, run: 0, symbols: 0, cards: {} }, kept);
    };
    page('ow-whole', `${clothHtml({ slugs: slugs(), lit: PLACES.map((_, k) => k), turned: over() })}<h2>${me.q.trim() ? esc(me.q.trim()) : 'The whole table'}</h2><p class="teach small">${esc(stock(slugs()))}</p>
      <p class="teach">Now the heart, what crosses it, and the outcome: ${[0, 1, 9].map((k) => `<b>${esc(title(me.cards[k].slug))}${me.cards[k].rev ? ', reversed' : ''}</b>`).join(', ')}.</p><div class="ow-write"></div><button class="lbl ow-back">Back to the cards</button>`, 1,
      [['Save my reading', () => void end(true)], ['Finish without saving', () => void end(false), 'ghost']]);
    write('ow-t', 'Say it in one sentence', me.sum, 'It is about… but… and it leads to…', (v) => { me.sum = v; });
    body.querySelector('.ow-back')!.addEventListener('click', () => card(9)); sfx.done(); if (!still) o.weather(me.cards[9].slug, body.querySelector('.k9'));
  }
  const leave = () => { stop(); o.quit(); };
  host.querySelector('.pl-x')!.addEventListener('click', leave);
  const key = (e: KeyboardEvent) => { if (e.key === 'Escape') leave(); };
  document.addEventListener('keydown', key);
  function stop() { gone = true; document.removeEventListener('keydown', key); }

  if (good) page('ow-again', `${clothHtml({ slugs: slugs(), turned: over(), down: PLACES.flatMap((_, n) => (n > me.at ? [n] : [])) })}<h2>Your table is still laid</h2><p class="teach">${me.q.trim() ? `“${esc(me.q.trim())}” ` : ''}Your cards and your words are just as you left them.</p>`, 0.06, [['Go on', () => (me.at > 9 ? whole() : card(Math.max(0, me.at)))], ['Clear it and start again', begin, 'ghost']]);
  else begin();
  return stop;
}
