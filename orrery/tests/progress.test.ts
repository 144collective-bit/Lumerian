import { describe, it, expect, beforeEach } from 'vitest';

// a small stand-in for the browser's storage
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;

const { loadProgress, markSeen, recordLesson, logAnswer, elementsWorked, hasProgress } = await import('../src/progress');
const { lessonOpen, lessonCheck, alchemyAct } = await import('../src/guide/alchemy-view');
const { LESSON_ARTICLES, LESSON_CHECKS } = await import('../src/guide/alchemy');
const { GUIDE, resolve } = await import('../src/guide/index');
const { mapRef, LESSON_ORDER } = await import('../src/guide');
const { streak, save, practised } = await import('../src/progress');
const { allCards, dueToday, grade, deckStats, NEW_PER_DAY } = await import('../src/flashcards');
const { owed, saveRemind } = await import('../src/remind');
const { MAKERS, recapHtml } = await import('../src/guide/alchemy-view');
const { tally, weakest } = await import('../src/progress');
const { TOPICS, MAKER_TOPIC, LABEL_TOPIC } = await import('../src/topics');

beforeEach(() => mem.clear());

describe('progress', () => {
  it('remembers what was read, once', () => {
    markSeen('alchemy/elements/fire'); markSeen('alchemy/elements/fire');
    expect(loadProgress().seen).toEqual(['alchemy/elements/fire']);
    expect(hasProgress()).toBe(true);
  });
  it('passes a lesson with two of three, and keeps the best score', () => {
    recordLesson('elements', 1);
    expect(loadProgress().lessons.elements).toEqual({ best: 1, done: false });
    recordLesson('elements', 3); recordLesson('elements', 0);
    expect(loadProgress().lessons.elements).toEqual({ best: 3, done: true });
  });
  it('counts the elements worked in the last 30 days', () => {
    logAnswer('2026-12-01', { e: 'Fire', q: 'q', a: 'something' });
    logAnswer('2026-12-03', { e: 'Water', q: 'q', a: 'more' });
    logAnswer('2026-10-01', { e: 'Earth', q: 'q', a: 'too old' });
    logAnswer('2026-12-04', { e: 'Air', q: 'q', a: '   ' });   // blank answers are not kept
    expect(elementsWorked('2026-12-06')).toEqual({ Fire: 1, Air: 0, Water: 1, Earth: 0 });
    expect(Object.keys(loadProgress().log)).not.toContain('2026-12-04');
  });
});

describe('the lessons', () => {
  it('are in the guide in order, each with a check of three', () => {
    expect(GUIDE.alchemy[0].id).toBe('lessons');
    expect(GUIDE.alchemy[0].nodes.filter((n) => n.kind === 'lesson').map((n) => n.id)).toEqual(LESSON_ORDER);
    expect(GUIDE.alchemy[0].nodes[GUIDE.alchemy[0].nodes.length - 1].id).toBe('recap');
    expect(LESSON_ORDER).toHaveLength(10);
    for (const a of LESSON_ARTICLES) { expect(LESSON_CHECKS[a.id]).toHaveLength(3); for (const p of a.see ?? []) expect(resolve(p), p).toBeTruthy(); }
  });
  it('open one after another', () => {
    expect(lessonOpen('elements')).toBe(true);
    expect(lessonOpen('signs')).toBe(false);
    expect(lessonCheck('signs')).toContain('🔒');
    recordLesson('elements', 2);
    expect(lessonOpen('signs')).toBe(true);
  });
  it('records a score when the third question is done', () => {
    const host = { dataset: { id: 'elements' }, innerHTML: '', querySelector: () => null };
    const root = { querySelector: () => host } as unknown as HTMLElement;
    lessonCheck('elements');
    for (let i = 0; i < 3; i++) { alchemyAct(root, 'les:a0', new Date()); alchemyAct(root, 'les:next', new Date()); }
    expect(loadProgress().lessons.elements).toBeTruthy();
    expect(host.innerHTML).toMatch(/of 3 right/);
  });
});

describe('the map from any page', () => {
  const node = (path: string) => { const r = resolve(path)!; return mapRef(r.book, r.section.id, r.node); };
  it('places planets, signs, elements, metals and cards', () => {
    expect(node('astrology/planets/mars')).toBe('p-mars');
    expect(node('astrology/planets/uranus')).toBeNull();
    expect(node('astrology/signs/cancer')).toBe('s-3');
    expect(node('astrology/elements/water')).toBe('e-Water');
    expect(node('alchemy/elements/fire')).toBe('e-Fire');
    expect(node('alchemy/metals/lead')).toBe('p-saturn');
    expect(node('tarot/majors/major-04')).toBe('s-0');   // the Emperor, Aries
    expect(node('tarot/majors/major-16')).toBe('p-mars'); // the Tower
    expect(node('tarot/majors/major-12')).toBe('e-Water');
    expect(node('tarot/cups/cups-03')).toBe('e-Water');
  });
});

