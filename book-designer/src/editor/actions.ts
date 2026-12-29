import { signal } from '@preact/signals';
import type { Draft } from 'immer';
import { designPage, flowSection, imageEl, uid } from '../model/defaults';
import { chaptersFromMarkdown } from '../model/migrate';
import { lineUp, spaceEvenly, units, withGroups, type Edge, type Moves } from '../model/arrange';
import { giveLook, lookOf } from '../model/look';
import { swapColour } from '../model/colours';
import { putPageBack } from '../model/compare';
import { settle, type Finding } from '../model/consistency';
import { replaceInBook } from '../model/find';
import { layoutFrom, takeIn } from '../model/ownLayouts';
import { pagesWith, repeatOn, takeOffAll, unlinked, type RepeatPlan } from '../model/repeat';
import { applyTemplate, carryOver, COVER_TEMPLATES, templateCtx, type PageTemplate } from '../model/templates';
import type { Book, DesignPage, Element, ImageElement, PageEntry, Pin } from '../model/types';
import { hasPreview, imageSize } from '../render/assets';
import { sideOf, spreads } from '../render/layout';
import { loadAssetUrls, storeImage } from '../store/db';
import { keepLayout } from '../store/layouts';
import { saveVersion, versionBook, type VersionInfo } from '../store/versions';
import { activePin, copiedLook, painting, panel } from './ui';
import {
  activeEntry,
  book,
  checkpoint,
  draftElements,
  elementsOf,
  goToEntry,
  layout,
  notify,
  profile,
  select,
  selectedElements,
  selection,
  update,
  view,
} from '../store/state';

// ---------- where things go ----------

/** The page entry new things are added to: the active one if on screen, otherwise a page of the current spread. */
export function currentDesignPage(): DesignPage | null {
  const b = book.value;
  const l = layout.value;
  if (!b || !l) return null;
  const v = view.value;
  if (v.kind !== 'spread') return null;
  const s = spreads(l)[v.index];
  const onScreen = [s?.right, s?.left].filter(Boolean).map((p) => b.pages[p!.entryIndex]).filter((e) => e && !(e as any).blank);
  const active = onScreen.find((e) => e.id === activeEntry.value && e.type === 'design');
  const pick = (active ?? onScreen.find((e) => e.type === 'design')) as DesignPage | undefined;
  return pick ?? null;
}

export function sideOfEntry(entryId: string): 'left' | 'right' {
  const i = layout.value?.firstPage[entryId];
  return i === undefined ? 'right' : sideOf(i);
}

function ctxFor(entryId: string, side?: 'left' | 'right') {
  const b = book.value!;
  const p = profile.value!;
  return templateCtx(b, p, layout.value?.margins ?? b.margins, side ?? sideOfEntry(entryId));
}

/** Where an entry inserted after the active entry lands, as a physical page index. */
function landingIndex(afterIndex: number): number {
  const b = book.value!;
  const l = layout.value;
  const next = b.pages[afterIndex + 1];
  if (!l) return afterIndex + 1;
  return next ? l.firstPage[next.id] : l.pages.length;
}

function insertionIndex(): number {
  const b = book.value!;
  const i = b.pages.findIndex((p) => p.id === activeEntry.value);
  return i === -1 ? b.pages.length - 1 : i;
}

// ---------- pages ----------

/** The pictures of a layout of your own, made ready to show. */
export function bringPictures(template: PageTemplate | null) {
  const lost = Object.values(template?.needs?.assets ?? {}).filter((a) => !hasPreview(a.id));
  if (lost.length) void loadAssetUrls({ assets: Object.fromEntries(lost.map((a) => [a.id, a])) } as Book, true);
}

