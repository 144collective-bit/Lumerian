// To-dos: a short list for today. They are kept with the profile, so they sync and are backed up with it. One left
// undone stays on the list the next day; one ticked off leaves it when the day is over. The day's own events sit in the
// same list and can be ticked too (`ticks`, for that day only: the event itself is not changed).
import { loadProfile, saveProfile } from './profile';
import { catOf, isKey, loadEvents, newId, occurrences, type Category, type LunarIndex } from './cal/model';

export interface Todo { id: string; text: string; /** the day it was ticked off */ done?: string }
const LONGEST = 200, MOST = 200;

/** The to-dos as stored, anything malformed dropped. */
export function loadTodos(): Todo[] {
  return (loadProfile().todos ?? []).flatMap((x) => {
    const t = x as Partial<Todo> | null, text = typeof t?.text === 'string' ? t.text.trim().slice(0, LONGEST) : '';
    return t && typeof t.id === 'string' && text ? [{ id: t.id, text, ...(isKey(t.done) ? { done: t.done } : {}) }] : [];
  });
}
/** Saves the list, leaving out what was ticked off before today. */
function save(todos: Todo[], today: string) {
  const p = loadProfile(); p.todos = todos.filter((t) => !t.done || t.done >= today); saveProfile(p);
}
export function addTodo(text: string, today: string): Todo | null {
  const all = loadTodos(), words = text.trim().replace(/\s+/g, ' ').slice(0, LONGEST);
  if (!words || all.filter((t) => !t.done).length >= MOST) return null;
  const t = { id: newId(), text: words }; save([...all, t], today);
  return t;
}
/** Ticks a to-do off, or puts it back. */
export function tickTodo(id: string, today: string) {
  save(loadTodos().map((t) => t.id !== id ? t : t.done ? { id: t.id, text: t.text } : { ...t, done: today }), today);
}
export function renameTodo(id: string, text: string, today: string) {
  const words = text.trim().replace(/\s+/g, ' ').slice(0, LONGEST); if (!words) return;
  save(loadTodos().map((t) => t.id === id ? { ...t, text: words } : t), today);
}
/** Takes a to-do off the list; what it returns puts it back where it was. */
export function removeTodo(id: string, today: string): { todo: Todo; undo: () => void } | null {
  const all = loadTodos(), i = all.findIndex((t) => t.id === id); if (i < 0) return null;
  save(all.filter((t) => t.id !== id), today);
  return { todo: all[i], undo: () => { const now = loadTodos().filter((t) => t.id !== id); now.splice(i, 0, all[i]); save(now, today); } };
}

/** Ticks one of today's events, or unticks it. Ticks of other days are dropped. */
export function tickEvent(id: string, today: string) {
  const p = loadProfile(), key = `${id}/${today}`, kept = (p.ticks ?? []).filter((x) => typeof x === 'string' && x.endsWith(`/${today}`));
  p.ticks = kept.includes(key) ? kept.filter((x) => x !== key) : [...kept, key]; saveProfile(p);
}

export interface TodayRow { kind: 'todo' | 'event'; id: string; text: string; done: boolean; /** an event's start, in ms */ at?: number; cat?: Category }
/** What today holds: events that last all day, then the to-dos in the order they were added, then events by the clock. */
export function todayRows(today: string, lunar?: LunarIndex): TodayRow[] {
  const ticks = loadProfile().ticks ?? [];
  const events = loadEvents().flatMap((ev) => occurrences(ev, today, today, lunar)).sort((a, b) => a.start - b.start)
    .map((o) => ({ all: o.allDay, row: { kind: 'event', id: o.ev.id, text: o.ev.text, done: ticks.includes(`${o.ev.id}/${today}`), cat: catOf(o.ev.cat), ...(o.allDay ? {} : { at: o.start }) } as TodayRow }));
  const todos = loadTodos().filter((t) => !t.done || t.done === today).map((t): TodayRow => ({ kind: 'todo', id: t.id, text: t.text, done: !!t.done }));
  return [...events.filter((e) => e.all).map((e) => e.row), ...todos, ...events.filter((e) => !e.all).map((e) => e.row)];
}
