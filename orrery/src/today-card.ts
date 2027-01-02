// The Today card, under the greeting on Home: one line for the day (its strongest transit to your chart, in words), then
// what there is to do. Tapping the line unfolds its reading and the day's other transits. Kept bare on purpose: the
// calendar in full is under "More".
import './today-card.css';
import { dayAlchemy } from './alchemy';
import { BODIES } from './correspondences';
import { dayTransits, pointName, type DayTransit } from './daily';
import type { Chart } from './natal';
import { keyOf, type LunarIndex } from './cal/model';
import { clock } from './cal/views';
import { toast } from './modal';
import { addTodo, removeTodo, renameTodo, tickEvent, tickTodo, todayRows } from './todo';

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const SHOWN = 6, OTHERS = 4;
const VERB: Record<number, string> = { 0: 'conjunct', 180: 'opposite' };
const glyphOf = (id: string) => (BODIES as Record<string, { glyph: string }>)[id]?.glyph ?? (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : '');
/** A transit as "Venus sextile your Neptune", with its signs before it. */
const said = (t: DayTransit) => `<span class="td-g" aria-hidden="true">${glyphOf(t.a.a)} ${t.a.type.glyph} ${glyphOf(t.a.b)}</span><span>${esc(`${pointName(t.a.a)} ${VERB[t.a.type.angle] ?? t.a.type.name.toLowerCase()} your ${pointName(t.a.b)}`)}</span>`;

export interface TodayHooks {
  chart(): Chart | null;
  /** the Moon's moments, for events that repeat by the Moon (none until they have been looked up) */
  lunar(): LunarIndex | undefined;
  /** your Chrism window in a line, when it is near or open */
  chrism(now: Date): { glyph: string; text: string; key: string; open: boolean } | null;
  day(key: string): void;
  cast(): void;
}

export class TodayCard {
  private open = false;
  private all = false;
  private text = '';
  /** the to-do being reworded, and its words so far */
  private edit: { id: string; text: string } | null = null;
  /** the row just ticked, which draws its tick */
  private just = '';
  constructor(private root: () => HTMLElement | null, private hooks: TodayHooks) {}

  html(now: Date): string {
    return `<section class="today-c" aria-label="Today"><div data-td-head>${this.head(now)}</div><div data-td-chr>${this.chrism(now)}</div><div data-td-list>${this.list(now)}</div>
      <form class="td-add" data-td-form><label><span aria-hidden="true">+</span><input data-td-in type="text" maxlength="200" enterkeyhint="done" autocomplete="off" placeholder="Add a to-do" aria-label="Add a to-do" value="${esc(this.text)}"></label><button type="submit">Add</button></form></section>`;
  }

  /** The line for the day. Without a chart it is the question of the Moon's element (the one in Today's alchemy), with a way to add one. */
  private head(now: Date): string {
    const chart = this.hooks.chart(), list = chart ? dayTransits(chart, now) : [], top = list[0];
    if (!top) {
      const { prompt, element, moonSign } = dayAlchemy(now);
      return `<h3>${esc(prompt)}</h3><p class="td-tr"><span class="td-g" aria-hidden="true">☽ ${moonSign.glyph}</span><span>The Moon in ${esc(moonSign.name)}: ${element === 'Air' || element === 'Earth' ? 'an' : 'a'} ${element} day</span></p>${chart ? '' : '<button type="button" class="td-cast" data-td="cast">Add your chart to make it yours ›</button>'}`;
    }
    const rest = list.slice(1, 1 + OTHERS);
    return `<h3><button type="button" class="td-line" data-td="open" aria-expanded="${this.open}">${esc(top.headline)}</button></h3>
      <p class="td-tr">${said(top)}</p>
      ${this.open ? `<div class="td-more"><p>${esc(top.text)}</p>${rest.length ? `<p class="td-k">Also today</p><ul>${rest.map((t) => `<li>${said(t)}</li>`).join('')}</ul>` : ''}</div>` : ''}`;
  }

  /** Your Chrism window, near or open: a tap shows its day in the calendar's Lunar view. */
  private chrism(now: Date): string {
    const c = this.hooks.chrism(now); if (!c) return '';
    return `<button type="button" class="td-chr${c.open ? ' now' : ''}" data-gl="lunar/${c.key}"><span class="td-g" aria-hidden="true">${c.glyph}</span><span>${esc(c.text)}</span></button>`;
  }

  private list(now: Date): string {
    let rows = todayRows(keyOf(now), this.hooks.lunar());
    const many = rows.length > SHOWN;
    // when there is more than fits, what is still to do comes first
    if (many) rows = [...rows.filter((r) => !r.done), ...rows.filter((r) => r.done)];
    const shown = many && !this.all ? rows.slice(0, SHOWN) : rows;
    const li = (r: typeof rows[number]) => {
      const key = `${r.kind}/${r.id}`;
      if (r.kind === 'todo' && this.edit?.id === r.id) return `<li class="ed"><form data-td-form="edit"><input data-td-edit type="text" maxlength="200" enterkeyhint="done" autocomplete="off" aria-label="Reword the to-do" value="${esc(this.edit.text)}"><button type="submit">Save</button><button type="button" data-td="del/${esc(r.id)}">Delete</button></form></li>`;
      return `<li class="${r.done ? 'on' : ''}${this.just === key ? ' just' : ''}"><button type="button" class="td-ck" role="checkbox" aria-checked="${r.done}" aria-label="${esc(r.text)}" data-td="tick/${esc(key)}"><i><svg viewBox="0 0 12 12" aria-hidden="true"><path pathLength="1" d="m2.5 6.3 2.4 2.4 4.6-5"/></svg></i></button>
        <button type="button" class="td-t" data-td="text/${esc(key)}" title="${r.kind === 'event' ? 'Open the day' : 'Reword or delete'}"><span>${esc(r.text)}</span>${r.at !== undefined ? `<time>${clock(r.at)}</time>` : ''}</button></li>`;
    };
    return `<ul class="td-list">${shown.map(li).join('')}</ul>${many ? `<button type="button" class="td-all" data-td="all">${this.all ? 'Show fewer' : `Show ${rows.length - SHOWN} more`}</button>` : ''}`;
  }

