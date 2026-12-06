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
const { mapRef } = await import('../src/guide');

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
    expect(GUIDE.alchemy[0].nodes.map((n) => n.id)).toEqual(['elements', 'signs', 'cards', 'metals', 'work']);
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
