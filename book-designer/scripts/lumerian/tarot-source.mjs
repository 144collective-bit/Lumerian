/**
 * Reads what the tarot book is built from: each card's captured words, pictures, picture key and corrections,
 * the opening pages' words and pictures, and your own words (content/lumerian/words.json). Shared by
 * build-tarot.mjs and keep-edits.mjs.
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Pixel size of a PNG or JPEG, from its header. */
function size(buf) {
  if (buf[0] === 0x89) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  throw new Error('Not a PNG or JPEG');
}

const ROLES = ['scene', 'scene-soft', 'title-soft', 'card', 'constellation', 'planet', 'dial', 'tree', 'sig-element', 'sig-sign', 'sig-mode', 'sig-sun', 'sig-moon', 'sig-mercury', 'sig-venus', 'sig-mars', 'sig-jupiter', 'sig-saturn', 'sig-uranus', 'sig-neptune', 'sig-pluto',
  ...['fire', 'water', 'air', 'earth'].map((e) => `sig-${e}`),
  ...['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'].map((z) => `sig-${z}`)];

/** Every captured card in the book's order: the trumps, then Wands, Cups, Swords and Pentacles. The cards a build takes when none is named. */
export function capturedCards(content) {
  const have = (d) => existsSync(join(content, d, 'info.json'));
  const suit = (name) => Array.from({ length: 14 }, (_, i) => `${name}-${String(i + 1).padStart(2, '0')}`).filter(have);
  return [...capturedMajors(content), ...['wands', 'cups', 'swords', 'pentacles'].flatMap(suit)];
}

/** Every captured trump, in order. */
export function capturedMajors(content) {
  return readdirSync(content).filter((d) => /^major-\d+$/.test(d) && existsSync(join(content, d, 'info.json'))).sort();
}

/**
 * `content` is content/lumerian/tarot. Returns the source for buildTarot, and `files`: every picture for the
 * book file, by its path in the zip. With `pictures: false` the pictures are sized but not kept in memory.
 */