describe('the streak', () => {
  const on = (...days: string[]) => { const p = loadProgress(); for (const d of days) practised(p, d); save(p); };
  it('counts days in a row, and today still to come does not break it', () => {
    on('2026-12-03', '2026-12-04', '2026-12-05');
    expect(streak('2026-12-06')).toEqual({ count: 3, today: false, rests: 0 });
    on('2026-12-06');
    expect(streak('2026-12-06')).toEqual({ count: 4, today: true, rests: 0 });
  });
  it('forgives one missed day a week, not two in a row', () => {
    on('2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05');
    expect(streak('2026-12-05')).toMatchObject({ count: 4, rests: 1 });
    mem.clear(); on('2026-12-01', '2026-12-04', '2026-12-05');
    expect(streak('2026-12-05').count).toBe(2);
  });
  it('allows a second rest only a week after the first', () => {
    on('2026-11-20', '2026-11-22', '2026-11-23', '2026-11-25', '2026-11-26');
    expect(streak('2026-11-26')).toMatchObject({ count: 4, rests: 1 });   // the miss on the 21st is within a week of the 24th's, so the 20th is not counted
    mem.clear(); on('2026-11-14', '2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22', '2026-11-24');
    expect(streak('2026-11-24')).toMatchObject({ count: 9, rests: 2 });
  });
  it('is kept by a lesson check, a log answer and flashcards', () => {
    logAnswer('2026-12-06', { e: 'Fire', q: 'q', a: 'yes' });
    expect(loadProgress().days).toEqual(['2026-12-06']);
    grade('e-fire.1', 'good', '2026-12-07');
    expect(loadProgress().days).toEqual(['2026-12-06', '2026-12-07']);
  });
});

describe('flashcards', () => {
  it('are chains of five, four cards each, then the 36 decans', () => {
    const cards = allCards();
    expect(cards).toHaveLength(100);
    const two = cards.find((c) => c.id === 'd-wands-02')!;
    expect(two.chain.map((l) => l.is)).toEqual(['2 of Wands', expect.stringMatching(/Mars in .*Aries/)]);
    expect(cards[64].id).toBe('d-wands-02');                       // Aries first
    expect(cards[cards.length - 1].id).toBe('d-cups-10');                     // Pisces last
    expect(new Set(cards.map((c) => c.id)).size).toBe(100);
    const leo = cards.filter((c) => c.id.startsWith('s-4.'));
    expect(leo[0].chain.map((l) => l.is.replace(/^\S+ /, ''))).toEqual(['Leo', 'Fire', 'Strength', 'Sun', 'Gold']);
    expect(leo.map((c) => c.step)).toEqual([1, 2, 3, 4]);
    expect(cards[0].chain.map((l) => l.label)).toEqual(['Element', 'Qualities', 'Suit', 'Court rank', 'Elemental trump']);
  });
  it('introduce eight new a day and space the ones you know', () => {
    const day = '2026-12-06';
    expect(dueToday(day)).toHaveLength(NEW_PER_DAY);
    grade('e-fire.1', 'good', day);           // box 1: back tomorrow
    grade('e-fire.2', 'again', day);          // box 0: still due today
    grade('e-fire.3', 'easy', day);           // box 2: three days
    const ids = dueToday(day).map((c) => c.id);
    expect(ids).toContain('e-fire.2'); expect(ids).not.toContain('e-fire.1');
    expect(ids).toHaveLength(NEW_PER_DAY - 2);   // three seen today count against the eight, one of them due again
    expect(dueToday('2026-12-07').map((c) => c.id)).toContain('e-fire.1');
    expect(loadProgress().cards['e-fire.3']).toEqual({ b: 2, d: '2026-12-09', f: day });
    expect(deckStats()).toEqual({ learned: 0, seen: 3, total: 100 });
  });
});

describe('the practice reminder', () => {
  it('is owed after its time, once, and only if nothing was practised', () => {
    const at7 = new Date('2026-12-06T19:05:00'), at6 = new Date('2026-12-06T18:00:00');
    saveRemind({ on: true, at: '19:00', last: '' });
    expect(owed(at7)).toBe(true);
    expect(owed(at6)).toBe(false);
    expect(owed(at7, undefined, true)).toBe(false);
    saveRemind({ on: true, at: '19:00', last: '2026-12-06' });
    expect(owed(at7)).toBe(false);
    saveRemind({ on: false, at: '19:00', last: '' });
    expect(owed(at7)).toBe(false);
  });
});

describe('the new quiz questions', () => {
  it('are well formed', () => {
    for (let k = 0; k < 40; k++) for (const m of [9, 10, 11, 12]) {
      const q = MAKERS[m]();
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options[q.right]).toBeTruthy();
    }
  });
});

describe('weak links and the recap', () => {
  it('tallies answers by topic and finds the weakest', () => {
    for (const r of [true, false, false]) tally('decan', r);
    for (const r of [true, true, false, true]) tally('metal', r);          // 75%
    for (const r of [true, true, true, true, true]) tally('suit', r);      // strong
    tally('ruler', false);                                                  // too few answers yet
    expect(weakest().map((w) => w.topic)).toEqual(['decan', 'metal']);
  });
  it('counts flashcard grades as answers', () => {
    grade('e-fire.2', 'again', '2026-12-06'); grade('s-0.1', 'good', '2026-12-06');
    expect(loadProgress().tries).toEqual({ suit: { r: 0, w: 1 }, 'sign-element': { r: 1, w: 0 } });
  });
  it('names a real page to review every topic', () => {
    expect(MAKER_TOPIC).toHaveLength(MAKERS.length);
    for (const t of [...MAKER_TOPIC, ...Object.values(LABEL_TOPIC)]) expect(TOPICS[t], t).toBeTruthy();
    for (const t of Object.values(TOPICS)) expect(resolve(t.review), t.review).toBeTruthy();
  });
  it('shows the lessons, weak links and a calendar', () => {
    recordLesson('elements', 3);
    for (const r of [false, false, true]) tally('court', r);
    const h = recapHtml();
    expect(h).toContain('✓ 3/3');
    expect(h).toContain('Court cards as elements');
    expect(h).toContain('data-alc="weak:go"');
    expect(h).toContain('class="pcal"');
    expect(h.match(/🔒/g)).toHaveLength(8);
  });
});
