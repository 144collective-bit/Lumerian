import aff from '../node_modules/dictionary-en-gb/index.aff?raw';
import dic from '../node_modules/dictionary-en-gb/index.dic?raw';
import { unzipSync, strFromU8 } from 'fflate';
import { produce } from 'immer';
import nspell from 'nspell';
import { describe, expect, it } from 'vitest';
import { coloursOf, readColour, swapColour } from '../src/model/colours';
import { compareBooks, putPageBack, wordChanges } from '../src/model/compare';
import { inconsistencies, settle, spellingKey } from '../src/model/consistency';
import { designPage, flowSection, imageEl, newBook, shapeEl, solid, textEl } from '../src/model/defaults';
import { textsOf } from '../src/model/find';
import { asTemplate, layoutFrom, takeIn } from '../src/model/ownLayouts';
import { picturePdf } from '../src/model/pdf';
import { pagesWith, readPages, repeatOn, syncRepeats, takeOffAll } from '../src/model/repeat';
import { doubts, spellable } from '../src/model/spelling';
import type { Book, DesignPage, Element } from '../src/model/types';
import { thinOut } from '../src/store/versions';
import { parasOf, readingOrder, wordFile } from '../src/model/wordFile';

const at = (x: number, y: number, w = 10, h = 10) => ({ x, y, w, h });
const text = (html: string, id?: string) => ({ ...textEl(at(0, 0, 50, 20), html), ...(id && { id }) });
const bookOf = (...words: string[]): Book => ({ ...newBook(), pages: words.map((w, i) => designPage({ id: `p${i}`, elements: [text(`<p>${w}</p>`, `t${i}`)] })) });
const all = (b: Book) => textsOf(b).map((t) => t.text.replace(/\u2029/g, '')).join('|');
const els = (b: Book, i: number) => (b.pages[i] as DesignPage).elements;

describe('versions kept by the clock', () => {
  it('keeps the last six, then one a day for a fortnight, and never touches one saved by hand', () => {
    const now = new Date(2026, 5, 20, 18).getTime(), hour = 3600_000, day = 24 * hour;
    const timed = [0, 1, 2, 3, 4, 5, 6, 7].map((h) => ({ id: `h${h}`, at: now - h * hour, timed: true }));
    const older = [1, 1.1, 2, 13, 15, 40].map((d) => ({ id: `d${d}`, at: now - d * day, timed: true }));
    const mine = [{ id: 'mine', at: now - 90 * day }, { id: 'mine2', at: now - 7.5 * hour }];
    expect(thinOut([...older, ...mine, ...timed], now).sort()).toEqual(['d1.1', 'd15', 'd40', 'h6', 'h7']);
    expect(thinOut(mine, now)).toEqual([]);
  });
});

describe('spelling', () => {
  const gb = nspell(aff, dic);
  it('takes the words that can be spelt', () => {
    expect(spellable('The Fool’s 1st step, XIV, a self-made “way” at www.example.com or me@x.org')).toEqual(['The', 'Fool', 'step', 'self', 'made', 'way', 'at', 'or']);
    expect(spellable('A [link](http://a.b/colr) and ![art](asset:qqzz)[^nte] <br>')).toEqual(['link', 'and', 'art']);
    expect(spellable('אלף α don’t')).toEqual(["don't"]);
  });
  it('lists what the dictionary does not have, rarest first, less what the book knows', () => {
    const b = bookOf('Kether is colour. Kether recieves.', 'Kether’s light, KETHER, yods, Yods');
    expect(doubts(b, gb).map((d) => `${d.word} ${d.count}`)).toEqual(['KETHER 1', 'recieves 1', 'yods 1', 'Yods 1', 'Kether 3']);
    expect(doubts({ ...b, checked: { words: ['Kether', 'yods'] } }, gb).map((d) => d.word)).toEqual(['recieves']);
    expect(gb.suggest('recieves')).toContain('receives');
  });
});

