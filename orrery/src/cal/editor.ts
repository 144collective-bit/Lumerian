// The form for one of the person's own events: what, when, how it repeats (by the clock or by the Moon), its category,
// a reminder, notes and what it is linked to. editorHtml draws it; readEditor turns the filled form back into an event.
import { SIGNS } from '../correspondences';
import { allCats, isKey, isLunar, type MyEvent, type Repeat } from './model';
import { esc } from './views';

const REPEATS: [string, string][] = [
  ['none', 'Does not repeat'], ['day', 'Every day'], ['week', 'Every week'], ['week2', 'Every two weeks'], ['month', 'Every month'], ['year', 'Every year'], ['custom', 'Every …'],
];
const LUNAR: [string, string][] = [
  ['new', 'Every New Moon'], ['first', 'Every First Quarter'], ['full', 'Every Full Moon'], ['last', 'Every Last Quarter'],
  ['chrism', 'Each Chrism window'], ['lunarreturn', 'Each lunar return'], ['moonsign', 'Each time the Moon enters …'],
];
const REMINDERS: [string, string][] = [['', 'No reminder'], ['0', 'At the time'], ['15', '15 minutes before'], ['60', '1 hour before'], ['1440', '1 day before'], ['10080', '1 week before']];

function repeatValue(r?: Repeat): string {
  if (!r) return 'none';
  if (r.f === 'week' && r.n === 2) return 'week2';
  if (['day', 'week', 'month', 'year'].includes(r.f)) return (r.n ?? 1) > 1 ? 'custom' : r.f;
  return r.f;
}

export function editorHtml(ev: MyEvent, isNew: boolean, hasChart: boolean): string {
  const cats = allCats(), cat = ev.cat ?? 'personal', rv = repeatValue(ev.repeat), lunar = isLunar(ev.repeat);
  const ends = ev.repeat?.until ? 'until' : ev.repeat?.count ? 'count' : 'never';
  const opt = (v: string, t: string, on: boolean, dis = false) => `<option value="${v}"${on ? ' selected' : ''}${dis ? ' disabled' : ''}>${esc(t)}</option>`;
  return `<form class="ed" novalidate>
    <h3>${isNew ? 'New event' : 'Edit event'}</h3>
    <label class="ed-f wide"><span>Title</span><input name="text" required maxlength="200" value="${esc(ev.text)}" placeholder="New Moon intention, Reading with Sam…" autocomplete="off"></label>
    <fieldset class="ed-cats"><legend>Category</legend>${cats.map((c) => `<label class="ed-cat"><input type="radio" name="cat" value="${esc(c.id)}"${c.id === cat ? ' checked' : ''}><span style="--c:${c.color}">${esc(c.name)}</span></label>`).join('')}
      <details class="ed-newcat"><summary>+ New</summary><div><input name="catname" maxlength="30" placeholder="Name"><input name="catcolor" type="color" value="#b9a3e6" aria-label="Colour"></div></details></fieldset>
    <label class="switch ed-allday"><input type="checkbox" name="allday"${ev.time ? '' : ' checked'}><span>All day</span></label>
    <div class="ed-row">
      <label class="ed-f"><span>${lunar ? 'From' : 'Date'}</span><input type="date" name="date" value="${ev.date}" required></label>
      <label class="ed-f" data-show="allday"><span>Last day</span><input type="date" name="endDate" value="${ev.endDate ?? ''}" min="${ev.date}"></label>
      <label class="ed-f" data-show="timed"><span>Starts</span><input type="time" name="time" value="${ev.time ?? '09:00'}"></label>
      <label class="ed-f" data-show="timed"><span>Ends</span><input type="time" name="end" value="${ev.end ?? ''}"></label>
    </div>
    <div class="ed-row">
      <label class="ed-f"><span>Repeats</span><select name="repeat">
        <optgroup label="By the clock">${REPEATS.map(([v, t]) => opt(v, t, rv === v)).join('')}</optgroup>
        <optgroup label="By the Moon">${LUNAR.map(([v, t]) => opt(v, t + ((v === 'chrism' || v === 'lunarreturn') && !hasChart ? ' (needs your chart)' : ''), rv === v, (v === 'chrism' || v === 'lunarreturn') && !hasChart)).join('')}</optgroup>
      </select></label>
      <label class="ed-f" data-show="custom"><span>Every</span><span class="ed-pair"><input type="number" name="n" min="1" max="99" value="${ev.repeat?.n ?? 3}"><select name="unit">${['day', 'week', 'month', 'year'].map((u) => opt(u, u + 's', ev.repeat?.f === u)).join('')}</select></span></label>
      <label class="ed-f" data-show="moonsign"><span>Sign</span><select name="sign">${SIGNS.map((s, i) => opt(String(i), `${s.glyph} ${s.name}`, ev.repeat?.sign === i)).join('')}</select></label>
    </div>
    <div class="ed-row" data-show="repeats">
      <label class="ed-f"><span>Ends</span><select name="ends">${opt('never', 'Never', ends === 'never')}${opt('until', 'On a day', ends === 'until')}<option value="count"${ends === 'count' ? ' selected' : ''} data-clock>After a number of times</option></select></label>
      <label class="ed-f" data-show="until"><span>Last day</span><input type="date" name="until" value="${ev.repeat?.until ?? ''}"></label>
      <label class="ed-f" data-show="count"><span>Times</span><input type="number" name="count" min="1" max="999" value="${ev.repeat?.count ?? 10}"></label>
    </div>
    <label class="switch" data-show="lunar"><input type="checkbox" name="exact"${ev.exact ? ' checked' : ''}><span>At the exact moment <small>of the New Moon, the Moon over your Sun …</small></span></label>
    <label class="ed-f wide"><span>Reminder</span><select name="remind">${REMINDERS.map(([v, t]) => opt(v, t, String(ev.remind ?? '') === v)).join('')}</select></label>
    <label class="ed-f wide"><span>Notes</span><textarea name="notes" rows="4" maxlength="4000" placeholder="An intention, a question for the cards, what to bring…">${esc(ev.notes ?? '')}</textarea></label>
    ${ev.link ? `<p class="ed-link"><span>Linked to <b>${esc(ev.link.label)}</b></span><label class="switch"><input type="checkbox" name="keeplink" checked><span>Keep</span></label></p>` : ''}
    <p class="note warn" data-err hidden></p>
    <div class="btn-row ed-btns">${isNew ? '' : '<button type="button" data-ed-del>Delete</button><button type="button" data-ed-dup>Duplicate</button>'}<span class="grow"></span><button type="button" data-ed-cancel>Cancel</button><button class="primary" type="submit">Save</button></div>
  </form>`;
}