export function addPage(template: PageTemplate | null) {
  const b = book.value;
  if (!b) return;
  const after = insertionIndex();
  const landing = landingIndex(after);
  const side = sideOf(landing);
  const newEntries: PageEntry[] = [];
  if (template?.spread) {
    if (side === 'right') {
      newEntries.push(designPage({ name: 'Blank' }));
      notify('Spreads start on a left-hand page, so a blank page was added before it.');
    }
    const r = template.build(templateCtx(b, profile.value!, layout.value?.margins ?? b.margins, 'left'));
    newEntries.push(designPage({ elements: r.elements, background: r.background }), designPage({ elements: r.right?.elements ?? [], background: r.right?.background ?? r.background }));
  } else {
    const p = designPage();
    newEntries.push(template ? applyTemplate(p, template.build(templateCtx(b, profile.value!, layout.value?.margins ?? b.margins, side)), false) : p);
  }
  bringPictures(template);
  update((d) => {
    takeIn(d as Book, template?.needs);
    d.pages.splice(after + 1, 0, ...(newEntries as Draft<PageEntry>[]));
  });
  const target = newEntries[newEntries.length - (template?.spread ? 2 : 1)];
  activeEntry.value = target.id;
  select(target.id, []);
  setTimeout(() => goToEntry(target.id), 200);
}

export function addChapter(markdown?: string) {
  const b = book.value;
  if (!b) return;
  const after = insertionIndex();
  const count = b.pages.filter((p) => p.type === 'flow' && p.label).length;
  const entries = markdown ? chaptersFromMarkdown(markdown) : [flowSection({ title: 'New Chapter', label: `Chapter ${count + 1}`, markdown: 'Start writing here.' })];
  update((d) => {
    d.pages.splice(after + 1, 0, ...(entries as Draft<PageEntry>[]));
  });
  activeEntry.value = entries[0].id;
  select(entries[0].id, []);
  setTimeout(() => goToEntry(entries[0].id), 250);
  return entries[0];
}

export function applyTemplateToPage(entryId: string, template: PageTemplate, keep = true) {
  const b = book.value;
  const l = layout.value;
  if (!b || !l) return;
  const idx = b.pages.findIndex((p) => p.id === entryId);
  const page = b.pages[idx];
  if (!page || page.type !== 'design') return notify('Layouts apply to designed pages, not text chapters.', 'error');
  const side = sideOfEntry(entryId);
  bringPictures(template);
  if (template.spread) {
    if (side !== 'left') return notify('Spread layouts go on a left-hand page. Pick the left page of a spread.', 'error');
    const r = template.build(ctxFor(entryId, 'left'));
    const partner = b.pages[idx + 1];
    update((d) => {
      takeIn(d as Book, template.needs);
      d.pages[idx] = applyTemplate(page, r, keep) as Draft<DesignPage>;
      const right = { elements: r.right?.elements ?? [], background: r.right?.background ?? r.background };
      if (partner?.type === 'design' && l.firstPage[partner.id] === l.firstPage[entryId] + 1) {
        d.pages[idx + 1] = applyTemplate(partner, right, keep) as Draft<DesignPage>;
      } else {
        d.pages.splice(idx + 1, 0, designPage(right) as Draft<DesignPage>);
      }
    });
  } else {
    const r = template.build(ctxFor(entryId, side));
    update((d) => {
      takeIn(d as Book, template.needs);
      d.pages[idx] = applyTemplate(page, r, keep) as Draft<DesignPage>;
    });
  }
  select(entryId, []);
}

export function duplicateEntry(entryId: string) {
  const b = book.value;
  if (!b) return;
  const idx = b.pages.findIndex((p) => p.id === entryId);
  if (idx === -1) return;
  const src = b.pages[idx];
  const copy: PageEntry =
    src.type === 'design'
      ? { ...structuredClone(src), id: uid('p'), elements: copiesOf(src.elements, 0, true) }
      : { ...structuredClone(src), id: uid('f'), title: `${src.title} (copy)` };
  update((d) => {
    d.pages.splice(idx + 1, 0, copy as Draft<PageEntry>);
  });
  activeEntry.value = copy.id;
  setTimeout(() => goToEntry(copy.id), 200);
}

