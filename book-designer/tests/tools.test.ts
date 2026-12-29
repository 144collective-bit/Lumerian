import { produce } from 'immer';
import { describe, expect, it } from 'vitest';
import { around, isBackdrop, lineUp, picked, spaceEvenly, units, withGroups } from '../src/model/arrange';
import { designPage, flowSection, imageEl, newBook, para, shapeEl, solid, textEl } from '../src/model/defaults';
import { findInBook, matchesIn, replaceInBook, replaceInHtml, wordsOf } from '../src/model/find';
import { giveLook, lookOf } from '../src/model/look';
import type { Book, Element } from '../src/model/types';

const any = { matchCase: false, wholeWord: false };
const at = (x: number, y: number, w = 10, h = 10) => ({ x, y, w, h });
const text = (html: string) => textEl(at(0, 0, 50, 20), html);

describe('find', () => {
  it('finds words whatever their case, quotes and spaces', () => {
    expect(matchesIn('The Fool’s step. the fool', 'the fool', any)).toEqual([[0, 8], [17, 25]]);
    expect(matchesIn('The Fool’s step', "fool's", any)).toEqual([[4, 10]]);
    expect(matchesIn('The\u00a0Fool', 'the fool', any)).toHaveLength(1);
    expect(matchesIn('one\ntwo', 'one two', any)).toHaveLength(1);
    expect(matchesIn('one\n\ntwo', 'one two', any)).toHaveLength(0);
    expect(matchesIn('a.b axb', 'a.b', any)).toEqual([[0, 3]]);
    expect(matchesIn('anything', '  ', any)).toEqual([]);
  });
  it('keeps to the case or to whole words when asked', () => {
    expect(matchesIn('Cup cup cups', 'cup', { matchCase: true, wholeWord: false })).toEqual([[4, 7], [8, 11]]);
    expect(matchesIn('Cup cup cups', 'cup', { matchCase: false, wholeWord: true })).toEqual([[0, 3], [4, 7]]);
    expect(matchesIn('éclair clair', 'clair', { matchCase: false, wholeWord: true })).toEqual([[7, 12]]);
  });
  it('reads a text box as its words', () => {
    expect(wordsOf(text('<p>A <strong>bold</strong> &amp; new</p><p>line<br>two</p>'))).toBe('A bold & new\u2029line\ntwo\u2029');
  });
});

describe('replace', () => {
  const swap = (html: string, find: string, by: string) => replaceInHtml(html, matchesIn(wordsOf(text(html)), find, any), by);
  it('keeps the formatting around and inside a match', () => {
    expect(swap('<p>The <em>Fool</em> steps</p>', 'fool', 'Magician')).toBe('<p>The <em>Magician</em> steps</p>');
    expect(swap('<p>The <em>Fo</em>ol steps</p>', 'fool', 'Sun')).toBe('<p>The <em>Sun</em> steps</p>');
    expect(swap('<p>the <strong>Sun</strong></p>', 'the sun', 'Moon')).toBe('<p>Moon</p>');
    expect(swap('<p>cat cat cat</p>', 'cat', 'catalogue')).toBe('<p>catalogue catalogue catalogue</p>');
  });
  it('writes signs safely and sets apostrophes', () => {
    expect(swap('<p>A &amp; B</p>', 'a & b', '<b> & c')).toBe('<p>&lt;b&gt; &amp; c</p>');
    expect(swap('<p>dont</p>', 'dont', "don't")).toBe('<p>don’t</p>');
    expect(swap('<p>keep me</p>', 'me', '')).toBe('<p>keep </p>');
  });
  it('never joins two paragraphs', () => {
    expect(swap('<p>one</p><p>two</p>', 'one two', 'x')).toBe('<p>one</p><p>two</p>');
  });

  const book = (): Book => {
    const b = newBook();
    b.assets = {};
    b.pages = [
      designPage({ id: 'p1', tocTitle: 'The Moon', elements: [text('<p>The Moon</p>'), text('<p>Moon and moon</p>'), shapeEl(at(0, 0))] }),
      flowSection({ id: 'f1', title: 'Moonrise', label: 'Chapter 1', markdown: 'The moon rose.\n\n![Moon](asset:moon1)\n\nA moon.' }),
    ];
    b.cover.elements = [text('<p>Moon Book</p>')];
    return b;
  };
  it('goes through pages, contents names, chapters and the cover', () => {
    const hits = findInBook(book(), 'moon', any);
    expect(hits.map((h) => `${h.scope}:${h.kind}:${h.n}`)).toEqual(['p1:text:0', 'p1:text:0', 'p1:text:1', 'p1:contents:0', 'f1:title:0', 'f1:chapter:0', 'f1:chapter:1', 'f1:chapter:2', 'cover:text:0']);
    expect(hits[5]).toMatchObject({ before: 'The ', match: 'moon' });
  });
  it('changes one match, or all, without touching the original or a picture’s name', () => {
    const b = book(), hits = findInBook(b, 'moon', any);
    const one = produce(b, (d) => void expect(replaceInBook(d as Book, 'moon', 'Sun', any, hits[2])).toBe(1));
    expect((one.pages[0] as any).elements[1].html).toBe('<p>Moon and Sun</p>');
    expect(findInBook(one, 'moon', any)).toHaveLength(8);
    const all = produce(b, (d) => void expect(replaceInBook(d as Book, 'moon', 'Sun', any)).toBe(9));
    expect(findInBook(all, 'moon', any)).toHaveLength(0);
    expect((all.pages[1] as any).markdown).toContain('![Sun](asset:moon1)');
    expect(findInBook(b, 'moon', any)).toHaveLength(9);
  });
});