/** Shows only the fields that apply to the choices made. */
export function syncEditor(f: HTMLFormElement) {
  const v = (n: string) => (f.elements.namedItem(n) as HTMLInputElement | HTMLSelectElement | null)?.value ?? '';
  const allDay = (f.elements.namedItem('allday') as HTMLInputElement).checked, rep = v('repeat'), lunar = ['new', 'first', 'full', 'last', 'chrism', 'lunarreturn', 'moonsign'].includes(rep);
  const on: Record<string, boolean> = { allday: allDay && !lunar, timed: !allDay, custom: rep === 'custom', moonsign: rep === 'moonsign', repeats: rep !== 'none', until: rep !== 'none' && v('ends') === 'until', count: rep !== 'none' && v('ends') === 'count' && !lunar, lunar };
  f.querySelectorAll<HTMLElement>('[data-show]').forEach((el) => { el.hidden = !on[el.dataset.show!]; });
  const count = f.querySelector<HTMLOptionElement>('option[data-clock]'); if (count) count.disabled = lunar;
  const ed = f.elements.namedItem('endDate') as HTMLInputElement; ed.min = v('date');
}

/** The event the form describes, or a message saying what is missing. */
export function readEditor(f: HTMLFormElement, base: MyEvent): MyEvent | string {
  const fd = new FormData(f), s = (n: string) => String(fd.get(n) ?? '').trim();
  const text = s('text'); if (!text) return 'Give the event a title.';
  const date = s('date'); if (!isKey(date)) return 'Choose a date.';
  const allDay = fd.get('allday') === 'on';
  const ev: MyEvent = { id: base.id, date, time: allDay ? null : s('time') || '09:00', text, created: base.created };
  if (!allDay && s('end')) ev.end = s('end');
  if (allDay && isKey(s('endDate')) && s('endDate') > date) ev.endDate = s('endDate');
  if (s('cat')) ev.cat = s('cat');
  const rep = s('repeat');
  if (rep !== 'none') {
    const r: Repeat = rep === 'week2' ? { f: 'week', n: 2 } : rep === 'custom' ? { f: s('unit') as Repeat['f'], n: Math.max(1, Number(s('n')) || 1) } : { f: rep as Repeat['f'] };
    if (rep === 'moonsign') r.sign = Number(s('sign'));
    if (s('ends') === 'until') { if (!isKey(s('until'))) return 'Choose the last day the event repeats.'; if (s('until') < date) return 'The last day must come after the first.'; r.until = s('until'); }
    if (s('ends') === 'count' && !isLunar(r)) r.count = Math.max(1, Number(s('count')) || 1);
    ev.repeat = r;
    if (isLunar(r)) { ev.endDate = null; if (fd.get('exact') === 'on') ev.exact = true; }
    if (base.skip?.length) ev.skip = base.skip;
  }
  if (s('remind') !== '') ev.remind = Number(s('remind'));
  if (s('notes')) ev.notes = s('notes');
  if (base.link && fd.get('keeplink') === 'on') ev.link = base.link;
  if (base.tpl) ev.tpl = base.tpl;
  return ev;
}
