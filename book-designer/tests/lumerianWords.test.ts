import { describe, expect, it } from 'vitest';
import { tarotBook, type FrontText } from '../src/lumerian/tarotContents';
import type { IntroText } from '../src/lumerian/tarotIntro';
import type { CardAssets, CardEdits, CardInfo, CardKey } from '../src/lumerian/tarotSpread';
import { buildTarot, keepWords, plain, type TarotSource, type Words } from '../src/lumerian/tarotWords';
import type { Book, DesignPage, TextElement } from '../src/model/types';
import introWords from '../content/lumerian/intro/intro.json';
import frontWords from '../content/lumerian/intro/front.json';

const asset = (id: string) => ({ id, name: id, type: 'image/png', w: 1000, h: 1000 });
const glob = <T>(found: Record<string, unknown>) => Object.fromEntries(Object.entries(found).map(([path, v]) => [path.split('/').at(-2)!, v as T]));
const allInfo = glob<CardInfo>(import.meta.glob('../content/lumerian/tarot/major-*/info.json', { eager: true, import: 'default' }));
const allKeys = glob<CardKey>(import.meta.glob('../content/lumerian/tarot/major-*/key.json', { eager: true, import: 'default' }));
const allEdits = glob<CardEdits>(import.meta.glob('../content/lumerian/tarot/major-*/edits.json', { eager: true, import: 'default' }));
const sigils = Object.keys(import.meta.glob('../content/lumerian/shared/intro/sig-*.png')).map((path) => path.split('/').at(-1)!.replace('.png', ''));

// the first six trumps are enough: The Fool (an element), The Emperor (a sign, with the Sun's dates), and the opening pages
const slugs = Object.keys(allInfo).sort().slice(0, 6);
const cards = slugs.map((slug) => ({ slug, info: allInfo[slug], key: allKeys[slug], edits: allEdits[slug], assets: { card: asset(`lum-${slug}-card`) } as CardAssets }));
const assets: CardAssets = Object.fromEntries([
  ...['contents-scene', 'intro-scene-1', 'intro-scene-2', 'shade', ...sigils].map((r) => [r, asset(`lum-${r}`)]),
  ...cards.map((c, i) => [`card-${i}`, c.assets.card!]),
]);
const src: TarotSource = { cards, front: { text: frontWords as FrontText, intro: introWords as IntroText, assets }, meta: { year: '2026' } };

const pages = (b: Book) => b.pages as DesignPage[];
const page = (b: Book, id: string) => pages(b).find((p) => p.id === id)!;
const box = (b: Book, id: string, name: string, n = 0) => page(b, id).elements.filter((e): e is TextElement => e.type === 'text' && e.name === name)[n];
const say = (b: Book, id: string, name: string) => plain(box(b, id, name).html);
/** What the designer does: a copy of the built book with some boxes retyped. */
const retype = (b: Book, changes: [string, string, string][]) => {
  const copy = structuredClone(b);
  for (const [id, name, html] of changes) box(copy, id, name).html = html;
  return copy;
};
const built = buildTarot(src).book;
const FOOL = 'lum-major-00-card', EMPEROR = 'lum-major-04-reading';

