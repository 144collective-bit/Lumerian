import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addPin, deleteEntry, duplicateSelected, groupSelected, lineUpSelected, moveEntries, spaceSelected, ungroupSelected } from '../src/editor/actions';
import { designPage, newBook, textEl } from '../src/model/defaults';
import type { DesignPage } from '../src/model/types';
import type { BookLayout } from '../src/render/layout';
import { activeEntry, book, layout, redo, resetHistory, select, selection, undo, view } from '../src/store/state';

// The store saves on a timer, which it takes from the window.
vi.stubGlobal('window', globalThis);

const box = (x: number, y: number) => textEl({ x, y, w: 10, h: 10 }, '<p>x</p>');
const first = () => book.value!.pages[0] as DesignPage;
const names = () => book.value!.pages.map((p) => (p as DesignPage).name).join('');

beforeEach(() => {
  const b = newBook();
  book.value = { ...b, pages: 'ABCDEF'.split('').map((name) => ({ ...designPage(), name, elements: name === 'A' ? [box(10, 10), box(40, 25), box(100, 60)] : [] })) };
  resetHistory();
  view.value = { kind: 'spread', index: 0 };
  activeEntry.value = first().id;
});

describe('several items at once', () => {
  const all = () => select(first().id, first().elements.map((e) => e.id));
  it('groups, copies as a group of its own, and ungroups', () => {
    all();
    groupSelected();
    const g = first().elements[0].group;
    expect(g).toBeTruthy();
    expect(first().elements.every((e) => e.group === g)).toBe(true);
    duplicateSelected();
    const copies = first().elements.slice(3);
    expect(copies).toHaveLength(3);
    expect(new Set(copies.map((e) => e.group)).size).toBe(1);
    expect(copies[0].group).not.toBe(g);
    ungroupSelected();
    expect(first().elements.slice(3).some((e) => e.group)).toBe(false);
    expect(first().elements.slice(0, 3).every((e) => e.group === g)).toBe(true);
  });
  it('spaces and lines up in one step that undo takes back', () => {
    all();
    spaceSelected('x');
    expect(first().elements.map((e) => e.x)).toEqual([10, 55, 100]);
    lineUpSelected('top');
    expect(first().elements.map((e) => e.y)).toEqual([10, 10, 10]);
    undo();
    undo();
    expect(first().elements.map((e) => [e.x, e.y])).toEqual([[10, 10], [40, 25], [100, 60]]);
    redo();
    expect(first().elements[1].x).toBe(55);
  });
});

describe('the order of the pages', () => {
  const id = (n: string) => book.value!.pages.find((p) => (p as DesignPage).name === n)!.id;
  it('moves facing pages together, forward, back and to the end', () => {
    moveEntries([id('B'), id('C')], id('F'));
    expect(names()).toBe('ADEBCF');
    moveEntries([id('B'), id('C')], id('A'));
    expect(names()).toBe('BCADEF');
    moveEntries([id('B')], null);
    expect(names()).toBe('CADEFB');
  });
});

describe('notes', () => {
  it('belong to a page, move with it and go with it', () => {
    layout.value = { pages: book.value!.pages.map((_, index) => ({ index, entryIndex: index, sub: 0, blank: false, side: index % 2 ? 'left' : 'right' })) } as unknown as BookLayout;
    addPin();
    const pin = book.value!.pins![0];
    expect(pin.on).toBe(first().id);
    moveEntries([pin.on], null);
    expect(book.value!.pins![0].on).toBe(book.value!.pages.at(-1)!.id);
    deleteEntry(pin.on);
    expect(book.value!.pins ?? []).toHaveLength(0);
    expect(selection.value.ids).toHaveLength(0);
  });
});
