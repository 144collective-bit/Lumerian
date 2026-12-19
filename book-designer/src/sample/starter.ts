import { designPage, flowSection, newBook, para, uid } from '../model/defaults';
import { applyTemplate, COVER_TEMPLATES, templateById, templateCtx } from '../model/templates';
import type { Book, DesignPage, ImageElement, TextElement } from '../model/types';
import { resolveProfile } from '../profiles';
import { storeImage } from '../store/db';
import { dawn, mandala, moonPhases, nebula, starChart, toBlob } from './art';

export interface NewBookOptions {
  title: string;
  author: string;
  profileId: string;
  customTrim?: { w: number; h: number };
}

const px = (mm: number) => Math.ceil((mm / 25.4) * 300);

function pageFrom(book: Book, id: string, side: 'left' | 'right'): DesignPage {
  const profile = resolveProfile(book.profileId, book.customTrim);
  const r = templateById(id)!.build(templateCtx(book, profile, book.margins, side));
  return applyTemplate(designPage(), r, false);
}

function spreadFrom(book: Book, id: string): [DesignPage, DesignPage] {
  const profile = resolveProfile(book.profileId, book.customTrim);
  const r = templateById(id)!.build(templateCtx(book, profile, book.margins, 'left'));
  return [designPage({ elements: r.elements }), designPage({ elements: r.right?.elements ?? [] })];
}

const setText = (p: DesignPage, styleId: string, html: string, nth = 0) => {
  const el = p.elements.filter((e): e is TextElement => e.type === 'text' && e.styleId === styleId)[nth];
  if (el) el.html = html;
};
const setImage = (p: DesignPage, assetId: string, nth = 0) => {
  const el = p.elements.filter((e): e is ImageElement => e.type === 'image')[nth];
  if (el) el.assetId = assetId;
};

export function blankBook(o: NewBookOptions): Book {
  const book = newBook({ profileId: o.profileId, customTrim: o.customTrim });
  book.meta.title = o.title;
  book.meta.author = o.author;
  book.pages = [pageFrom(book, 'title-page', 'right'), pageFrom(book, 'copyright', 'left'), pageFrom(book, 'full-bleed', 'right')];
  book.cover.elements = COVER_TEMPLATES[0].build(book, resolveProfile(book.profileId, book.customTrim), book.cover.spine).elements;
  return book;
}