export function deleteEntry(entryId: string) {
  const b = book.value;
  if (!b) return;
  const idx = b.pages.findIndex((p) => p.id === entryId);
  if (idx === -1) return;
  update((d) => {
    d.pages.splice(idx, 1);
    if (d.pins) d.pins = d.pins.filter((n) => n.on !== entryId);
  });
  select('', []);
  activeEntry.value = b.pages[idx + 1]?.id ?? b.pages[idx - 1]?.id ?? null;
}

export function moveEntry(entryId: string, beforeId: string | null) {
  moveEntries([entryId], beforeId);
  setTimeout(() => goToEntry(entryId), 200);
}

/** Move pages, kept in their order, to just before another page (or to the end). */
export function moveEntries(ids: string[], beforeId: string | null) {
  if (!ids.length || (beforeId && ids.includes(beforeId))) return;
  update((d) => {
    const moving = d.pages.filter((p) => ids.includes(p.id)), rest = d.pages.filter((p) => !ids.includes(p.id));
    const at = beforeId ? rest.findIndex((p) => p.id === beforeId) : -1;
    rest.splice(at === -1 ? rest.length : at, 0, ...moving);
    if (rest.some((p, i) => p.id !== d.pages[i].id)) d.pages = rest;
  });
}

// ---------- cover ----------

export function applyCoverTemplate(id: string) {
  const b = book.value;
  const p = profile.value;
  const t = COVER_TEMPLATES.find((x) => x.id === id);
  if (!b || !p || !t) return;
  const r = t.build(b, p, b.cover.spine);
  update((d) => {
    d.cover.background = r.background;
    d.cover.elements = carryOver(b.cover.elements, r.elements) as Draft<Element>[];
  });
  select('cover', []);
}

// ---------- elements ----------

export function addElement(el: Element, scope?: string) {
  const target = scope ?? (view.value.kind === 'cover' ? 'cover' : currentDesignPage()?.id);
  if (!target) return notify('Pick a designed page first. Text chapters hold only flowing text.', 'error');
  update((d) => {
    draftElements(d, target)?.push(el as Draft<Element>);
  });
  select(target, [el.id]);
}

/** Centre of the page (or the front cover) for placing a new element. */
export function placementArea(): { x: number; y: number; w: number; h: number } {
  const b = book.value!;
  const p = profile.value!;
  if (view.value.kind === 'cover') {
    const front = p.cover.board.w;
    const x = p.cover.insideWrap + p.cover.board.w + b.cover.spine;
    return { x: x + 15, y: p.cover.insideWrap + 15, w: front - 30, h: p.cover.board.h - 30 };
  }
  const page = currentDesignPage();
  const m = layout.value?.margins ?? b.margins;
  const side = page ? sideOfEntry(page.id) : 'right';
  const l = side === 'left' ? m.outside : m.inside;
  return { x: l, y: m.top, w: p.trim.w - m.inside - m.outside, h: p.trim.h - m.top - m.bottom };
}

export function centered(w: number, h: number) {
  const a = placementArea();
  return { x: a.x + (a.w - w) / 2, y: a.y + (a.h - h) / 2, w, h };
}

export function updateSelected(fn: (el: Draft<Element>) => void, coalesce?: string) {
  const s = selection.value;
  update(
    (d) => {
      const els = draftElements(d, s.scope);
      els?.filter((e) => s.ids.includes(e.id)).forEach(fn);
    },
    { coalesce },
  );
}

export function updateElement(scope: string, id: string, fn: (el: Draft<Element>) => void, coalesce?: string) {
  update(
    (d) => {
      const el = draftElements(d, scope)?.find((e) => e.id === id);
      if (el) fn(el);
    },
    { coalesce },
  );
}

export function deleteSelected() {
  const s = selection.value;
  if (!s.ids.length) return;
  update((d) => {
    const els = draftElements(d, s.scope);
    if (!els) return;
    for (let i = els.length - 1; i >= 0; i--) if (s.ids.includes(els[i].id)) els.splice(i, 1);
  });
  select(s.scope, []);
}