  /** Draws the list again, and the line above it when asked, keeping the focus and what is being typed. */
  fill(head = false) {
    const el = this.root(); if (!el) return;
    const now = new Date(), on = this.focus(), a = el.querySelector<HTMLElement>('[data-td-head]'), b = el.querySelector<HTMLElement>('[data-td-list]'), c = el.querySelector<HTMLElement>('[data-td-chr]');
    if (head && a) a.innerHTML = this.head(now);
    if (c) c.innerHTML = this.chrism(now);
    if (b) b.innerHTML = this.list(now);
    this.just = ''; on();
  }
  /** Remembers what in the card has the focus; calling what it returns, after a redraw, puts the focus back. */
  focus(): () => void {
    const f = document.activeElement as HTMLElement | null; if (!f?.closest('.today-c')) return () => {};
    const sel = f.matches('[data-td-in]') ? '[data-td-in]' : f.matches('[data-td-edit]') ? '[data-td-edit]' : f.dataset.td ? `[data-td="${CSS.escape(f.dataset.td)}"]` : f.matches('.td-chr') ? '.td-chr' : '';
    const at = f instanceof HTMLInputElement ? f.selectionStart : null;
    return () => { const n = sel ? this.root()?.querySelector<HTMLElement>(sel) : null; if (!n || n === document.activeElement) return; n.focus({ preventScroll: true }); if (at !== null && n instanceof HTMLInputElement) n.setSelectionRange(at, at); };
  }

  /** Listens on Home's section, once. */
  wire(section: HTMLElement) {
    section.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-td]')?.dataset.td; if (a) this.act(a); });
    section.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.matches('[data-td-in]')) this.text = t.value; else if (t.matches('[data-td-edit]') && this.edit) this.edit.text = t.value; });
    section.addEventListener('submit', (e) => {
      const kind = (e.target as HTMLElement).dataset.tdForm; if (kind === undefined) return;
      e.preventDefault(); if (kind === 'edit') this.saveEdit(); else this.add();
    });
    section.addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement; if (e.key !== 'Escape' || !t.matches('[data-td-in], [data-td-edit]')) return;
      e.preventDefault(); e.stopPropagation();
      if (t.matches('[data-td-edit]')) this.endEdit(); else t.blur();
    });
    addEventListener('storage', (e) => { if (e.key === 'orrery.profile' && !section.hidden) this.fill(); });
  }

  private add() {
    const input = this.root()?.querySelector<HTMLInputElement>('[data-td-in]'); if (!this.text.trim()) { input?.focus(); return; }
    if (!addTodo(this.text, keyOf(new Date()))) { toast('The list is full: tick a few off first'); return; }
    this.text = ''; if (input) input.value = '';
    this.all = this.all || todayRows(keyOf(new Date()), this.hooks.lunar()).length > SHOWN; // so what was added is seen
    this.fill(); input?.focus({ preventScroll: true });
  }
  private saveEdit() { if (this.edit) renameTodo(this.edit.id, this.edit.text, keyOf(new Date())); this.endEdit(); }
  private endEdit() {
    const id = this.edit?.id; this.edit = null; this.fill();
    if (id) this.root()?.querySelector<HTMLElement>(`[data-td="${CSS.escape(`text/todo/${id}`)}"]`)?.focus({ preventScroll: true });
  }

  private act(a: string) {
    const today = keyOf(new Date()), i = a.indexOf('/'), what = i < 0 ? a : a.slice(0, i), arg = i < 0 ? '' : a.slice(i + 1), j = arg.indexOf('/'), kind = arg.slice(0, j), id = arg.slice(j + 1);
    switch (what) {
      case 'open': this.open = !this.open; this.fill(true); break;
      case 'all': this.all = !this.all; this.fill(); break;
      case 'cast': this.hooks.cast(); break;
      case 'tick': if (kind === 'todo') tickTodo(id, today); else tickEvent(id, today); this.just = arg; this.fill(); break;
      case 'text': {
        if (kind === 'event') { this.hooks.day(today); break; }
        if (this.edit) renameTodo(this.edit.id, this.edit.text, today); // another was being reworded: its words are kept
        const t = todayRows(today).find((r) => r.kind === 'todo' && r.id === id); if (!t) break;
        this.edit = { id, text: t.text }; this.fill();
        const n = this.root()?.querySelector<HTMLInputElement>('[data-td-edit]'); n?.focus({ preventScroll: true }); n?.setSelectionRange(n.value.length, n.value.length);
        break;
      }
      case 'del': {
        this.edit = null; const gone = removeTodo(arg, today); this.fill();
        this.root()?.querySelector<HTMLElement>('.td-list .td-ck')?.focus({ preventScroll: true }); // the button pressed has gone: the focus stays in the list
        if (gone) toast(`Deleted “${gone.todo.text}”`, 7000, { label: 'Undo', run: () => { gone.undo(); this.fill(); } });
        break;
      }
    }
  }
}