describe('Lumerian tarot: your own words', () => {
  it('builds the same book when there are no words to put back, with ids that stay the same', () => {
    const direct = pages(tarotBook(cards, src.front!, src.meta));
    const shape = (ps: DesignPage[]) => ps.map((p) => [p.name, ...p.elements.map((e) => `${e.type} ${e.name} ${e.x},${e.y} ${e.w}×${e.h} ${e.type === 'text' ? e.html + (e.sizePt ?? '') : ''}`)]);
    expect(shape(pages(built))).toEqual(shape(direct));
    expect(pages(built).map((p) => p.id)).toEqual(['lum-opener', 'lum-credits', 'lum-contents', 'lum-intro-what', 'lum-intro-deck', 'lum-intro-system', 'lum-intro-guide',
      'lum-section-major-1', 'lum-section-major-2', ...slugs.flatMap((s) => [`lum-${s}-card`, `lum-${s}-reading`])]);
    const again = buildTarot(src).book;
    for (const [i, p] of pages(built).entries()) {
      expect(p.elements.map((e) => e.id)).toEqual(p.elements.map((_, k) => `${p.id}.${k}`));
      expect(pages(again)[i].elements.map((e) => e.id)).toEqual(p.elements.map((e) => e.id));
      // every box remembers the words it was built with
      for (const e of p.elements) if (e.type === 'text') expect(e.built).toBe(plain(e.html));
    }
    expect(buildTarot(src, {}).warnings).toEqual([]);
  });

  it('reads text as words: tags and entities gone', () => {
    expect(plain('<p>Rider &amp; Son, <strong>1909</strong></p><p>a&nbsp;&nbsp;b &lt;c&gt;</p>')).toBe('Rider & Son, 1909 a b <c>');
    expect(plain('<div>one<br>two</div>')).toBe('one two');
  });

  it('traces a changed box to where its words come from, and lays the page out around them', () => {
    const note = plain(box(built, FOOL, '1. White sun: note').html);
    const edited = retype(built, [
      [FOOL, '1. White sun: note', '<p>At his back, <strong>bright</strong> &amp; plain.</p>'],
      [FOOL, 'Keywords', '<p>Beginnings &nbsp;·&nbsp; a leap of faith &nbsp;·&nbsp; innocence · trust</p>'],
      ['lum-intro-what', 'Lead', '<div>Tarot is a deck of seventy-eight picture cards, and this is my own opening line.</div>'],
      ['lum-credits', 'The type: text', '<p>Set in Cinzel and Inter.</p>'],
    ]);
    const { words, kept, missed } = keepWords(src, {}, edited);
    expect(missed).toEqual([]);
    expect(kept.map((k) => k.how)).toEqual(['words', 'words', 'words', 'words']);
    expect(words).toEqual({
      cards: { 'major-00': [
        { at: 'info.keys', was: 'Beginnings · a leap of faith · innocence', now: 'Beginnings · a leap of faith · innocence · trust' },
        { at: 'key.marks.0.text', was: note, now: 'At his back, bright & plain.' },
      ] },
      intro: [{ at: 'what.lead', was: (introWords as IntroText).what.lead, now: 'Tarot is a deck of seventy-eight picture cards, and this is my own opening line.' }],
      front: [{ at: 'credits.sections.5.text', was: (frontWords as FrontText).credits.sections[5].text, now: 'Set in Cinzel and Inter.' }],
    });
    const { book, notes, warnings } = buildTarot(src, words);
    expect([notes, warnings]).toEqual([[], []]);
    expect(say(book, FOOL, '1. White sun: note')).toBe('At his back, bright & plain.');
    expect(say(book, FOOL, 'Keywords')).toBe('Beginnings · a leap of faith · innocence · trust');
    // the contents follow the card's keywords, and the lead's glass closes up around the shorter paragraph
    expect(say(book, 'lum-contents', 'The Fool keywords')).toBe('Beginnings · a leap of faith · innocence · trust');
    expect(box(book, 'lum-intro-what', 'Lead').h).toBeLessThan(box(built, 'lum-intro-what', 'Lead').h);
    // nothing else moved on the cards' pages
    expect(page(book, 'lum-major-01-card').elements.map((e) => [e.x, e.y, e.w, e.h])).toEqual(page(built, 'lum-major-01-card').elements.map((e) => [e.x, e.y, e.w, e.h]));
  });

  it('changes a title everywhere it is shown, and sets it smaller where it would not fit', () => {
    const { words } = keepWords(src, {}, retype(built, [[FOOL, 'Title', '<p>The Fool Who Leaps Gladly</p>']]));
    expect(words).toEqual({ cards: { 'major-00': [{ at: 'info.title', was: 'The Fool', now: 'The Fool Who Leaps Gladly' }] } });
    const { book, warnings } = buildTarot(src, words);
    expect(warnings).toEqual([]);
    expect(page(book, FOOL).name).toBe('The Fool Who Leaps Gladly · card');
    expect(say(book, 'lum-major-00-reading', 'Heading')).toBe('The Fool Who Leaps Gladly');
    expect(say(book, 'lum-contents', 'The Fool Who Leaps Gladly')).toBe('The Fool Who Leaps Gladly');
    // 34 pt on the card's page is too wide for one line now
    expect(box(book, FOOL, 'Title').sizePt).toBeLessThan(34);
    expect(box(book, FOOL, 'Title').sizePt).toBeGreaterThanOrEqual(34 * 0.7 - 0.05);
    expect(box(book, 'lum-major-01-card', 'Title').sizePt).toBeUndefined();
  });

  it('traces the words of the spreads chapter to its place in the opening pages’ words', () => {
    // a book of six trumps has no room for the chapter's own samples: give it one that reads a card it holds
    const text = structuredClone(frontWords) as FrontText, one = text.spreads!.layouts[0];
    text.spreads!.layouts = [{ ...one, cards: [{ slug: 'major-01' }] }];
    const small: TarotSource = { ...src, front: { ...src.front!, text } };
    const base = buildTarot(small).book, id = `lum-section-layout-${one.id}`;
    expect(pages(base).slice(-4).map((p) => p.id)).toEqual(['lum-section-spreads-1', 'lum-section-spreads-2', `${id}-1`, `${id}-2`]);
    expect(say(base, `${id}-1`, 'The Magician: name')).toBe('The Magician');
    const { words, missed } = keepWords(small, {}, retype(base, [
      [`${id}-2`, 'Lead', '<p>One card, one clear answer.</p>'],
      [`${id}-2`, 'Question', '<p><i>What matters most today?</i></p>'],
      [`${id}-2`, `${one.positions[0].name}: text`, '<p>The answer.</p>'],
      ['lum-section-spreads-2', `${one.title}: count`, '<p>A single card</p>'],
    ]));
    expect(missed).toEqual([]);
    expect(words.front).toEqual(expect.arrayContaining([
      { at: 'spreads.layouts.0.lead', was: one.lead, now: 'One card, one clear answer.' },
      { at: 'spreads.layouts.0.question', was: one.question, now: 'What matters most today?' },
      { at: 'spreads.layouts.0.positions.0.text', was: one.positions[0].text, now: 'The answer.' },
      { at: 'spreads.layouts.0.count', was: one.count, now: 'A single card' },
    ]));
    expect(words.boxes).toBeUndefined();
    const { book } = buildTarot(small, words);
    expect(say(book, `${id}-2`, 'Question')).toBe('What matters most today?');
    expect(say(book, 'lum-section-spreads-2', `${one.title}: count`)).toBe('A single card');
  });

  it('keeps words changed on the cover: the description by its place, the title against its box', () => {
    const cover = (b: Book, name: string) => b.cover.elements.find((e): e is TextElement => e.type === 'text' && e.name === name)!;
    expect(plain(cover(built, 'Title').html)).toBe('Lumerian Tarot');
    const edited = structuredClone(built);
    cover(edited, 'Description 1').html = '<p>A book of seventy-eight pictures.</p>';
    cover(edited, 'Title').html = '<p>The Lumerian Tarot</p>';
    const { words, missed } = keepWords(src, {}, edited);
    expect(missed).toEqual([]);
    const text = frontWords as FrontText;
    expect(words).toEqual({
      front: [{ at: 'cover.back.text.0', was: text.cover!.back.text[0], now: 'A book of seventy-eight pictures.' }],
      boxes: [{ page: 'lum-cover', box: 'Title', n: 0, was: 'Lumerian Tarot', now: 'The Lumerian Tarot' }],
    });
    const { book } = buildTarot(src, words);
    expect(plain(cover(book, 'Description 1').html)).toBe('A book of seventy-eight pictures.');
    expect(plain(cover(book, 'Title').html)).toBe('The Lumerian Tarot');
  });

  it('traces the words of a title spread to the opening pages’ words, and its card names to the cards', () => {
    const { words, missed } = keepWords(src, {}, retype(built, [
      ['lum-section-major-2', 'Lead', '<p>Twenty-two pictures, one journey.</p>'],
      ['lum-section-major-1', 'Title', '<p>The Trumps</p>'],
      ['lum-section-major-2', 'The Magician: name', '<p>The Magus</p>'],
    ]));
    expect(missed).toEqual([]);
    const text = frontWords as FrontText;
    expect(words).toEqual({
      cards: { 'major-01': [{ at: 'info.title', was: 'The Magician', now: 'The Magus' }] },
      front: [{ at: 'sections.major.title', was: 'The Major Arcana', now: 'The Trumps' }, { at: 'sections.major.lead', was: text.sections!.major.lead, now: 'Twenty-two pictures, one journey.' }],
    });
    const { book } = buildTarot(src, words);
    expect(say(book, 'lum-section-major-2', 'Lead')).toBe('Twenty-two pictures, one journey.');
    expect(page(book, 'lum-section-major-1').name).toBe('The Trumps');
    expect(say(book, 'lum-major-01-card', 'Title')).toBe('The Magus');
    // the contents' heading for the trumps is its own wording and stays
    expect(say(book, 'lum-contents', `${text.contents.cardsTitle} title`)).toBe('The Major Arcana');
  });

  it('keeps a label the layout writes against its own box, with its bold', () => {
    const edited = retype(built, [
      [FOOL, 'What it means title', '<p>What this card means</p>'],
      [EMPEROR, 'Sun crosses', '<p>The Sun passes through Aries from about <strong>March 21 to April 19</strong>.</p>'],
      ['lum-credits', 'Imprint', '<p>Words and design © 2026 The Collective.</p>'],
    ]);
    const { words, kept } = keepWords(src, {}, edited);
    expect(kept.map((k) => k.how)).toEqual(['box', 'box', 'box']);
    expect(words.boxes).toEqual([
      { page: 'lum-credits', box: 'Imprint', n: 0, was: say(built, 'lum-credits', 'Imprint'), now: 'Words and design © 2026 The Collective.' },
      { page: FOOL, box: 'What it means title', n: 0, was: 'What it means', now: 'What this card means' },
      { page: EMPEROR, box: 'Sun crosses', n: 0, was: say(built, EMPEROR, 'Sun crosses'), now: 'The Sun passes through Aries from about March 21 to April 19.', html: 'The Sun passes through Aries from about <strong>March 21 to April 19</strong>.' },
    ]);
    const { book } = buildTarot(src, words);
    expect(box(book, EMPEROR, 'Sun crosses').html).toBe('<p>The Sun passes through Aries from about <strong>March 21 to April 19</strong>.</p>');
    expect(say(book, FOOL, 'What it means title')).toBe('What this card means');
    // only The Fool's: every other card keeps the layout's own label
    expect(say(book, 'lum-major-01-card', 'What it means title')).toBe('What it means');
  });

  it('keeps bold in a line that has it in the data', () => {
    const line = box(built, EMPEROR, 'Sun crosses').html;
    expect(line).toContain('<strong>');
    const { words } = keepWords(src, {}, retype(built, [[EMPEROR, 'Sun crosses', line.replace('each year', 'every year')]]));
    expect(words.cards?.['major-04']).toHaveLength(1);
    expect(words.cards!['major-04'][0].at).toMatch(/^info\.sky\.\d+$/);
    const { book } = buildTarot(src, words);
    expect(box(book, EMPEROR, 'Sun crosses').html).toBe(line.replace('each year', 'every year'));
  });

  it('reads only the boxes you changed, so an older saved file never undoes a kept change', () => {
    // the title is changed on the card's page alone; the file's other pages still say The Fool
    const first = retype(built, [[FOOL, 'Title', '<p>The Fool, Unafraid</p>']]);
    const one = keepWords(src, {}, first).words;
    // the same file again, and then with one more change made in it
    expect(keepWords(src, one, first)).toEqual({ words: one, kept: [], missed: [] });
    const second = retype(first, [[FOOL, 'Love', '<p>Love &amp; friendship</p>']]);
    const two = keepWords(src, one, second);
    expect(two.kept.map((k) => [k.box, k.now])).toEqual([['Love', 'Love & friendship']]);
    expect(two.words.cards).toEqual(one.cards);
    expect(say(buildTarot(src, two.words).book, 'lum-major-00-reading', 'Heading')).toBe('The Fool, Unafraid');
  });

  it('changes a kept change again, and drops it when the words are put back', () => {
    const one = keepWords(src, {}, retype(built, [[FOOL, 'Title', '<p>The Jester</p>'], [FOOL, 'Work', '<p>Craft</p>']])).words;
    const rebuilt = buildTarot(src, one).book;
    const two = keepWords(src, one, retype(rebuilt, [[FOOL, 'Title', '<p>The Wanderer</p>'], [FOOL, 'Work', '<p>Trade</p>']])).words;
    // what it was before any change of yours is remembered
    expect(two).toEqual({ cards: { 'major-00': [{ at: 'info.title', was: 'The Fool', now: 'The Wanderer' }] }, boxes: [{ page: FOOL, box: 'Work', n: 0, was: 'Work', now: 'Trade' }] });
    const back = keepWords(src, two, retype(buildTarot(src, two).book, [[FOOL, 'Title', '<p>The Fool</p>'], [FOOL, 'Work', '<p>Work</p>']]));
    expect(back.words).toEqual({});
    expect(back.kept).toHaveLength(1); // the title, back in the data; the label needs nothing kept
  });

  it('warns when a page is too full, and when a label will not fit even set smaller', () => {
    const long = `<p>${'A new attraction met with an open heart, and then a great deal more to say about it than before. '.repeat(6)}</p>`;
    const { words } = keepWords(src, {}, retype(built, [[FOOL, 'Love: text', long], [FOOL, 'Numeral', `<p>${'nought '.repeat(30)}</p>`]]));
    const { warnings } = buildTarot(src, words);
    // the numeral is shown on the card's page and in the contents: both are named, and no other page is blamed
    expect(warnings.map((w) => w.split(':')[0])).toEqual(['Page 3, Contents', 'Page 10, The Fool · card', 'Page 10, The Fool · card']);
    expect(warnings[1]).toMatch(/“Numeral” may not fit its box, even set smaller/);
    expect(warnings[2]).toMatch(/the page is too full with your words\. “Love: text” and 2 more run past the foot/);
  });

  it('warns when the picture key outgrows its panel beside the card', () => {
    const n = page(built, FOOL).elements.filter((e) => /: note$/.test(e.name ?? '')).slice(0, 6);
    const more = n.map((e) => [FOOL, e.name!, `<p>${'He has not looked down, and the card does not say if he falls or flies. '.repeat(2)}</p>`] as [string, string, string]);
    const { warnings } = buildTarot(src, keepWords(src, {}, retype(built, more)).words);
    expect(warnings.some((w) => /The Fool · card: the page is too full with your words.*panel/.test(w))).toBe(true);
  });

  it('says so when the wording under a change has moved on, or its place has gone', () => {
    const words: Words = {
      cards: { 'major-00': [{ at: 'info.guide.love', was: 'An older wording.', now: 'Mine.' }, { at: 'info.guide.nowhere', was: 'x', now: 'Lost.' }] },
      boxes: [{ page: FOOL, box: 'No such box', n: 0, was: 'x', now: 'Gone.' }],
    };
    const { book, notes } = buildTarot(src, words);
    expect(say(book, FOOL, 'Love: text')).toBe('Mine.');
    expect(notes).toHaveLength(3);
    expect(notes[0]).toMatch(/^The Fool: the wording under your change “Mine\.” has changed since you made it\. Yours is kept/);
    expect(notes[1]).toMatch(/“Lost\.” has no place in the book any more/);
    expect(notes[2]).toMatch(/“Gone\.” has no box in the book any more/);
  });

  it('does not carry over a box you added, and reads a file from before the stamps against the build', () => {
    const edited = retype(built, [[FOOL, 'Work', '<p>Craft</p>']]);
    const added = { ...structuredClone(box(built, FOOL, 'Work')), id: 'mine', name: 'My note', html: '<p>A note of my own</p>' };
    delete added.built;
    page(edited, FOOL).elements.push(added);
    const { kept, missed } = keepWords(src, {}, edited);
    expect(kept.map((k) => k.now)).toEqual(['Craft']);
    expect(missed).toEqual(['The Fool · card: the text box “A note of my own” is one you added. It is not carried over.']);
    // no stamps, and random ids as an older build gave: boxes are matched by name and compared with the build
    const old = retype(built, [[FOOL, 'Work', '<p>Craft</p>']]);
    for (const p of pages(old)) for (const e of p.elements) { e.id = `e${Math.random()}`; if (e.type === 'text') delete e.built; }
    for (const e of old.cover.elements) if (e.type === 'text') delete e.built;
    expect(keepWords(src, {}, old).words).toEqual({ boxes: [{ page: FOOL, box: 'Work', n: 0, was: 'Work', now: 'Craft' }] });
  });

  it('works for a book of cards alone', () => {
    const alone: TarotSource = { cards: cards.slice(0, 2), front: null };
    const made = buildTarot(alone).book;
    expect(pages(made).map((p) => p.id)).toEqual(['lum-opener', 'lum-major-00-card', 'lum-major-00-reading', 'lum-major-01-card', 'lum-major-01-reading']);
    const { words } = keepWords(alone, {}, retype(made, [[FOOL, 'Spirit: text', '<p>Begin again.</p>']]));
    expect(words).toEqual({ cards: { 'major-00': [{ at: 'info.guide.spirit', was: allInfo['major-00'].guide!.spirit, now: 'Begin again.' }] } });
  });
});