describe('consistency', () => {
  const found = (b: Book) => inconsistencies(b).map((f) => `${f.kind}: ${f.forms.map((x) => `${x.text} ${x.count}`).join(', ')}`);
  it('knows two spellings of a word, and two words that only look alike', () => {
    for (const [a, b] of [['colour', 'color'], ['realise', 'realize'], ['organisation', 'organization'], ['travelled', 'traveled'], ['centre', 'center'], ['grey', 'gray'], ['Kabbalah', 'Qabalah'], ['Lévi', 'Levi'], ['analyse', 'analyze']]) expect(spellingKey(a), a).toBe(spellingKey(b));
    for (const [a, b] of [['four', 'for'], ['hour', 'hor'], ['prise', 'prize'], ['filled', 'filed'], ['tour', 'tor']]) expect(spellingKey(a), a).not.toBe(spellingKey(b));
  });
  it('finds what is written two ways', () => {
    expect(found(bookOf('A colour, a Colour and a color', 'The well-being and wellbeing'))).toEqual(['spelling: colour 2, color 1', 'hyphen: well-being 1, wellbeing 1']);
    expect(found(bookOf('On the Tree of Life and the Tree of Life', 'a tree of life here', 'Tree Of Life', 'TREE OF LIFE'))).toEqual(['capitals: Tree of Life 2, tree of life 1']);
    expect(found(bookOf('Daily Life', 'In daily life'))).toEqual([]);
  });
  it('finds slips, and leaves alone what is meant', () => {
    expect(found(bookOf('Paris in the the spring. He had had  enough , it’s "so"', 'I  ·  II', 'What ? no'))).toEqual(['doubled: the the 1', 'spaces: Two spaces between words 1', 'spaces: A space before a comma or full stop 2', 'quotes: Straight opening quotes (") 1', 'quotes: Straight closing quotes (") 1']);
  });
  it('settles on one way, keeping first capitals, and puts slips right', () => {
    const go = (b: Book, as?: string) => produce(b, (d) => void inconsistencies(b).forEach((f) => settle(d as Book, f, as)));
    expect(all(go(bookOf('Color of colour, COLOR'), 'colour'))).toBe('Colour of colour, COLOUR');
    expect(all(go(bookOf('Trees. The Tree of Life', 'on the Tree of Life', 'a tree of life'), 'tree of life'))).toBe('Trees. The Tree of Life|on the tree of life|a tree of life');
    expect(all(go(bookOf('Paris in the the spring  time , it\'s "so"')))).toBe('Paris in the spring time, it’s “so”');
    expect(inconsistencies({ ...bookOf('color colour'), checked: { fine: ['spelling:color'] } })).toEqual([]);
  });
});