export function duplicateSelected(offset = 5) {
  const s = selection.value;
  const copies = copiesOf(selectedElements.value, offset);
  if (!copies.length) return;
  update((d) => {
    draftElements(d, s.scope)?.push(...(copies as Draft<Element>[]));
  });
  select(s.scope, copies.map((c) => c.id));
}

/** Copies with ids of their own; copies of a group make a group of their own. Only a whole page's copy stays joined to items repeated on other pages. */
function copiesOf(els: readonly Element[], offset = 0, joined = false): Element[] {
  const groups = new Map<string, string>();
  return els.map((e) => {
    const c = { ...structuredClone(joined ? e : unlinked(e)), id: uid('e'), x: e.x + offset, y: e.y + offset };
    if (e.group) {
      if (!groups.has(e.group)) groups.set(e.group, uid('g'));
      c.group = groups.get(e.group);
    }
    return c;
  });
}

const clipboard = signal<Element[]>([]);
export function copySelected() {
  clipboard.value = selectedElements.value.map((e) => structuredClone(e));
  if (clipboard.value.length) notify(`Copied ${clipboard.value.length} item${clipboard.value.length > 1 ? 's' : ''}`);
}
export function paste() {
  if (!clipboard.value.length) return;
  const target = view.value.kind === 'cover' ? 'cover' : currentDesignPage()?.id;
  if (!target) return;
  const same = selection.value.scope === target;
  const copies = copiesOf(clipboard.value, same ? 5 : 0);
  update((d) => {
    draftElements(d, target)?.push(...(copies as Draft<Element>[]));
  });
  select(target, copies.map((c) => c.id));
}

export function nudge(dx: number, dy: number) {
  updateSelected((e) => {
    if (e.locked) return;
    e.x += dx;
    e.y += dy;
  }, 'nudge');
}

export function reorder(dir: 'up' | 'down' | 'top' | 'bottom') {
  const s = selection.value;
  update((d) => {
    const els = draftElements(d, s.scope);
    if (!els) return;
    const picked = els.filter((e) => s.ids.includes(e.id));
    const rest = els.filter((e) => !s.ids.includes(e.id));
    if (dir === 'top') els.splice(0, els.length, ...rest, ...picked);
    else if (dir === 'bottom') els.splice(0, els.length, ...picked, ...rest);
    else {
      const idxs = picked.map((p) => els.indexOf(p)).sort((a, b) => (dir === 'up' ? b - a : a - b));
      for (const i of idxs) {
        const j = dir === 'up' ? i + 1 : i - 1;
        if (j < 0 || j >= els.length || s.ids.includes(els[j].id)) continue;
        [els[i], els[j]] = [els[j], els[i]];
      }
    }
  });
}

/** Align or size the selection against the page: trim edges, margins or bleed. */
export function alignSelected(how: 'left' | 'hcenter' | 'right' | 'top' | 'vcenter' | 'bottom' | 'bleed' | 'margins' | 'spread') {
  const b = book.value!;
  const p = profile.value!;
  const s = selection.value;
  const bl = p.bleed;
  let W = p.trim.w;
  let H = p.trim.h;
  let ox = 0;
  if (s.scope === 'cover') {
    W = 2 * p.cover.insideWrap + 2 * p.cover.board.w + b.cover.spine;
    H = 2 * p.cover.insideWrap + p.cover.board.h;
  }
  const m = layout.value?.margins ?? b.margins;
  const side = s.scope === 'cover' ? 'right' : sideOfEntry(s.scope);
  if (how === 'spread' && side !== 'left') return notify('Only an item on a left-hand page can stretch across the spread.', 'error');
  updateSelected((e) => {
    switch (how) {
      case 'left':
        e.x = ox;
        break;
      case 'hcenter':
        e.x = ox + (W - e.w) / 2;
        break;
      case 'right':
        e.x = ox + W - e.w;
        break;
      case 'top':
        e.y = 0;
        break;
      case 'vcenter':
        e.y = (H - e.h) / 2;
        break;
      case 'bottom':
        e.y = H - e.h;
        break;
      case 'bleed':
        Object.assign(e, { x: -bl, y: -bl, w: W + 2 * bl, h: H + 2 * bl, rotation: 0 });
        break;
      case 'spread':
        Object.assign(e, { x: -bl, y: -bl, w: 2 * W + 2 * bl, h: H + 2 * bl, rotation: 0 });
        break;
      case 'margins': {
        const l = side === 'left' ? m.outside : m.inside;
        Object.assign(e, { x: l, y: m.top, w: W - m.inside - m.outside, h: H - m.top - m.bottom, rotation: 0 });
        break;
      }
    }
  });
}