export function loadSource({ content, slugs, intro = true, pictures = true }) {
  const files = {};
  const asset = (file, id, name) => {
    const data = readFileSync(file), jpg = file.endsWith('.jpg'), { w, h } = size(data);
    if (pictures) files[`assets/${id}.${jpg ? 'jpg' : 'png'}`] = new Uint8Array(data);
    // the softened scene behind the panels is blurred on purpose, and is kept small
    return { id, name, type: jpg ? 'image/jpeg' : 'image/png', w, h, ...(/-soft$/.test(id) ? { soft: true } : {}) };
  };
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'));
  const shared = join(content, '..', 'shared'), introDir = join(content, '..', 'intro');
  const cards = slugs.map((slug) => {
    const dir = join(content, slug);
    if (!existsSync(join(dir, 'info.json'))) throw new Error(`${slug} has not been captured: node scripts/lumerian/capture-card.mjs ${slug}`);
    const info = read(join(dir, 'info.json'));
    const assets = {};
    for (const role of ROLES) {
      // a sharper card picture made by sharpen-card.py takes the place of the app's own
      // and a trump's faint wheel and tree have stronger copies from strengthen-diagrams.py
      const names = role === 'card' ? ['card-hd', 'card'] : [`${role}-strong`, role];
      const file = names.flatMap((n) => ['jpg', 'png'].map((e) => join(dir, `${n}.${e}`))).find(existsSync);
      if (file) assets[role] = asset(file, `lum-${slug}-${role}`, `${info.title} · ${role}`);
    }
    // a feathered shade that sits under each card's title block (shared by every card)
    if (existsSync(join(shared, 'title-shade.png'))) assets.shade = asset(join(shared, 'title-shade.png'), 'lum-title-shade', 'Title shade');
    return {
      slug, info, assets,
      // the numbered markers on the card and their key, written by hand from the app's guide
      key: existsSync(join(dir, 'key.json')) ? read(join(dir, 'key.json')) : null,
      // corrections to the app's wording, applied by the book (the app is never changed)
      edits: existsSync(join(dir, 'edits.json')) ? read(join(dir, 'edits.json')) : null,
    };
  });
  // the opening pages: the credits and contents, then the introduction. Their words, their scenes and the sigils
  // their tables use are shared: none is a card's own.
  let front = null;
  if (intro && existsSync(join(introDir, 'intro.json'))) {
    const assets = {};
    for (const scene of ['contents-scene', 'suits-scene', 'major-scene', 'intro-scene-1', 'intro-scene-2']) if (existsSync(join(shared, `${scene}.jpg`))) {
      assets[scene] = asset(join(shared, `${scene}.jpg`), `lum-${scene}`, `Opening pages · ${scene}`);
      // softened by soften-scene.py --shared, for behind the panels of the pages that stand on it
      if (existsSync(join(shared, `${scene}-soft.jpg`))) assets[`${scene}-soft`] = asset(join(shared, `${scene}-soft.jpg`), `lum-${scene}-soft`, `Opening pages · ${scene}, softened`);
      for (const side of ['left', 'right']) if (existsSync(join(shared, `${scene}-title-${side}.png`))) assets[`${scene}-title-${side}`] = asset(join(shared, `${scene}-title-${side}.png`), `lum-${scene}-title-${side}-soft`, `Opening pages · ${scene}, behind the title`);
    }
    // the last page's own copy of The Fool's scene, turned over (retouch-scene.py --end)
    if (existsSync(join(shared, 'end-scene.jpg'))) assets['end-scene'] = asset(join(shared, 'end-scene.jpg'), 'lum-end-scene', 'Last page · scene');
    assets.shade = asset(join(shared, 'title-shade.png'), 'lum-title-shade', 'Opening pages · shade');
    if (existsSync(join(shared, 'title-shade-large.png'))) assets['shade-large'] = asset(join(shared, 'title-shade-large.png'), 'lum-title-shade-large', 'Title spreads · shade');
    for (const f of readdirSync(join(shared, 'intro')).filter((f) => f.endsWith('.png')).sort()) assets[f.slice(0, -4)] = asset(join(shared, 'intro', f), `lum-intro-${f.slice(0, -4)}`, `Opening pages · ${f.slice(0, -4)}`);
    // the emblems above the title spreads' names, cut from the cards by cut-emblems.py
    const emblems = join(shared, 'emblems');
    if (existsSync(emblems)) for (const f of readdirSync(emblems).filter((f) => f.endsWith('.png')).sort()) assets[`emblem-${f.slice(0, -4)}`] = asset(join(emblems, f), `lum-emblem-${f.slice(0, -4)}`, `Title spreads · ${f.slice(0, -4)}`);
    // the rows of small cards use the cards' own pictures, already in the book
    slugs.forEach((slug, i) => { const m = /^major-(\d+)$/.exec(slug); if (cards[i].assets.card) assets[m ? `card-${Number(m[1])}` : `card-${slug}`] = cards[i].assets.card; });
    // a suit's title spread stands on its Ace's scene
    slugs.forEach((slug, i) => { const m = /^(wands|cups|swords|pentacles)-01$/.exec(slug); if (m && cards[i].assets.scene) assets[`scene-${m[1]}`] = cards[i].assets.scene; if (m && cards[i].assets['scene-soft']) assets[`scene-soft-${m[1]}`] = cards[i].assets['scene-soft']; });
    const text = read(join(introDir, 'front.json'));
    // the spreads chapter and the last page stand on the scenes of the cards they name
    for (const slug of [text.spreads?.opener.scene, ...(text.spreads?.layouts ?? []).map((q) => q.scene), text.closing?.end?.scene]) {
      const i = slugs.indexOf(slug);
      if (i >= 0 && cards[i].assets.scene) assets[`scene-${slug}`] = cards[i].assets.scene;
      // and its softened copy lies behind their panels, as on a card's own pages
      if (i >= 0 && cards[i].assets.scene && cards[i].assets['scene-soft']) assets[`scene-soft-${slug}`] = cards[i].assets['scene-soft'];
    }
    // a layout can have its own copy of that scene, with a drawing taken out that would mislead among the cards
    // laid on it (the Knight's lance under the Celtic Cross): shared/layout-<id>-scene.jpg, from retouch-scene.py --layouts
    for (const q of text.spreads?.layouts ?? []) {
      const own = join(shared, `layout-${q.id}-scene.jpg`), soft = join(shared, `layout-${q.id}-scene-soft.jpg`);
      if (!q.scene || !assets[`scene-${q.scene}`]) continue;
      // the scene behind the layout's title, softened
      const title = join(shared, `layout-${q.id}-scene-title-left.png`);
      if (existsSync(title)) assets[`scene-soft-${q.scene}-title`] = asset(title, `lum-layout-${q.id}-scene-title-soft`, `Spreads · ${q.id} scene, behind the title`);
      if (!existsSync(own)) continue;
      assets[`scene-${q.scene}`] = asset(own, `lum-layout-${q.id}-scene`, `Spreads · ${q.id} scene`);
      if (existsSync(soft)) assets[`scene-soft-${q.scene}`] = asset(soft, `lum-layout-${q.id}-scene-soft`, `Spreads · ${q.id} scene, softened`);
    }
    front = { text, intro: read(join(introDir, 'intro.json')), assets };
  }
  return { source: { cards, front }, files };
}

/** Your own words, kept from the designer by keep-edits.mjs. */
export const wordsFile = (content) => join(content, '..', 'words.json');
export const readWords = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {});