describe('comparing two versions', () => {
  const read = (p: ReturnType<typeof wordChanges>) => p.map(([h, w]) => (h === 'same' ? w : `${h === 'in' ? '+' : '-'}[${w}]`)).join('');
  it('marks the words that changed', () => {
    expect(read(wordChanges('The old card shows a man', 'The new card shows a man'))).toBe('The -[old]+[new] card shows a man');
    expect(read(wordChanges('one two', 'one two three'))).toBe('one two+[ three]');
    expect(read(wordChanges('a big red dog ran', 'a small dog ran'))).toBe('a -[big red]+[small] dog ran');
    expect(read(wordChanges('', 'new'))).toBe('+[new]');
    const long = Array.from({ length: 3000 }, (_, i) => `w${i}`);
    expect(read(wordChanges(long.join(' '), long.map((w, i) => (i === 1500 ? 'X' : w)).join(' '))).length).toBeGreaterThan(9000);
  });
  it('keeps every word of both texts, whatever they are', () => {
    let seed = 7;
    const r = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 300; i++) {
      const t = () => Array.from({ length: r(9) }, () => 'abcd'[r(4)]).join(' ');
      const a = t(), b = t(), d = wordChanges(a, b);
      expect(d.filter(([h]) => h !== 'in').map(([, w]) => w).join(''), `${a} / ${b}`).toBe(a);
      expect(d.filter(([h]) => h !== 'out').map(([, w]) => w).join(''), `${a} / ${b}`).toBe(b);
    }
  });
  const was: Book = { ...bookOf('One', 'Two', 'Three', 'Four'), updated: 1 };
  it('lists the pages that changed, came, went and moved', () => {
    const now = produce(was, (d) => {
      els(d as Book, 0)[0].x = 5;
      (els(d as Book, 1)[0] as any).html = '<p>Two more</p>';
      d.pages.splice(2, 1);
      d.pages.push(designPage({ id: 'new' }));
      d.margins.top = 30;
    });
    const c = compareBooks(was, now);
    expect(c.pages.map((p) => `${p.id} ${p.how}`)).toEqual(['p0 changed', 'p1 changed', 'p2 removed', 'new added']);
    expect(c.pages[0].other).toEqual(['Text box moved or resized']);
    expect(read(c.pages[1].words[0])).toBe('Two+[ more]');
    expect(c.book).toEqual(['Margins']);
    expect(compareBooks(was, structuredClone(was))).toEqual({ pages: [], book: [] });
    const turned = produce(was, (d) => void d.pages.unshift(d.pages.pop()!));
    expect(compareBooks(was, turned).pages.map((p) => `${p.id} ${p.how}`)).toEqual(['p3 moved']);
  });
  it('puts one page back', () => {
    const now = produce(was, (d) => void (d.pages.splice(1, 1), ((els(d as Book, 0)[0] as any).html = '<p>X</p>')));
    expect(all(produce(now, (d) => putPageBack(d as Book, was, 'p1')))).toBe('X|Two|Three|Four');
    expect(all(produce(now, (d) => putPageBack(d as Book, was, 'p0')))).toBe('One|Three|Four');
  });
});

describe('colours', () => {
  const b: Book = { ...bookOf('x', 'y'), swatches: ['#FF0000'] };
  b.styles = { ...b.styles, body: { ...b.styles.body, color: '#ff0000' } };
  els(b, 0).push(shapeEl(at(0, 0), { fill: { type: 'linear', angle: 0, from: '#ff000080', to: '#00f' } }), imageEl(at(0, 0), { border: { width: 0, color: '#ff0000' } }));
  it('reads colours however they are written', () => {
    expect(['#ABC', '#aabbcc80', 'rgb(1, 2, 3)', 'rgba(255,0,0,.5)', 'red', undefined].map(readColour)).toEqual([['#aabbcc', ''], ['#aabbcc', '80'], ['#010203', ''], ['#ff0000', '80'], null, null]);
    expect(coloursOf(b).find((c) => c.rgb === '#ff0000')!.count).toBe(3);
  });
  it('changes one everywhere, through the text styles', () => {
    const n = structuredClone(b);
    expect(swapColour(n, '#ff0000', '#00aa00')).toBe(3);
    expect([n.styles.body.color, n.swatches[0], (els(n, 0)[1] as any).fill.from, (els(n, 0)[0] as any).color]).toEqual(['#00aa00', '#00aa00', '#00aa0080', undefined]);
  });
  it('changes one on some pages, and leaves the style alone', () => {
    const n = structuredClone(b);
    expect(swapColour(n, '#ff0000', '#00aa00', new Set(['p1']))).toBe(1);
    expect([n.styles.body.color, n.swatches[0], (els(n, 1)[0] as any).color, (els(n, 0)[1] as any).fill.from]).toEqual(['#ff0000', '#FF0000', '#00aa00', '#ff000080']);
  });
});

