import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { LESSONS, SCORED, UNITS, buildPractice, canPractise, lessonById, metEls, type Ex, type Rng } from '../src/work/course';
import { FACTS } from '../src/work/facts';
import { KEY, KEYS, keySvg, keysMet, type Key } from '../src/work/keys';
import { subjects } from '../src/work/kit';
import { QUESTS, WORK_LESSONS, learnOf, openDay, workOf, type LearnState, type WorkState } from '../src/learn/state';
import { ROOMS, lessonsIn, roomNow, written } from '../src/work/rooms';
import { TITLES, noteHtml, roomHtml, roomListHtml, sceneHtml, titlesHtml, welcomeHtml } from '../src/work/temple';
import { growing, table } from '../src/work/practice';
import { roundFor } from '../src/work/round';
import { CLEAR } from '../src/work/seven';
import { ERA, SOURCES, keyFrom } from '../src/work/sources';
import { ELEMENT_ARTICLES, PRINCIPLE_ARTICLES } from '../src/guide/alchemy';
import { STAGE_GUIDES } from '../src/guide/alchemy-stages';
import { METALS as METAL_IDS } from '../src/alchemy';

const old = LESSONS.filter((l) => l.id.startsWith('w'));
const froms = LESSONS.flatMap((l) => [l.from, ...l.build(() => 0.5).map((x) => (x.t === 'teach' ? x.from : undefined))]).filter((f) => !!f);
const chapter = (c: string) => old.filter((l) => l.id.startsWith(`${c}-`));