// ---------- several items at once ----------

function moveBy(moves: Moves) {
  if (moves.size) updateSelected((e) => {
    const m = moves.get(e.id);
    if (!m || e.locked) return;
    e.x += m.dx;
    e.y += m.dy;
  });
}
export const spaceSelected = (axis: 'x' | 'y') => moveBy(spaceEvenly(selectedElements.value, axis));
export const lineUpSelected = (how: Edge) => moveBy(lineUp(selectedElements.value, how));
/** How many things are chosen, a group counting as one. */
export const chosenUnits = () => units(selectedElements.value).length;

export function groupSelected() {
  if (selection.value.ids.length < 2) return notify('Choose two or more items to group. Hold Shift to add an item, or drag a box around several.');
  const id = uid('g');
  updateSelected((e) => void (e.group = id));
  notify('Grouped. The items now move together.', 'ok');
}
export function ungroupSelected() {
  if (!selectedElements.value.some((e) => e.group)) return;
  updateSelected((e) => void delete e.group);
  notify('Ungrouped.');
}
/** Choose items, with the rest of their groups. */
export const selectGrouped = (scope: string, ids: string[]) => select(scope, withGroups(elementsOf(scope) ?? [], ids));

// ---------- copy a look ----------

export function copyLook() {
  const el = selectedElements.value[0];
  if (!el) return;
  copiedLook.value = lookOf(el);
  painting.value = true;
}
export function pasteLook(scope = selection.value.scope, ids = selection.value.ids) {
  const l = copiedLook.value;
  if (!l) return notify('Copy a look first: choose an item, then Copy look.');
  update((d) => draftElements(d, scope)?.filter((e) => ids.includes(e.id)).forEach((e) => giveLook(e as Element, l)));
}

// ---------- notes on pages ----------

/** Pin a new note to the page in view, below any already in the corner. */
export function addPin() {
  const b = book.value, p = profile.value, l = layout.value, v = view.value;
  if (!b || !p || !l) return;
  let on = 'cover', sub: number | undefined, x = p.cover.insideWrap + 8;
  if (v.kind === 'spread') {
    const s = spreads(l)[v.index], shown = [s?.left, s?.right].filter((i) => i && !i.blank);
    const at = shown.find((i) => b.pages[i!.entryIndex]?.id === activeEntry.value) ?? shown[0];
    if (!at) return;
    const e = b.pages[at.entryIndex];
    on = e.id;
    if (e.type === 'flow') sub = at.sub;
    x = at.side === 'left' ? 8 : p.trim.w - 8;
  }
  const near = (b.pins ?? []).filter((n) => n.on === on && n.sub === sub && Math.abs(n.x - x) < 4);
  let y = 8;
  while (near.some((n) => Math.abs(n.y - y) < 6)) y += 9;
  const pin: Pin = { id: uid('n'), on, x, y, text: '', made: Date.now(), ...(sub !== undefined && { sub }) };
  update((d) => void (d.pins ??= []).push(pin));
  panel.value = 'notes';
  activePin.value = pin.id;
}
export const setPin = (id: string, fn: (n: Draft<Pin>) => void, coalesce?: string) =>
  update((d) => {
    const n = d.pins?.find((q) => q.id === id);
    if (n) fn(n);
  }, { coalesce });
export const deletePin = (id: string) => update((d) => void (d.pins = d.pins?.filter((n) => n.id !== id)));

