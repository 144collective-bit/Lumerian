// The to-dos on Home: added, ticked off, carried to the next day, and listed among the day's events.
import { beforeEach, describe, expect, it } from 'vitest';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const T = await import('../src/todo');
const { loadProfile, saveProfile, toggleStar } = await import('../src/profile');
const D = '2026-12-22', N = '2026-12-23';
const texts = (day: string) => T.todayRows(day).map((r) => `${r.done ? 'x' : '-'} ${r.text}`);
const seed = (events: unknown[], more = {}) => localStorage.setItem('orrery.profile', JSON.stringify({ name: 'Ada', me: 'c1', starred: [], events, ...more }));
beforeEach(() => { localStorage.clear(); seed([]); });

describe('to-dos', () => {
  it('sit in the profile beside everything else kept there, and none of it is lost', () => {
    seed([{ id: 'e', date: D, time: null, text: 'Solstice' }], { ranks: true, starred: ['major-00'] });
    T.addTodo('Call the framer', D); T.tickEvent('e', D);
    expect(loadProfile()).toMatchObject({ name: 'Ada', me: 'c1', ranks: true, starred: ['major-00'], events: [{ id: 'e' }], ticks: [`e/${D}`] });
    saveProfile({ ...loadProfile(), ranks: false });
    expect(texts(D)).toEqual(['x Solstice', '- Call the framer']);
  });
  it('carries what is undone to the next day, and lets go of what was ticked off', () => {
    const a = T.addTodo('  Call   the framer ', D)!; T.addTodo('Post the parcel', D);
    T.tickTodo(a.id, D);
    expect(texts(D)).toEqual(['x Call the framer', '- Post the parcel']);
    expect(texts(N)).toEqual(['- Post the parcel']);
    T.addTodo('Water the fern', N);
    expect(T.loadTodos().map((t) => t.text)).toEqual(['Post the parcel', 'Water the fern']);
  });
  it('is full at 200 still to do, and ticking some off makes room', () => {
    seed([], { todos: Array.from({ length: 200 }, (_, i) => ({ id: `t${i}`, text: `To-do ${i}` })) });
    expect(T.addTodo('One more', D)).toBeNull();
    T.tickTodo('t0', D); expect(T.addTodo('One more', D)).not.toBeNull();
  });
  it('unticks, rewords, and deletes with a way back to the same place', () => {
    const [a, b] = ['One', 'Two', 'Three'].map((x) => T.addTodo(x, D)!);
    T.tickTodo(a.id, D); T.tickTodo(a.id, D); T.renameTodo(b.id, 'Second', D); T.renameTodo(a.id, '   ', D);
    const gone = T.removeTodo(b.id, D)!;
    expect(texts(D)).toEqual(['- One', '- Three']);
    gone.undo(); expect(texts(D)).toEqual(['- One', '- Second', '- Three']);
    expect(T.addTodo('   ', D)).toBeNull(); expect(T.removeTodo('nope', D)).toBeNull();
  });
  it('lists the day’s events with them: all day first, then to-dos, then by the clock', () => {
    seed([{ id: 'l', date: D, time: '18:30', text: 'Tea with Sam' }, { id: 'e', date: D, time: '07:00', text: 'Practice' }, { id: 'v', date: '2026-12-20', time: null, endDate: '2026-12-24', text: 'Visit' }, { id: 'n', date: N, time: null, text: 'Tomorrow’s' }]);
    T.addTodo('Call the framer', D);
    expect(texts(D)).toEqual(['- Visit', '- Call the framer', '- Practice', '- Tea with Sam']);
  });
  it('ticks an event for that day alone, leaving the event as it was', () => {
    seed([{ id: 'w', date: '2026-12-01', time: '07:00', text: 'Practice', repeat: { f: 'day' } }]);
    const was = JSON.stringify(loadProfile().events);
    T.tickEvent('w', D); expect(texts(D)).toEqual(['x Practice']); expect(texts(N)).toEqual(['- Practice']);
    T.tickEvent('w', N); expect(loadProfile().ticks).toEqual([`w/${N}`]);
    T.tickEvent('w', N); expect(texts(N)).toEqual(['- Practice']);
    expect(JSON.stringify(loadProfile().events)).toBe(was);
  });
  it('is kept when other parts of the profile are saved, and survives bad data', () => {
    T.addTodo('Keep me', D); toggleStar('the-fool'); const p = loadProfile(); p.name = 'Eve'; saveProfile(p);
    expect(texts(D)).toEqual(['- Keep me']);
    seed([], { todos: [null, 3, { id: 'a' }, { id: 'b', text: ' ' }, { text: 'no id' }, { id: 'c', text: 'Good', done: 'soon' }], ticks: [4, null] });
    expect(texts(D)).toEqual(['- Good']); T.tickEvent('x', D); expect(loadProfile().ticks).toEqual([`x/${D}`]);
  });
});