describe('choosing and arranging', () => {
  const box = (id: string, x: number, y: number, w = 10, h = 10, more: object = {}): Element => ({ ...shapeEl(at(x, y, w, h)), id, ...more });
  const page = { w: 100, h: 100 };
  it('chooses a whole group', () => {
    const els = [box('a', 0, 0, 10, 10, { group: 'g' }), box('b', 20, 0, 10, 10, { group: 'g' }), box('c', 40, 0)];
    expect(withGroups(els, ['a']).sort()).toEqual(['a', 'b']);
    expect(withGroups(els, ['c'])).toEqual(['c']);
    expect(units(els)).toHaveLength(2);
  });
  it('picks what a drawn box touches, never the backdrop or a box it is inside', () => {
    const els = [box('scene', 0, 0, 100, 100), box('panel', 5, 5, 60, 60), box('a', 10, 10), box('b', 30, 10), box('far', 80, 80), box('pinned', 12, 12, 5, 5, { locked: true })];
    expect(isBackdrop(els[0], page)).toBe(true);
    expect(picked(els, at(8, 8, 25, 10), page)).toEqual(['a', 'b']);
  });
  it('spaces items evenly, a group as one', () => {
    const els = [box('a', 0, 0), box('b', 12, 0), box('c', 90, 0)];
    const m = spaceEvenly(els, 'x');
    expect([...m.values()].map((v) => +v.dx.toFixed(3))).toEqual([0, 33, 0]);
    expect(spaceEvenly(els.slice(0, 2), 'x').size).toBe(0);
    const g = [box('a', 0, 0), box('b', 12, 0, 5, 10, { group: 'g' }), box('c', 17, 0, 5, 10, { group: 'g' }), box('d', 90, 0)];
    const n = spaceEvenly(g, 'x');
    expect(n.get('b')).toEqual(n.get('c'));
    expect(n.get('b')!.dx).toBeCloseTo(33);
  });
  it('lines items up with each other', () => {
    const els = [box('a', 5, 0), box('b', 20, 30, 20, 10)];
    expect(lineUp(els, 'left').get('b')!.dx).toBe(-15);
    expect(lineUp(els, 'right').get('a')!.dx).toBe(25);
    expect(lineUp(els, 'vcenter').get('a')!.dy).toBe(15);
    expect(around([at(0, 0), at(20, 5)])).toEqual({ x: 0, y: 0, w: 30, h: 15 });
  });
});

describe('looks', () => {
  it('carries type, colour and panel between text boxes, and leaves words and place', () => {
    const a = textEl(at(0, 0), para('A'), 'title', { color: '#ff0000', align: 'center', fill: solid('#112233'), padding: 3 });
    const b = textEl(at(50, 50), para('B'), 'body', { sizePt: 9 });
    giveLook(b, lookOf(a));
    expect(b).toMatchObject({ styleId: 'title', color: '#ff0000', align: 'center', padding: 3, fill: { type: 'solid', color: '#112233' }, x: 50, html: para('B') });
    expect(b).not.toHaveProperty('sizePt');
  });
  it('gives each kind the parts it has', () => {
    const s = shapeEl(at(0, 0), { stroke: { width: 1, color: '#c9a35c' }, radius: 40, fill: solid('#000000') });
    const p = imageEl(at(0, 0, 20, 30)), t = textEl(at(0, 0), para('T'), 'body');
    giveLook(p, lookOf(s));
    expect(p.border).toEqual({ width: 1, color: '#c9a35c' });
    expect(p.radius).toBe(10);
    giveLook(t, lookOf(s));
    expect(t.styleId).toBe('body');
    expect(t.fill).toEqual(solid('#000000'));
    giveLook(t, lookOf(shapeEl(at(0, 0), { shape: 'ornament', fill: solid('#ffffff') })));
    expect(t.fill).toEqual(solid('#000000'));
  });
});