describe('one item on many pages', () => {
  const W = 200, page = { w: 200, h: 200 }, side = (i: number) => (i % 2 ? 'left' : 'right') as 'left' | 'right';
  const start = () => {
    const b = bookOf('a', 'b', 'c', 'd');
    els(b, 0).push({ ...shapeEl(at(10, 20, 30, 40)), id: 'star', rotation: 30 });
    els(b, 1).unshift(shapeEl(at(0, 0, 200, 200)));
    return produce(b, (d) => void repeatOn(d as Book, 'p0', 'star', { pages: [1, 2, 3].map((i) => ({ id: `p${i}`, side: side(i) })), mirror: true, behind: true }, 'right', page));
  };
  const star = (b: Book, i: number) => els(b, i).find((e) => e.repeat)!;
  it('puts it on the pages, mirrored on facing ones and behind the words', () => {
    const b = start();
    expect(pagesWith(b, star(b, 0).repeat!.id)).toEqual(['p0', 'p1', 'p2', 'p3']);
    expect([star(b, 1).x, star(b, 1).rotation, star(b, 2).x]).toEqual([160, 330, 10]);
    expect(els(b, 1).indexOf(star(b, 1))).toBe(1);
    expect(els(b, 2).indexOf(star(b, 2))).toBe(0);
  });
  it('makes a change to one on them all, from either side', () => {
    const b = start(), n = syncRepeats(b, produce(b, (d) => void Object.assign(star(d as Book, 1), { x: 150, opacity: 0.5 })), W);
    expect([0, 1, 2, 3].map((i) => [star(n, i).x, star(n, i).opacity])).toEqual([[20, 0.5], [150, 0.5], [20, 0.5], [150, 0.5]]);
    expect(new Set([0, 1, 2, 3].map((i) => star(n, i).id)).size).toBe(4);
    expect(els(n, 0)[0]).toBe(els(b, 0)[0]);
    const words = produce(b, (d) => void ((els(d as Book, 0)[0] as any).html = '<p>z</p>'));
    expect(syncRepeats(b, words, W)).toBe(words);
  });
  it('changes which pages have it, and takes it off', () => {
    const b = start(), id = star(b, 0).repeat!.id;
    const fewer = produce(b, (d) => void repeatOn(d as Book, 'p1', star(d as Book, 1).id, { pages: [{ id: 'p3', side: 'left' }], mirror: true, behind: false }, 'left', page));
    expect(pagesWith(fewer, id)).toEqual(['p1', 'p3']);
    expect([star(fewer, 1).x, star(fewer, 3).x]).toEqual([160, 160]);
    expect(pagesWith(produce(b, (d) => takeOffAll(d as Book, id)), id)).toEqual([]);
  });
  it('reads page numbers as they are typed', () => {
    expect(readPages('1-3, 8', 10)).toEqual([1, 2, 3, 8]);
    expect(readPages('9 – , 2', 11)).toEqual([2, 9, 10, 11]);
    expect(readPages('3 to 4', 11)).toEqual([3, 4]);
    expect([readPages('x', 9), readPages('5-2', 9), readPages('', 9), readPages('20', 9)]).toEqual([null, null, null, null]);
  });
});

describe('layouts of your own', () => {
  const trim = { w: 200, h: 200 }, ctx = (b: Book, W: number, H: number, bleed = 3) => ({ W, H, b: bleed, side: 'right' as const, m: { l: 10, r: 10, t: 10, b: 10 }, book: b });
  const b = bookOf('x');
  b.styles.mine = { ...b.styles.body, id: 'mine', name: 'Mine' };
  b.assets = { a1: { id: 'a1', name: 'a', type: 'image/png', w: 10, h: 10 } };
  els(b, 0).splice(0, 1, { ...text('<p>x</p>'), styleId: 'mine', sizePt: 20, x: 20, y: 40, w: 100, h: 20, group: 'g', repeat: { id: 'r' }, built: 'x' } as Element, imageEl({ x: -3, y: -3, w: 206, h: 206 }, { assetId: 'a1', group: 'g' }));
  it('comes back the same, with ids of its own', () => {
    const r = asTemplate(layoutFrom(b, [b.pages[0] as DesignPage], 'L', trim, 3, true)).build(ctx(b, 200, 200)), [t, i] = r.elements as any[];
    expect([t.x, t.w, t.sizePt, t.repeat, t.built, i.assetId]).toEqual([20, 100, 20, undefined, undefined, 'a1']);
    expect(t.id).not.toBe(els(b, 0)[0].id);
    expect([t.group === i.group, t.group === 'g']).toEqual([true, false]);
  });
  it('fits another page size, keeping the bleed', () => {
    const r = asTemplate(layoutFrom(b, [b.pages[0] as DesignPage], 'L', trim, 3, false)).build(ctx(b, 100, 300, 5)), [t, i] = r.elements as any[];
    expect([t.x, t.y, t.w, t.h, t.sizePt]).toEqual([10, 60, 50, 30, 10]);
    expect([i.x, i.y, i.w, i.h, i.assetId].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v))).toEqual([-5, -5, 110, 310, null]);
  });
  it('brings the styles and pictures a book lacks', () => {
    const other = newBook(), l = layoutFrom(b, [b.pages[0] as DesignPage], 'L', trim, 3, true);
    takeIn(other, asTemplate(l).needs);
    expect([other.styles.mine.name, other.assets.a1.w]).toEqual(['Mine', 10]);
  });
});