/** Where a note's page is in the book now: its page number, or null for the cover or a page that is gone. */
export function pinPage(n: Pin): number | null {
  const l = layout.value, first = l?.firstPage[n.on];
  if (first === undefined) return null;
  const run = l!.pages.filter((p) => p.entryId === n.on).length;
  return first + Math.min(n.sub ?? 0, Math.max(0, run - 1));
}

// ---------- versions ----------

/** Pictures an older copy of the book has and this one lacks, made ready to show. */
export async function picturesOf(was: Book) {
  const lost = Object.fromEntries(Object.entries(was.assets).filter(([id]) => !book.value?.assets[id] && !hasPreview(id)));
  if (Object.keys(lost).length) await loadAssetUrls({ ...was, assets: lost }, true);
}

/** Put a saved version back. The book as it was is kept as a version too, and Undo works as well. */
export async function restoreVersion(v: VersionInfo) {
  const now = book.value;
  if (!now) return;
  const was = await versionBook(v.id);
  await saveVersion(now, `Before going back to “${v.name}”`, 'auto');
  await picturesOf(was);
  select('', []);
  update((d) => {
    for (const k of Object.keys(d)) if (!(k in was)) delete (d as unknown as Record<string, unknown>)[k];
    Object.assign(d, was, { id: now.id });
  });
  notify(`Back to “${v.name}”.`, 'ok');
}

/** Put one page, or the cover, back as an older copy of the book has it. */
export function restorePage(was: Book, id: string) {
  select('', []);
  update((d) => putPageBack(d as Book, was, id));
  notify('Put back as it was. Undo takes it away again.', 'ok');
}

// ---------- words ----------

export function addWords(words: string[]) {
  update((d) => {
    const c = (d.checked ??= {});
    c.words = [...new Set([...(c.words ?? []), ...words])];
  });
}
/** Change one word everywhere it is written just so. */
export function replaceWord(word: string, to: string) {
  let n = 0;
  update((d) => void (n = replaceInBook(d as Book, word, to, { matchCase: true, wholeWord: true })));
  if (n) notify(`Changed “${word}” to “${to}” in ${n} ${n === 1 ? 'place' : 'places'}.`, 'ok');
}
export function forgetWord(word: string) {
  update((d) => void (d.checked!.words = d.checked!.words!.filter((w) => w !== word)));
}
export function leaveFinding(f: Finding) {
  update((d) => void ((d.checked ??= {}).fine ??= []).push(f.id));
}
export function settleFinding(f: Finding, as?: string) {
  let n = 0;
  update((d) => void (n = settle(d as Book, f, as)));
  notify(n ? `Changed ${n} ${n === 1 ? 'place' : 'places'}. Undo puts ${n === 1 ? 'it' : 'them'} back.` : 'Nothing needed changing.', 'ok');
}

// ---------- colours ----------

export function changeColour(from: string, to: string, only?: ReadonlySet<string>) {
  let n = 0;
  update((d) => void (n = swapColour(d as Book, from, to, only)));
  notify(n ? `Changed in ${n.toLocaleString()} ${n === 1 ? 'place' : 'places'}. Undo puts it back.` : 'That colour is not on those pages.', n ? 'ok' : undefined);
  return n;
}

// ---------- one item on many pages ----------

/** Put the chosen item on other pages, or change which pages have it. `on` lists page numbers from 0. */
export function repeatChosen(on: number[], how: Omit<RepeatPlan, 'pages'>) {
  const b = book.value, l = layout.value, p = profile.value, { scope, ids } = selection.value;
  if (!b || !l || !p || ids.length !== 1) return;
  const pages = [...new Set(on)].flatMap((i) => {
    const inst = l.pages[i], e = inst && !inst.blank ? b.pages[inst.entryIndex] : null;
    return e?.type === 'design' ? [{ id: e.id, side: inst.side }] : [];
  });
  let n = 0;
  update((d) => void (n = repeatOn(d as Book, scope, ids[0], { ...how, pages }, sideOfEntry(scope), p.trim)));
  notify(n > 1 ? `On ${n} pages now. Change it on one and it changes on all of them.` : 'On this page only.', 'ok');
}
export function unlinkChosen() {
  updateSelected((e) => void delete e.repeat);
  notify('This one is on its own now. The others stay joined.');
}
export function removeRepeats(id: string) {
  const n = book.value ? pagesWith(book.value, id).length : 0;
  select(selection.value.scope, []);
  update((d) => takeOffAll(d as Book, id));
  notify(`Taken off ${n} pages. Undo puts it back.`, 'ok');
}