describe('trust labels', () => {
  it('names the four ages', () => expect(ERA).toEqual({ ancient: 'Ancient', later: 'Later', modern: 'Modern', ours: 'Our idea' }));
  it('labels every old lesson', () => {
    expect(old).toHaveLength(38);
    for (const l of old) expect(l.from, l.id).toBeDefined();
  });
  it('names a real source for everything but our own ideas', () => {
    for (const f of froms) { if (f.era !== 'ours') expect(SOURCES[f.src!], f.note).toBeDefined(); if (f.more) expect(SOURCES[f.more], f.note).toBeDefined(); }
  });
  it('keeps each note short and plain', () => {
    for (const f of froms) { expect(f.note.length, f.note).toBeGreaterThanOrEqual(20); expect(f.note.length, f.note).toBeLessThanOrEqual(220); expect(f.note).not.toContain('—'); }
  });
  it('gives each chapter its age and source', () => {
    const want: [string, string, number][] = [['w1', 'ancient', 8], ['w2', 'ancient', 8], ['w3', 'later', 10], ['w4', 'ancient', 11], ['w5', 'ancient', 12], ['w6', 'later', 15]];
    const other: Record<string, [string, number]> = { 'w1-1': ['ancient', 19], 'w1-6': ['later', 9], 'w2-5': ['ancient', 33], 'w3-5': ['later', 10] };
    for (const [c, era, src] of want) for (const l of chapter(c)) expect([l.from!.era, l.from!.src], l.id).toEqual(other[l.id] ?? [era, src]);
  });
  it('says what the plan asks of chapters four to six', () => {
    for (const l of chapter('w4')) expect(l.from!.note, l.id).toContain('not always the same');
    for (const l of chapter('w5')) expect(l.from!.note, l.id).toMatch(/tarot cards beside the colours are our idea/i);
    for (const l of chapter('w6')) expect(l.from!.note, l.id).toMatch(/tarot cards beside the steps are our own idea/i);
    for (const l of chapter('w6')) expect(l.from!.note, l.id).toMatch(/1758.*in a person.*modern/);
  });
  it('gives a second source where one note leans on two', () => expect(old.filter((l) => l.from!.more).map((l) => [l.id, l.from!.more])).toEqual([['w1-1', 21], ['w3-5', 34]]));
  it('tells the learner what is old and newer, not what our reading covers', () => {
    for (const f of froms) expect(f.note).not.toMatch(/our source|does not cover|Library/i);
  });
  it('links every source out over https', () => {
    for (const [id, s] of Object.entries(SOURCES)) { expect(s.title, id).toBeTruthy(); expect(s.url, id).toMatch(/^https:\/\//); }
  });
});

const seeded = (seed: number): Rng => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const at = (id: string) => lessonById(id)!;
const ids = (...chapters: string[]) => chapters.flatMap((c) => UNITS.find((u) => u.id === c)!.lessons.map((l) => l.id));
const learner = (done: string[], known: Record<string, number> = {}) => ({ done: Object.fromEntries(done.map((id) => [id, 1])), known: Object.fromEntries(Object.entries(known).map(([k, b]) => [k, { b }])) }) as unknown as Parameters<typeof roundFor>[1];
const free = (xs: Ex[]) => xs.filter((x) => x.t === 'choice' && x.free);
const asked = (x: Ex) => (x.t === 'choice' ? `${x.ask}|${x.quote ?? ''}` : '');
const ALL = LESSONS.map((l) => l.id);

describe('a question from before', () => {
  it('opens a lesson once a chapter of an earlier room is finished', () => {
    for (const s of SEEDS) { const xs = roundFor(at('w3-2'), learner([...ids('w1', 'w2'), 'w3-1']), seeded(s)); expect(free(xs), `${s}`).toHaveLength(1); expect(xs[0], `${s}`).toMatchObject({ t: 'choice', free: true }); }
  });
  it('is not asked in a challenge, or before anything in an earlier room is finished', () => {
    const none: [string, string[]][] = [['w3-6', [...ids('w1', 'w2'), ...ids('w3').slice(0, -1)]], ['w1-2', ['w1-1']], ['w3-2', ['w3-1']], ['w3-2', [...ids('w1').slice(0, -1), 'w3-1']], ['w2-2', [...ids('w1'), 'w2-1']]];
    none.push(['h1-2', ['h1-1']], ['h2-8', [...ids('h1'), ...ids('h2').slice(0, -1)]], ['h2-1', ids('h1').slice(0, -1)]);
    for (const [id, done] of none) for (const s of SEEDS) expect(free(roundFor(at(id), learner(done), seeded(s))), `${id} ${done.length} ${s}`).toHaveLength(0);
  });
  it('asks one from the first room once its challenge is met', () => {
    for (const s of SEEDS) { const xs = roundFor(at('h2-1'), learner(ids('h1')), seeded(s)); expect(free(xs), `${s}`).toHaveLength(1); expect(xs[0], `${s}`).toMatchObject({ t: 'choice', free: true }); expect(at('h1-6').build(seeded(s)).every((x) => x.t === 'choice')).toBe(true); }
  });
  it('asks about what is known least', () => {
    const known = { 'el-fire': 5, 'el-air': 5, 'el-earth': 5, 'el-water': 1, 'el-spirit': 5, 'ql-hot': 5, 'ql-cold': 5, 'ql-wet': 5, 'ql-dry': 5 };
    for (const s of SEEDS) expect(roundFor(at('w3-2'), learner(['w2-6', 'w3-1'], known), seeded(s))[0], `${s}`).toMatchObject({ free: true, sp: 'water' });
  });
  it('never asks what today’s lesson asks', () => {
    for (const l of LESSONS) for (const s of SEEDS) { const [first, ...rest] = roundFor(l, learner(ALL), seeded(s)); if (first.t === 'choice' && first.free) expect(rest.map(asked), `${l.id} ${s}`).not.toContain(asked(first)); }
  });
  it('is not scored', () => {
    for (const l of LESSONS) for (const s of SEEDS) expect(roundFor(l, learner([...ALL, 'h2-8']), seeded(s)).filter(SCORED).length, `${l.id} ${s}`).toBe(l.build(seeded(s)).filter(SCORED).length);
  });
});

describe('saying it in the language', () => {
  const said = [1, 2, 3, 4, 5].map((n) => `w5-${n}`).concat([1, 2, 3, 4, 5, 6].map((n) => `w6-${n}`));
  it('has words for the eleven steps of chapters five and six', () => expect(LESSONS.filter((l) => l.words).map((l) => l.id)).toEqual(said));
  it('waits until the seven principles are learned', () => {
    for (const id of said) for (const s of SEEDS) expect(roundFor(at(id), learner(ids('w5', 'w6')), seeded(s)).filter((x) => x.t === 'teach' && x.from?.era === 'ours'), `${id} ${s}`).toHaveLength(0);
  });
  it('comes just before the last step, as our own idea, and leaves the lesson its label', () => {
    for (const id of said) for (const s of SEEDS) {
      const l = at(id), xs = roundFor(l, learner(['h2-8']), seeded(s)), x = xs[xs.length - 2];
      expect(x, `${id} ${s}`).toMatchObject({ t: 'teach', title: l.words![0], text: l.words![1], from: { era: 'ours' } });
      // the seven principles are an earlier room, so a question from their challenge comes first
      expect(free(xs)).toHaveLength(1); expect(xs).toHaveLength(l.build(seeded(s)).length + 2);
      expect(xs.find((y) => y.t === 'teach')).not.toBe(x);
    }
  });
  it('is short and plain, with no birds and nothing about a person in chapter five', () => {
    for (const id of said) { const words = at(id).words!.join(' '), xs = roundFor(at(id), learner(['h2-8']), seeded(1)), note = (xs[xs.length - 2] as Extract<Ex, { t: 'teach' }>).from!.note; expect(words.length, id).toBeLessThanOrEqual(160); expect(words + note, id).not.toContain('—'); expect(note.length).toBeLessThanOrEqual(220); if (id.startsWith('w5')) expect(words + note, id).not.toMatch(/\b(crow|raven|dove|swan|peacock|phoenix|bird|in us|in a person)\b/i); }
  });
});

// ---------- the fourteen lessons of the first two rooms ----------
const fresh = [...ids('h1'), ...ids('h2')], SIXTY = Array.from({ length: 60 }, (_, i) => i + 1);
const MET: Record<string, Key[]> = Object.fromEntries(KEYS.map((k, i) => [`h2-${i + 1}`, KEYS.slice(0, i)]).concat([['h2-8', KEYS]]));

describe('Hermes and Thoth, and the seven principles', () => {
  it('has six lessons and eight, and counts fifty-two', () => {
    expect(ids('h1')).toEqual(['h1-1', 'h1-2', 'h1-3', 'h1-4', 'h1-5', 'h1-6']); expect(ids('h2')).toHaveLength(8); expect(LESSONS).toHaveLength(52); expect(WORK_LESSONS).toBe(52);
    for (const id of fresh) expect(at(id).kind, id).toBe(['h1-6', 'h2-8'].includes(id) ? 'boss' : 'lesson');
  });
  it('makes each one sound, whatever the shuffle', () => {
    for (const id of fresh) for (const s of SIXTY) {
      const xs = at(id).build(seeded(s)), where = `${id} ${s}`, met = new Set<Key>(MET[id] ?? []);
      expect(xs.length, where).toBeGreaterThanOrEqual(10); expect(xs.length, where).toBeLessThanOrEqual(17); expect(JSON.stringify(xs), where).not.toContain('—');
      const qs = xs.filter(SCORED).map((x) => `${(x as { ask: string }).ask}|${'quote' in x ? x.quote : ''}|${JSON.stringify('art' in x ? x.art : '')}`); expect(new Set(qs).size, where).toBe(qs.length);
      for (const x of xs) {
        if (x.t === 'teach') { expect(x.from, `${where} ${x.title}`).toBeDefined(); if (x.key && x.key !== 'all') met.add(x.key); continue; }
        if (x.t === 'choice') {
          expect(x.opts[x.a], where).toBeTruthy(); expect(new Set(x.opts.map((o) => o.label)).size, `${where} ${x.ask}`).toBe(x.opts.length);
          if (x.ky) expect(met.has(x.ky), `${where} ${x.ask}`).toBe(true);
          for (const o of x.opts) if (o.ky) expect(met.has(o.ky), `${where} ${x.ask}`).toBe(true);
          // the picture above must not be the answer
          if (x.opts.some((o) => o.ky)) expect(x.art, where).toEqual({ none: true });
          // an answer that names one principle is that principle, and a scene is one of its own
          const named = KEYS.find((k) => KEY[k].name === x.opts[x.a].label); if (named) { expect(x.ky, where).toBe(named); if (x.quote) expect(KEY[named].scenes, where).toContain(x.quote); }
        }
        if (x.t === 'pairs') for (const p of x.pairs) expect(KEY[p.el as Key].does, where).toBe(p.r);
      }
    }
  });
  it('never shows the four elements in place of a picture', () => {
    for (const id of fresh) for (const x of at(id).build(seeded(1))) { if (x.t === 'choice') expect(!!x.art || !!x.quote, `${id} ${x.ask}`).toBe(true); if (x.t === 'teach') expect(!!x.key || !!x.still || !!x.cards || !!x.mt, `${id} ${x.title}`).toBe(true); }
  });
  it('meets one principle in each of the first seven lessons', () => {
    KEYS.forEach((k, i) => { const keys = at(`h2-${i + 1}`).build(seeded(3)).flatMap((x) => (x.t === 'teach' && x.key && x.key !== 'all' ? [x.key] : [])); expect(new Set(keys), `h2-${i + 1}`).toEqual(new Set([k])); });
    expect(keysMet({})).toEqual([]); expect(keysMet({ 'h2-1': 1, 'h2-2': 1 })).toEqual(['mentalism', 'correspondence']);
  });
  it('asks all seven, and matches four, in the last', () => {
    for (const s of SIXTY) { const xs = at('h2-8').build(seeded(s)); expect(new Set(xs.flatMap((x) => (x.t === 'choice' && x.quote && x.ky ? [x.ky] : []))).size, `${s}`).toBe(7); expect(xs.filter((x) => x.t === 'pairs')).toHaveLength(1); }
  });
  it('keeps the book’s own lines, and a drawing for each', () => {
    expect(KEYS.map((k) => KEY[k].says)).toEqual(['THE ALL is MIND; The Universe is Mental.', 'As above, so below; as below, so above.', 'Nothing rests; everything moves; everything vibrates.', 'Everything is Dual; everything has poles', 'Everything flows, out and in; everything has its tides', 'Every Cause has its Effect; every Effect has its Cause', 'Gender is in everything']);
    for (const k of KEYS) { expect(KEY[k].scenes.length, k).toBeGreaterThanOrEqual(3); expect(JSON.stringify(at(`h2-${KEYS.indexOf(k) + 1}`).build(seeded(1))), k).toContain(KEY[k].says); }
    expect(new Set(KEYS.map((k) => keySvg(k))).size).toBe(7); expect(keySvg('rhythm', true)).not.toBe(keySvg('rhythm'));
  });
  it('names the book’s own two words for Gender once, and never ties a side to men or women', () => {
    const people = /\b(man|men|woman|women|male|female|boy|girl)\b/i, words = /\b(masculine|feminine)\b/i;
    for (const s of SIXTY) {
      const xs = at('h2-7').build(seeded(s)); expect(JSON.stringify(xs)).not.toMatch(people);
      const said = xs.filter((x) => words.test(JSON.stringify(x))); expect(said).toHaveLength(1); expect(said[0]).toMatchObject({ t: 'teach', title: 'Gender' }); expect((said[0] as { text: string }).text).toContain('calls the two sides masculine and feminine');
    }
    expect(JSON.stringify(KEY.gender)).not.toMatch(words); for (const id of ids('h2')) for (const x of at(id).build(seeded(2))) { expect(JSON.stringify(x)).not.toMatch(people); if (x.t === 'choice') expect(JSON.stringify(x)).not.toMatch(words); }
  });
  it('says each principle in plain words, and teaches those words before it asks for them', () => {
    expect([KEY.mentalism.does, KEY.correspondence.does, KEY.cause.does]).toEqual(['Everything begins in mind', 'The same patterns, great and small', 'Nothing happens without a cause']);
    KEYS.forEach((k, i) => { const xs = at(`h2-${i + 1}`).build(seeded(4)), low = KEY[k].does.toLowerCase(), t = xs.findIndex((x) => x.t === 'teach' && x.key === k && x.text.toLowerCase().includes(low)), a = xs.findIndex((x) => x.t === 'choice' && x.opts[x.a].label === KEY[k].does); expect(t, k).toBeGreaterThanOrEqual(0); expect(t, k).toBeLessThan(a); });
  });
  it('never offers a principle that a scene could also be taken for', () => {
    const never: [string, Key[]][] = [['tide', ['cause', 'gender', 'polarity']], ['bell', ['gender', 'cause']], ['breathe', ['cause', 'gender', 'polarity']], ['Winter', ['cause', 'polarity']], ['dial', ['cause', 'rhythm']]];
    for (const k of KEYS) { expect(CLEAR[k], k).toHaveLength(KEY[k].scenes.length); for (const c of CLEAR[k]) { expect(c, k).not.toContain(k); expect(c.length, k).toBeGreaterThan(1); } }
    for (const [word, not] of never) { const k = KEYS.find((x) => KEY[x].scenes.some((s) => s.includes(word)))!, i = KEY[k].scenes.findIndex((s) => s.includes(word)); for (const n of not) expect(CLEAR[k][i], word).not.toContain(n); }
    // and the same in every question that could come up, in the lessons and in practice
    const every = SIXTY.flatMap((s) => [...ids('h2').flatMap((id) => at(id).build(seeded(s))), ...buildPractice(Object.fromEntries(fresh.map((id) => [id, 1])), {}, seeded(s))]); let n = 0;
    for (const x of every) if (x.t === 'choice' && x.ask === 'Which of the seven principles fits best?') { n++; const i = KEY[x.ky!].scenes.indexOf(x.quote!), wrong = x.opts.filter((_, j) => j !== x.a); expect(i).toBeGreaterThanOrEqual(0); expect(wrong.length, x.quote).toBeGreaterThan(1); for (const o of wrong) expect(CLEAR[x.ky!][i], x.quote).toContain(o.ky); }
    expect(n).toBeGreaterThan(300); expect(JSON.stringify(every)).not.toMatch(/is at work\?/);
  });
  it('calls an everyday picture our own idea, except the tides, which are the book’s', () => {
    const label = (id: string, title: string) => at(id).build(seeded(1)).find((x) => x.t === 'teach' && x.title === title) as Extract<Ex, { t: 'teach' }>;
    for (const [id, t] of [['h2-1', 'A drawing before a house'], ['h2-2', 'A map and a land'], ['h2-2', 'A leaf and a river'], ['h2-3', 'A plucked string'], ['h2-4', 'What it is good for'], ['h2-5', 'Your own breath'], ['h2-6', 'A row of stones'], ['h2-7', 'Lamp and oil'], ['h2-7', 'Seed and soil'], ['h2-7', 'Speaking and listening']]) expect(label(id, t).from!.era, t).toBe('ours');
    expect(label('h2-5', 'The tides').from).toMatchObject({ era: 'modern', note: expect.stringContaining('tides as an example itself') });
    expect(label('h2-1', 'Mentalism').text).toContain('one great mind'); expect(label('h2-1', 'A drawing before a house').text).toContain('first a thought, then a thing');
  });
  it('keeps apart what is ancient, what came later, and what a card’s maker said', () => {
    const h = at('h1-5').build(seeded(1)).filter((x) => x.t === 'teach'), era = (w: RegExp) => h.filter((x) => w.test(x.text)).map((x) => x.from!.era);
    expect(era(/quickest planet/)).toEqual(['ancient']); expect(era(/quicksilver/)).toEqual(['later']); expect(era(/Waite wrote/)).toEqual(['modern']); expect(era(/We use them to remember/)).toEqual(['ours']);
    for (const s of SIXTY) for (const x of at('h1-6').build(seeded(s))) if (x.t === 'choice') { const o = x.opts.map((y) => y.label); expect(o.includes('Hermes') && o.includes('Mercury'), x.ask).toBe(false); }
    for (const s of SIXTY) expect(JSON.stringify(at('h2-2').build(seeded(s)))).not.toContain('Neither of the two');
  });
  it('keeps what is known of each principle', () => expect(subjects({ t: 'choice', ask: '', opts: [], a: 0, why: '', ky: 'rhythm' })).toEqual(['ky-rhythm']));
});

describe('old words, mended', () => {
  it('calls the three of alchemy the Three Essentials', () => {
    expect(JSON.stringify([UNITS, FACTS, LESSONS.map((l) => [1, 2, 3].map((s) => l.build(seeded(s))))])).not.toMatch(/three principles/i);
    // and in what the pages themselves say; comments may keep the old name
    const dir = resolve(import.meta.dirname, '../src/work'); for (const f of readdirSync(dir).filter((x) => x.endsWith('.ts'))) for (const line of readFileSync(resolve(dir, f), 'utf8').split('\n')) if (!/^\s*\/[/*]/.test(line)) expect(line.replace(/\/\*\*.*?\*\//g, ''), f).not.toMatch(/three principles/i);
  });
  it('tells of the later writers before it asks what only they said', () => {
    const xs = at('w1-6').build(seeded(1)), i = xs.findIndex((x) => x.t === 'teach' && x.title === 'Later writers'); expect(xs[i]).toMatchObject({ text: 'Later writers saw it another way. For them a fifth was hidden in each of the four, and could be drawn out.', from: { era: 'later', src: 9, more: 30 } });
    expect(i).toBeGreaterThan(0); expect(i).toBeLessThan(xs.findIndex((x) => x.t === 'tap')); expect(i).toBeLessThan(xs.findIndex((x) => x.t === 'choice' && /no quarter/.test(x.ask)));
    expect(UNITS.find((u) => u.id === 'w1')!.line).not.toMatch(/joins them/);
  });
  it('says what a careful reader could check, in the language of the Work', () => {
    expect(at('w5-2').words![1]).toContain('the dark end of the scale'); expect(at('w5-4').words!.join(' ')).not.toMatch(/\bred\b/i); expect(at('w6-2').words![1]).toMatch(/loses enough heat/);
    const x = at('w4-4').build(seeded(1)).find((y) => y.t === 'teach' && y.title === 'One name, three things') as Extract<Ex, { t: 'teach' }>; expect(x.text).not.toMatch(/all of them/); expect(x.from!.era).toBe('later');
  });
  it('says only that Spirit is in all four, and that the Tablet’s words are an English copy’s', () => {
    for (const f of ['course', 'main']) expect(readFileSync(resolve(import.meta.dirname, `../src/work/${f}.ts`), 'utf8')).not.toMatch(/holds them together/);
    expect(JSON.stringify(at('w1-6').build(seeded(1)))).toContain('Spirit is found in all four'); const x = at('h2-2').build(seeded(1)).find((y) => y.t === 'teach' && /before/.test(y.title)) as Extract<Ex, { t: 'teach' }>; expect(x.text).toContain('old English copy'); expect(x.text.length).toBeLessThan(270);
    expect(at('h1-2').about).toContain('what he did on his first day'); for (const id of ['h1-5', 'h1-6']) expect(JSON.stringify(at(id).build(seeded(1)))).toContain('Which Roman god did people match with Hermes?');
  });
  it('claims nowhere that the fifth joins the four, as no source says it', () => {
    for (const f of ['hermetics.html', 'src/deck/elements.ts', 'src/work/main.ts', 'src/work/course.ts', 'src/work/temple.ts', 'src/work/sources.ts', 'src/guide/alchemy.ts']) expect(readFileSync(resolve(import.meta.dirname, '..', f), 'utf8'), f).not.toMatch(/(joins|holds|joining) the (other )?four|fifth[^.]{0,60}joins them/i);
  });
  it('no longer calls the wheel the learner’s own map', () => expect(JSON.stringify(at('w1-1').build(seeded(1)))).not.toMatch(/your wheel/i));
});

describe('practice with the principles', () => {
  const tally = (...done: string[]) => Object.fromEntries(done.map((id) => [id, 1])), ky = (xs: Ex[]) => xs.filter((x) => x.t === 'choice' && x.ky);
  it('opens after either the elements’ third lesson or the last of the principles', () => {
    expect(canPractise({})).toBe(false); expect(canPractise(tally('h2-7'))).toBe(false); expect(canPractise(tally('h2-8'))).toBe(true); expect(canPractise(tally('w1-3'))).toBe(true);
  });
  it('is all on the principles until the elements are begun', () => {
    for (const s of SIXTY) { const xs = buildPractice(tally(...fresh), { 'ky-rhythm': { b: 0 }, ...Object.fromEntries(KEYS.filter((k) => k !== 'rhythm').map((k) => [`ky-${k}`, { b: 4 }])) }, seeded(s)); expect(ky(xs), `${s}`).toHaveLength(8); expect(xs).toHaveLength(8); expect(xs.filter((x) => x.t === 'choice' && x.ky === 'rhythm').length, `${s}`).toBe(2); expect(new Set(xs.map((x) => JSON.stringify([asked(x), x.t === 'choice' && x.art]))).size, `${s}`).toBe(8); }
  });
  it('gives two of the eight to the weakest principles after that', () => {
    const known = Object.fromEntries(KEYS.map((k) => [`ky-${k}`, { b: k === 'cause' || k === 'polarity' ? 1 : 5 }]));
    for (const w of [['w1-1', 'w1-2', 'w1-3'], ids('w1', 'w2', 'w3', 'w4'), ids('w1', 'w2', 'w3', 'w4', 'w5', 'w6')]) for (const s of SIXTY) { const xs = buildPractice(tally(...fresh, ...w), known, seeded(s)); expect(xs).toHaveLength(8); expect(ky(xs).map((x) => (x as { ky: Key }).ky).sort(), `${w.length} ${s}`).toEqual(['cause', 'polarity']); }
  });
  it('gives none to someone who has not learned them', () => { for (const s of SIXTY) expect(ky(buildPractice(tally(...old.map((l) => l.id)), {}, seeded(s)))).toHaveLength(0); });
  it('lists as ready to grow only what that very round asks about', () => {
    const order = LESSONS.map((l) => l.id), upTo = (id: string) => tally(...order.slice(0, order.indexOf(id) + 1));
    for (const id of ['h2-8', 'w1-2', 'w1-3', 'w3-6', 'w4-6', 'w5-6', 'w6-7']) {
      let listed = 0;
      for (let s = 1; s <= 200; s++) {
        const r = seeded(s * 977), done = upTo(id), known = Object.fromEntries(['el-fire', 'el-air', 'el-water', 'el-earth', 'el-spirit', 'ky-rhythm', 'ky-gender', 'mt-tin', 'mt-gold', 'st-red', 'op-calcination', 'pr-salt'].map((k) => [k, { b: Math.floor(r() * 7) }]));
        const round = buildPractice(done, known, r), heard = new Set(round.flatMap(subjects)), list = growing(round, known), b = (k: string) => known[k]?.b ?? 0; listed += list.length;
        for (const k of list) { expect(heard.has(k), `${id} ${s} ${k}`).toBe(true); expect(b(k), `${id} ${s} ${k}`).toBeLessThan(5); if (k.startsWith('el-')) expect(metEls(done), `${id} ${s}`).toContain(k.slice(3)); }
        // four at most, each once, the least known first, and nothing less known left out
        expect(new Set(list).size).toBe(list.length); expect(list.length).toBe(Math.min(4, [...heard].filter((k) => b(k) < 5).length)); expect(list.map(b)).toEqual(list.map(b).sort((x, y) => x - y));
        if (list.length === 4) for (const k of heard) if (!list.includes(k)) expect(b(k), `${id} ${s} ${k}`).toBeGreaterThanOrEqual(b(list[3]));
      }
      expect(listed, id).toBeGreaterThan(200);
    }
    expect(growing([], {})).toEqual([]); expect(growing([{ t: 'teach', title: '', text: '' } as Ex], {})).toEqual([]);
  });
  it('plays the round that was shown, and builds a new one after it', () => {
    let n = 0; const build = (): Ex[] => [{ t: 'teach', title: `${++n}`, text: '' } as Ex], t = table(build);
    const one = t.show(); expect(t.take()).toBe(one); const two = t.take(); expect(two).not.toBe(one); expect(n).toBe(2);
    // the page drawn again shows a new round, and that is the one played
    t.show(); const last = t.show(); expect(t.take()).toBe(last);
    // a page left behind leaves no round waiting
    const old = t.show(); t.clear(); expect(t.take()).not.toBe(old);
  });
});

describe('the temple: the page', () => {
  const every = LESSONS.map((x) => x.id), olds = every.filter((id) => id.startsWith('w'));
  const learner = (ids: string[], more: Partial<WorkState> = {}): LearnState => openDay(learnOf({ learn: { xp: 0, done: {}, cards: {}, units: [], work: { xp: 0, done: Object.fromEntries(ids.map((id) => [id, { n: 1, best: 1 }])), known: {}, units: [], ...more } } } as never), '2027-01-02', 'work');
  const room = (id: string) => ROOMS.find((r) => r.id === id)!, starts = (html: string) => [...html.matchAll(/data-start="([^"]+)"/g)].map((m) => m[1]);
  it('shows every lesson of a written room, and nothing that joins them', () => {
    for (const r of ROOMS.filter(written)) for (const l of [learner([]), learner(every.slice(0, 9)), learner(every)]) { const html = roomHtml(r, l); expect([...html.matchAll(/data-lesson="([^"]+)"/g)].map((m) => m[1])).toEqual(lessonsIn(r).map((x) => x.id)); expect(html).not.toMatch(/k-way|<svg|<path|undefined|NaN|—/); expect(html).toContain(`Room ${r.n} of 11`); }
    expect(ROOMS.filter((r) => !written(r)).map((r) => r.id)).toEqual(['below', 'vault', 'pillars', 'roof']);
  });
  it('has one button that says what to do next', () => {
    expect(roomHtml(room('gate'), learner([]))).toMatch(/data-start="h1-1">Begin</); expect(roomHtml(room('gate'), learner(every.slice(0, 3)))).toMatch(/data-start="h1-4">Continue</);
    const gate = roomHtml(room('gate'), learner(every.slice(0, 6))); expect(gate).toMatch(/href="#r=hall">Through the next door</); expect(starts(gate)).toEqual([]);
    // the Workshop Below is not built, so the door of the Black Chamber leads past it
    expect(roomHtml(room('black'), learner(every.slice(0, every.indexOf('w5-6') + 1)))).toContain('href="#r=star"');
    const last = roomHtml(room('star'), learner(every)); expect(last).toContain('data-act="practice"'); expect(last).toContain('not built yet'); expect(last).not.toContain('Through the next door');
  });
  it('says what is locked and why', () => {
    const l = learner(every.slice(0, 3)), court = roomHtml(room('court'), l); expect(court).toContain('This room is locked. You are in The Gate now; The Hall of Seven Principles comes next.'); expect(court).toMatch(/href="#work">Go to The Gate</); expect(starts(court)).toEqual([]);
    expect(roomHtml(room('gate'), l)).toContain('Finish “The Emerald Tablet” first'); expect(sceneHtml(room('court'), l)).toContain('sc-in shut'); expect(sceneHtml(room('gate'), l)).not.toContain('shut');
  });
  it('sends someone at a shut room to where the line under the button says', () => {
    const l = learner(every.slice(0, 3)), hall = roomHtml(room('hall'), l); expect(hall).toContain('Finish The Gate first.'); expect(hall).toMatch(/href="#work">Go to The Gate</);
    expect(roomHtml(room('treasury'), l)).toContain('You are in The Gate now; this one opens after The Fire Room.');
    // someone from before the temple, ahead of a room they have not been in: the button leads to what opens it, not to where they are
    const old = roomHtml(room('hall'), learner(olds.slice(0, 10), { open: ['w2-4'] })); expect(old).toMatch(/href="#r=gate">Go to The Gate</); expect(old).toContain('Finish The Gate first.');
  });
  it('has a picture of its own for the Black Chamber, with no signs over it', () => { expect(room('black').still).toBe('black'); const html = sceneHtml(room('black'), learner(every)); expect(html).toContain('temple/black-s.webp'); expect(html).toContain('class="glow"'); expect(html).not.toContain('sc-cut'); });
  it('offers the way back to where someone was, from a room they have gone back to finish', () => {
    const l = learner([...every.slice(0, 14), ...olds.slice(0, 10)], { at: 'h2-8' }); expect(roomHtml(room('hall'), l)).toMatch(/href="#r=court">Through the next door/); expect(starts(roomHtml(room('hall'), l))).toEqual([]);
    expect(starts(roomHtml(room('gate'), l))).toEqual(['w2-4']); expect(roomNow(workOf(l)).id).toBe('court'); expect(roomNow(workOf(learner(every))).id).toBe('star');
  });
  it('lists eleven names under three headings, with nothing between them', () => {
    const html = roomListHtml(learner(every.slice(0, 7)), 'hall'), text = html.replace(/<[^>]+>/g, '|'); let from = 0; for (const r of ROOMS) { const i = text.indexOf(`|${r.name}|`, from); expect(i, r.name).toBeGreaterThan(-1); from = i; }
    expect(html).not.toMatch(/<svg|<path/); expect([...html.matchAll(/<h3>(\w+)/g)].map((m) => m[1])).toEqual(['Neophyte', 'Adept', 'Master']);
    expect([...html.matchAll(/Not built yet/g)]).toHaveLength(4); expect([...html.matchAll(/>Here</g)]).toHaveLength(1); expect([...html.matchAll(/aria-label="Finished"/g)]).toHaveLength(1); expect([...html.matchAll(/aria-label="Locked"/g)]).toHaveLength(5);
    for (const r of ROOMS) expect(html.includes(`href="#r=${r.id}"`)).toBe(written(r)); for (const t of ['practice', 'elements', 'rewards']) expect(html).toContain(`href="#${t}"`);
  });
  it('greets someone who learned here before, once', () => {
    const note = (ids: string[], more: Partial<WorkState> = {}) => noteHtml(workOf(learner(ids, more)));
    expect(starts(note(olds.slice(0, 10)))).toEqual(['h1-1', 'w2-4']); expect(starts(note(olds))).toEqual(['h1-1']); expect(note([])).toBe('');
    expect(note(olds.slice(0, 10))).toContain('Your finished lessons are safe. Two new rooms now come first. Your level and points stay; the old titles are now three: Neophyte, Adept and Master.'); expect(welcomeHtml()).toContain('nothing here to mix or heat at home');
  });
  it('marks the title someone has, and no other', () => { for (const [t] of TITLES) { const html = titlesHtml(t); expect([...html.matchAll(/class="now"/g)]).toHaveLength(1); expect(html).toContain(`data-level="${t}" class="now"`); } });
  it('carves signs that are all there', () => { for (const r of ROOMS.filter((x) => x.still === 'wall' && written(x))) { const html = sceneHtml(r, learner(every)); expect(html).toContain('sc-cut'); expect(html).not.toMatch(/undefined|NaN|d=""/); } });
});

describe('the new names', () => {
  const root = resolve(import.meta.dirname, '..'), page = (f: string) => readFileSync(resolve(root, f), 'utf8');
  const files = (d: string): string[] => readdirSync(resolve(root, d), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${d}/${f.name}`) : [`${d}/${f.name}`]));
  const pages = [...readdirSync(root), ...readdirSync(resolve(root, 'quantum')).map((f) => `quantum/${f}`)].filter((f) => f.endsWith('.html'));
  const MOVED: [string, string][] = [['alchemy.html', 'hermetics.html'], ['work.html', 'hermetics-temple.html']];
  it('sends the two old pages on, with whatever follows # and ?, and nothing else in them', () => {
    for (const [old, now] of MOVED) {
      const html = page(old); expect(html).toContain(`<script>location.replace('${now}' + location.search + location.hash)</script>`);
      expect(html).toContain(`<a href="${now}">`); expect(html).toContain('<meta name="robots" content="noindex" />'); expect(html).toMatch(/<title>.+<\/title>/);
      expect(html.match(/<script/g)).toHaveLength(1); expect(html).not.toMatch(/src=/); expect(html.indexOf('background:')).toBeLessThan(html.indexOf('<script>'));   // dark before it leaves
    }
  });
  it('links to neither old page from anywhere', () => {
    for (const f of [...files('src'), ...pages, 'public/manifest.webmanifest', 'vercel.json']) expect(page(f), f).not.toMatch(/(?<![\w-])(alchemy|work)\.html/);
    // a door on Home is given its page by name, so none can be made from its id
    expect(page('src/grand.ts')).not.toContain('${id}.html'); expect(page('src/grand.ts')).toContain('href="${name.toLowerCase()}.html"'); expect(page('src/grand.ts')).toContain("'Hermetics', 'Alchemy, told by Hermes'");
  });
  it('builds both new pages, and keeps them and the old two for offline', () => {
    const config = page('vite.config.ts'), sw = page('public/sw.js').match(/const PAGES = \[[^\]]*\]/)![0];
    for (const f of MOVED.flat()) { expect(config).toContain(`'${f}'`); expect(sw).toContain(`'${f}'`); }
  });
  it('is called Hermetics in the menu, on Home and in the quests, and can still be found as alchemy', () => {
    expect(page('src/pages.ts')).toContain("title: 'Hermetics', line: 'Alchemy, told by Hermes', href: 'hermetics.html'"); expect(QUESTS.find((q) => q.id === 'work-lit')!.name).toBe('Finish a new Hermetics lesson');
    for (const f of ['hermetics.html', 'hermetics-temple.html']) { expect(page(f).match(/name="description" content="([^"]*)"/)![1]).toMatch(/alchemy/i); expect(page(f)).toContain('<title>Hermetics'); }
  });
  it('gives each principle a tile on the front page, at an address nothing else there has', () => {
    const taken = [...ELEMENT_ARTICLES, ...PRINCIPLE_ARTICLES, ...STAGE_GUIDES].map((a) => a.id).concat(Object.values(METAL_IDS).map((m) => m.id), ['fire', 'water', 'air', 'earth', 'aether', 'spirit-mercury']);
    expect(KEYS).toHaveLength(7); for (const k of KEYS) expect(taken).not.toContain(k);
    expect(page('hermetics.html')).toContain('class="tiles keys"'); expect(page('src/deck/elements.ts')).toMatch(/KEY_PAGES: Door\[\] = KEYS\.map/); expect(page('src/deck/elements.ts')).toContain("$('.keys').innerHTML = KEY_PAGES.map");
  });
  it('labels a principle on the front page as its own lesson does', () => {
    KEYS.forEach((k, i) => {
      const told = lessonById(`h2-${i + 1}`)!.build(() => 0.5).flatMap((x) => (x.t === 'teach' ? [x] : [])), line = told.find((x) => x.text.includes(KEY[k].says))!;
      expect(keyFrom(k).line, k).toEqual(line.from); expect(keyFrom(k).line.era).toBe('modern'); expect(keyFrom(k).line.note).toContain('1908');
      expect(told.map((x) => x.from)).toContainEqual(keyFrom(k).scene);
    });
  });
});