/** A complete illustrated sample: front matter, spreads, plates, flowing chapters and a full-wrap cover. */
export async function starterBook(o: NewBookOptions, progress: (text: string) => void): Promise<Book> {
  const book = newBook({ profileId: o.profileId, customTrim: o.customTrim });
  book.meta.title = o.title;
  book.meta.author = o.author;
  book.meta.subtitle = 'An illustrated book of stars and symbols';
  book.meta.publisher = 'Lumerian';
  const profile = resolveProfile(book.profileId, book.customTrim);
  const { w: W, h: H } = profile.trim;
  const b = profile.bleed;

  const add = async (name: string, canvas: HTMLCanvasElement) => {
    progress(`Painting ${name}…`);
    await new Promise((r) => setTimeout(r, 0));
    const blob = await toBlob(canvas);
    const id = uid('a');
    await storeImage(id, blob, 'image/jpeg');
    book.assets[id] = { id, name, type: 'image/jpeg', w: canvas.width, h: canvas.height };
    return id;
  };
  const coverW = 2 * b + 2 * profile.cover.insideWrap + 2 * profile.cover.board.w + book.cover.spine;
  const coverH = 2 * b + 2 * profile.cover.insideWrap + profile.cover.board.h;

  const sky = await add('Nebula spread', nebula(px(2 * W + 2 * b), px(H + 2 * b), 7));
  const chart = await add('Star chart', starChart(px(W + 2 * b), px(H + 2 * b)));
  const moon = await add('Moon phases', moonPhases(px(W - 30), px((W - 30) * 0.62)));
  const sun = await add('Sun mandala', mandala(px(W * 0.8), px(W * 0.8)));
  const dawnArt = await add('Dawn', dawn(px(W + 2 * b), px(H + 2 * b)));
  const coverArt = await add('Cover nebula', nebula(px(coverW), px(coverH), 19));
  progress('Laying out pages…');

  const title = pageFrom(book, 'title-page', 'right');
  const copyright = pageFrom(book, 'copyright', 'left');
  const contents = pageFrom(book, 'contents', 'right');
  const [partL, partR] = spreadFrom(book, 'spread-text-over');
  setImage(partL, sky);
  setText(partR, 'lead', '<p><strong>Part One</strong></p><p>The turning sky, the first clock, and the people who learned to read it.</p>');
  partL.name = partR.name = 'Part One';
  partL.tocTitle = 'Part One: The Turning Sky';
  const plate = pageFrom(book, 'bleed-caption', 'left');
  setImage(plate, chart);
  setText(plate, 'caption', para('The watchers joined the brightest stars into figures, and the figures into stories.'));

  const ch1 = flowSection({
    title: 'The Turning Sky',
    label: 'Chapter 1',
    markdown: `Every night the sky turns once around a point that does not move. Long before anyone wrote it down, people who watched the dark noticed that the stars rise in the east, wheel overhead and set in the west, and that one small region of the heavens stays almost still while everything else revolves around it. That stillness became an anchor for navigation, for calendars and for stories.

The turning sky is the first clock. Its hour hand is the sun, its minute hand the moon, and its face is the band of constellations through which both of them travel.

![The moon's changing face, from new to full and back again.](asset:${moon})

## The ecliptic

The sun does not wander at random among the stars. Over the course of a year it traces the same path, a great circle tilted against the celestial equator, and every planet keeps close to that path as well. The ancients divided it into twelve equal parts and named each part for the stars that lay behind it. Those twelve divisions are the signs of the zodiac, and the path itself is the ecliptic, so called because eclipses can only happen when the moon crosses it.

Because the earth's axis slowly wobbles, the point where the sun crosses the equator in spring drifts backward through the constellations, one degree in about seventy-two years. Both systems are still in use, and much argument has come from confusing one with the other.

---

The watchers who first noticed this drift were measuring with their eyes and with simple instruments of wood and bronze. That they saw it at all is a testament to how long and how carefully they kept their records.`,
  });

  const quote = pageFrom(book, 'quote', 'left');
  setText(quote, 'quote', para('“The sky is the first book, and every age has read it in its own language.”'));
  setText(quote, 'caption', para('— Lumerian notebooks'));

  const vignette = pageFrom(book, 'vignette', 'right');
  setImage(vignette, sun);
  setText(vignette, 'lead', para('A circle with a point at its centre: the sun, gold, the self, the first moment of creation.'));

  const ch2 = flowSection({
    title: 'Symbols and Their Keepers',
    label: 'Chapter 2',
    markdown: `A symbol is a picture that carries more than it shows. A circle with a point at its centre can be the sun, gold, the self, or the first moment of creation, depending on who is reading it and why. Symbols travel well because they are compact: a whole cosmology can be folded into a few strokes and unfolded again by anyone who knows how to read them.

The keepers of symbols have always been a mixed company. Some were priests and some were craftsmen. Some were scholars working in libraries, copying and comparing manuscripts in many languages; others were travellers who carried a design from one country to another without knowing what it had meant at home. Each of them added a layer, and the symbols we inherit are thick with those layers.

> To read a symbol well is to peel the layers back one at a time without throwing any of them away.

## Correspondences

Old tables of correspondence line up planets with metals, colours, days of the week, parts of the body, plants and angels. To their makers they were maps of a single world in which everything was connected to everything else, and in which knowing one part well could teach you about another.`,
  });

  const closing = pageFrom(book, 'text-over-picture', 'right');
  setImage(closing, dawnArt);
  setText(closing, 'lead', para('And every morning, the sky begins again.'));

  book.pages = [title, copyright, contents, partL, partR, plate, ch1, quote, vignette, ch2, closing];

  const cover = COVER_TEMPLATES.find((t) => t.id === 'wrap-art')!.build(book, profile, book.cover.spine);
  book.cover.background = cover.background;
  book.cover.elements = cover.elements.map((el) => (el.type === 'image' ? { ...el, assetId: coverArt } : el));
  const blurb = book.cover.elements.find((e): e is TextElement => e.type === 'text' && e.styleId === 'lead');
  if (blurb) blurb.html = para('A companion to the Lumerian library: the stars, the symbols and the sources that hold them together, gathered into one illustrated volume.');
  return book;
}