describe('files', () => {
  it('reads the words of a box as paragraphs', () => {
    expect(parasOf('<p>A <strong>b</strong> &amp;<br>c</p><p> </p><ul><li>d</li></ul>').map((p) => p.runs.map((r) => (r.br ? '/' : r.b ? `*${r.text}*` : r.text)).join(''))).toEqual(['A *b* &/c', '• d']);
  });
  it('orders boxes as they are read', () => {
    const box = (id: string, x: number, y: number, w: number, h: number) => ({ id, x, y, w, h });
    const order = (b: ReturnType<typeof box>[]) => readingOrder(b).map((x) => x.id).join('');
    expect(order([box('d', 60, 40, 40, 20), box('b', 0, 15, 40, 20), box('a', 0, 0, 100, 10), box('c', 0, 40, 40, 20), box('e', 60, 15, 40, 20)])).toBe('abced');
    expect(order([box('c', 60, 13, 40, 9), box('a', 0, 0, 58, 9), box('b', 60, 0, 40, 9), box('d', 0, 13, 58, 9)])).toBe('abdc'.replace('dc', 'dc'));
  });
  it('writes a Word file with every page and chapter', async () => {
    const b: Book = { ...bookOf('One & <em>two</em>'), pages: [designPage({ id: 'p0', name: 'The Fool', elements: [text('<p>One &amp; <em>two</em></p>'), text('<p>12</p>', 'n')] }), designPage({ id: 'bare' }), flowSection({ id: 'f', title: 'Next', label: 'Chapter 1', markdown: 'Some *text* here.\n\n![pic](asset:x)' })] };
    const zip = unzipSync(new Uint8Array(await wordFile(b, (id) => (id === 'p0' ? 4 : 5)).arrayBuffer())), doc = strFromU8(zip['word/document.xml']);
    const said = doc.split('</w:p>').map((p) => p.replace(/<[^>]*>/g, '')).filter(Boolean);
    expect(said.filter((x) => !x.startsWith('Every page’s words'))).toEqual(['Untitled Book', 'Page 4, The Fool', 'One &amp; two', 'Chapter 1: Next', 'Some text here.', 'pic']);
    expect(doc).toContain('<w:rPr><w:i/></w:rPr><w:t xml:space="preserve">two</w:t>');
  });
  it('writes a PDF that says where everything is', async () => {
    const jpeg = new Uint8Array([255, 216, 255, 217, 0, 1]);
    const pdf = picturePdf([0, 1].map(() => ({ jpeg, px: { w: 2, h: 2 }, mm: { w: 210, h: 100 } })), { title: 'Fée', author: '' });
    const s = new TextDecoder('latin1').decode(await pdf.arrayBuffer()), table = +/startxref\n(\d+)/.exec(s)![1];
    expect(s.slice(table, table + 4)).toBe('xref');
    const places = [...s.slice(table).matchAll(/^(\d{10}) 00000 n/gm)].map((m) => +m[1]);
    expect(places).toHaveLength(9);
    places.forEach((p, i) => expect(s.slice(p).startsWith(`${i + 1} 0 obj`)).toBe(true));
    expect(s).toContain('/MediaBox [0 0 595.28 283.46]');
    expect(s).toContain('/Title <FEFF004600E90065>');
  });
});