// ---------- layouts of your own ----------

/** Keep a page as a layout, with its facing page if asked. */
export async function saveAsLayout(ids: string[], name: string, pictures: boolean) {
  const b = book.value, p = profile.value;
  if (!b || !p) return;
  const pages = ids.map((id) => b.pages.find((e) => e.id === id)).filter((e): e is DesignPage => e?.type === 'design');
  if (!pages.length) return;
  await keepLayout(layoutFrom(b, pages, name, p.trim, p.bleed, pictures));
}

// ---------- images ----------

export async function uploadImages(files: FileList | File[]): Promise<string[]> {
  const ids: string[] = [];
  const list = [...files].filter((f) => /^image\/(jpeg|png|webp|gif|svg\+xml)$/.test(f.type));
  if (!list.length) {
    notify('Choose JPEG, PNG or WebP images.', 'error');
    return ids;
  }
  notify(`Adding ${list.length} image${list.length > 1 ? 's' : ''}…`);
  for (const f of list) {
    try {
      const { w, h } = await imageSize(f);
      const id = uid('a');
      await storeImage(id, f, f.type);
      update((d) => {
        d.assets[id] = { id, name: f.name.replace(/\.[^.]+$/, ''), type: f.type, w, h };
      });
      ids.push(id);
    } catch {
      notify(`Could not read ${f.name}.`, 'error');
    }
  }
  if (ids.length) notify(`Added ${ids.length} image${ids.length > 1 ? 's' : ''}.`, 'ok');
  return ids;
}

/** Put an image in the selected picture frame, or on the page as a new picture. */
export function placeImage(assetId: string, at?: { scope: string; x: number; y: number }) {
  const b = book.value!;
  const a = b.assets[assetId];
  const sel = selectedElements.value;
  if (!at && sel.length === 1 && sel[0].type === 'image') {
    updateSelected((e) => {
      const img = e as Draft<ImageElement>;
      img.assetId = assetId;
      img.zoom = 1;
      img.panX = img.panY = 0;
    });
    return;
  }
  const area = placementArea();
  const k = Math.min(area.w / a.w, area.h / a.h);
  const w = a.w * k;
  const h = a.h * k;
  const box = at ? { x: at.x - w / 2, y: at.y - h / 2, w, h } : { x: area.x + (area.w - w) / 2, y: area.y + (area.h - h) / 2, w, h };
  addElement(imageEl(box, { assetId }), at?.scope);
}

/** Drop an image onto a picture frame. */
export function setFrameImage(scope: string, id: string, assetId: string) {
  checkpoint();
  updateElement(scope, id, (e) => {
    if (e.type !== 'image') return;
    e.assetId = assetId;
    e.zoom = 1;
    e.panX = e.panY = 0;
  });
  select(scope, [id]);
}

export function assetUsage(b: Book): Record<string, number> {
  const count: Record<string, number> = {};
  const all = [...b.cover.elements, ...b.pages.flatMap((p) => (p.type === 'design' ? p.elements : []))];
  for (const e of all) if (e.type === 'image' && e.assetId) count[e.assetId] = (count[e.assetId] ?? 0) + 1;
  for (const p of b.pages) if (p.type === 'flow') for (const m of p.markdown.matchAll(/\(asset:([\w-]+)\)/g)) count[m[1]] = (count[m[1]] ?? 0) + 1;
  return count;
}
