#!/usr/bin/env node
/**
 * Captures one tarot card's artwork from the Lumerian app for a book spread.
 *
 *   node scripts/lumerian/capture-card.mjs major-04 [--app http://localhost:5190] [--out content/lumerian/tarot]
 *                                                    [--dpi 450] [--only scene]
 *
 * --dpi sets how finely the scene is painted (default 450). --only scene repaints just the scene and leaves
 * everything else as it is.
 *
 * The app must be running (cd orrery && npx vite --port 5190). Nothing in the app is changed: the page is only
 * read. Writes, into OUT/SLUG/:
 *   scene.jpg       the card's painted scene across a whole A4 spread with bleed (426 x 303 mm, 450 dpi),
 *                   drawn with the card standing in the middle of the left page
 *   card.jpg        the card face (the app's original 792 x 1392 picture). Kept once it is there: it is the
 *                   reference sharpen-card.py lines card-hd.jpg up with, and the app now has the sharper one.
 *   sig-*.png       the card's three sigils (element, sign or planet, motion) and the planets' sigils;
 *                   constellation.png (sign cards) or planet.png (planet cards, the app's 3D planet); dial.png (no planets, so the page
 *                   never dates); tree.png. Transparent, drawn by the app at 5x.
 *   info.json       every piece of text on the card's pages, and the element colours
 */
import { mkdirSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  app: { type: 'string', default: 'http://localhost:5190' },
  out: { type: 'string', default: join(root, 'content/lumerian/tarot') },
  dpi: { type: 'string', default: '450' },
  only: { type: 'string' },
} });
const slug = positionals[0] ?? 'major-04';
const out = join(values.out, slug); mkdirSync(out, { recursive: true });
const orrery = resolve(root, '../orrery');

// ---- the spread: 2 x 210 mm wide plus 3 mm bleed each side, 297 + 6 mm tall ---------------------------------------
export const SPREAD = { w: 426, h: 303, bleed: 3 };
// The card face on the left page, in page mm (from the trim). The scene is painted around it, and the
// book places the card in exactly this box (it is saved in info.json as cardBox).
const CARD_PAGE = { w: 62, cx: 56, cy: 67.5 + (62 * 1392) / 792 / 2 };
export const CARD = { w: CARD_PAGE.w, cx: SPREAD.bleed + CARD_PAGE.cx, cy: SPREAD.bleed + CARD_PAGE.cy };
// 4 css px per mm; the device scale sets the resolution (4 px/mm x 4.43 = 450 dpi)
const PX = 4, DSF = Number(values.dpi) / (PX * 25.4);
const cardH = CARD.w * 1392 / 792;

const browser = await chromium.launch();

async function patched(context) {
  // the app caps its canvas at 1.5x for phones; lift the cap, and let a script say where the card stands
  await context.route('**/src/deck/atmosphere.ts*', async (route) => {
    const r = await route.fetch(); let body = await r.text();
    body = body.replace(/Math\.min\(this\.lite \? 1\.25 : 1\.5, window\.devicePixelRatio \|\| 1\)/, '(window.devicePixelRatio || 1)');
    await route.fulfill({ response: r, body });
  });
  await context.route('**/src/deck/main.ts*', async (route) => {
    const r = await route.fetch(); let body = await r.text();
    body = body.replace('const r = stack.getBoundingClientRect();', 'const r = window.__aim ?? stack.getBoundingClientRect();');
    await route.fulfill({ response: r, body });
  });
  await context.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); });
}

// ---- 0. --only sigils: every planet, sign and element sigil in the card's colours, and nothing else ---------------------
if (values.only === 'sigils') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 5 });
  await context.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); });
  const page = await context.newPage();
  await page.goto(`${values.app}/deck.html#${slug}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3000);
  for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(600); }
  await page.addStyleTag({ content: 'canvas.atmo, canvas { display: none !important; } html, body, .read, .panel, .stage { background: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; box-shadow: none !important; border-color: transparent !important; } .panel::before { display: none !important; }' });
  const ids = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces', 'Fire', 'Water', 'Air', 'Earth'];
  await page.evaluate(async (list) => {
    const m = await import('/src/deck/sigils.ts'), host = document.querySelector('.p-made .parts');
    for (const id of list) host.insertAdjacentHTML('beforeend', `<section class="part" data-body="${id}">${m.sigil(id, '', id)}<div></div></section>`);
  }, ids);
  await page.waitForTimeout(2600);
  for (const id of ids) { const el = page.locator(`.part[data-body="${id}"] svg.sg`); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await el.screenshot({ path: join(out, `sig-${id.toLowerCase()}.png`), omitBackground: true }); }
  await context.close(); await browser.close();
  console.log('sigils', slug, '->', out);
  process.exit(0);
}

// ---- 1. the scene ---------------------------------------------------------------------------------------------------
{
  const context = await browser.newContext({ viewport: { width: SPREAD.w * PX, height: SPREAD.h * PX }, deviceScaleFactor: DSF, reducedMotion: process.env.MOTION ? 'no-preference' : 'reduce' });
  await patched(context);
  const aim = { left: (CARD.cx - CARD.w / 2) * PX, top: (CARD.cy - cardH / 2) * PX, width: CARD.w * PX, height: cardH * PX };
  await context.addInitScript((a) => { window.__aim = a; }, aim);
  const page = await context.newPage();
  await page.goto(`${values.app}/deck.html#${slug}`, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: 'body > :not(canvas.atmo) { visibility: hidden !important; }' });
  await page.evaluate(() => dispatchEvent(new Event('resize')));
  await page.waitForTimeout(Number(process.env.WAIT ?? 4000));
  await page.screenshot({ path: join(out, 'scene.jpg'), type: 'jpeg', quality: 90 });
  await context.close();
}

// ---- 2. the drawings and the words ----------------------------------------------------------------------------------
if (values.only !== 'scene') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 5 });
  await context.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); });
  // the detailed view in the app's Arcana panel: attribution and connections
  const side = await context.newPage();
  await side.goto(`${values.app}/#card=${slug}`, { waitUntil: 'networkidle' });
  await side.waitForTimeout(4000);
  const detail = await side.evaluate(() => {
    const txt = document.body.innerText;
    const between = (a, b) => { const i = txt.indexOf(a); if (i < 0) return ''; const j = txt.indexOf(b, i + a.length); return txt.slice(i + a.length, j < 0 ? undefined : j).trim(); };
    const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
    // each connection is a glyph, a title ("Mars Rules Aries") and a sentence
    const con = lines(between('HOW IT IS CONNECTED', 'ON THE TREE OF LIFE')).filter((l) => !/^\d+$/.test(l));
    const connected = [];
    for (let i = 0; i + 2 < con.length; i += 3) connected.push({ glyph: con[i], title: con[i + 1], text: con[i + 2] });
    return { attribution: lines(between('ATTRIBUTION', '\nUPRIGHT'))[0] ?? '', connected };
  });
  await side.close();

  const page = await context.newPage();
  await page.goto(`${values.app}/deck.html#${slug}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(3500);
  // bring every panel in, so each drawing finishes drawing itself
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(900); }
  await page.waitForTimeout(2500);

  const info = await page.evaluate(() => {
    const t = (s, el = document) => el.querySelector(s)?.textContent?.trim() ?? '';
    const read = document.querySelector('main.read');
    const cs = getComputedStyle(document.body);
    const say = (side) => { const el = read.querySelector(`.say[data-side="${side}"]`); return { words: [...el.querySelectorAll('.chips li')].map((l) => l.textContent.trim()), text: t('.lead', el) }; };
    return {
      numeral: t('.name .num span'), title: t('.r-head h2', read), subtitle: t('.r-sub', read),
      head: t('.r-head .lbl', read),
      keys: [...document.querySelectorAll('.name .keys li')].map((l) => l.textContent.trim()),
      upright: say('up'), reversed: say('rev'),
      madeLabel: t('.p-made > header .lbl', read),
      parts: [...read.querySelectorAll('.p-made .part')].map((p) => ({ label: t('.lbl', p), name: t('h3', p), text: t('div > p:not(.lbl):not(.scene)', p), scene: t('.scene', p) })),
      sigs: [...document.querySelectorAll('.side .sig')].map((s) => ({ key: t('small', s), name: t('b', s) })),
      emCap: t('.side .em-cap'),
      wheelTitle: t('.p-wheel h2', read),
      sky: [...read.querySelectorAll('.p-wheel .sky p:not(.key)')].map((p) => p.innerHTML),
      treeTitle: t('.p-tree h2', read),
      treeRows: [...read.querySelectorAll('.p-tree dl > div')].map((d) => [t('dt', d), t('dd', d)]),
      treeWhy: t('.p-tree .made > div > p', read),
      colors: { el: cs.getPropertyValue('--el').trim(), el2: cs.getPropertyValue('--el2').trim(), pl: cs.getPropertyValue('--pl').trim() },
    };
  });

  // the app's Tarot guide entry for the card: the picture, the meaning, reversed, love, work, spirit, advice
  info.guide = await page.evaluate(async (s) => {
    const mods = ['/src/guide/tarot-majors.ts', '/src/guide/tarot-wands-cups.ts', '/src/guide/tarot-swords-pentacles.ts'];
    for (const m of mods) { const mod = await import(m); for (const v of Object.values(mod)) if (v && typeof v === 'object' && v[s]) return v[s]; }
    return null;
  }, slug);

  // a planet card has its planet, turning in 3D, where a sign card has its constellation: take it now,
  // while canvases still draw, on a clear background
  const hasOrb = await page.evaluate(() => document.querySelector('.planet canvas.orb')?.dataset.on === '1');
  if (hasOrb) {
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(1500);
    const hide = await page.addStyleTag({ content: 'canvas.atmo { display: none !important; } html, body { background: transparent !important; } .stack, .name, .side, .ctl, .hint, .bar, .read, .emblem { visibility: hidden !important; }' });
    await page.waitForTimeout(800);
    await page.locator('.planet').screenshot({ path: join(out, 'planet.png'), omitBackground: true });
    await hide.evaluate((el) => el.remove());
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 600); await page.waitForTimeout(500); }
    await page.waitForTimeout(1500);
  }

  // transparent drawings: no sky, no glass behind them
  await page.addStyleTag({ content: `canvas.atmo, canvas { display: none !important; } html, body, .read, .panel, .stage { background: transparent !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; box-shadow: none !important; border-color: transparent !important; } .panel::before { display: none !important; }
    .p-wheel .dial .mk { display: none !important; }
    /* the motion marks move on a loop in the app; on paper they stand still: a trail outward, a held square, a turned triangle */
    .mode, .mode u { animation: none !important; }
    .mode.cardinal u:nth-child(1) { transform: translateX(-13px); opacity: .3; } .mode.cardinal u:nth-child(2) { opacity: .62; } .mode.cardinal u:nth-child(3) { transform: translateX(13px); opacity: 1; }` });
  const shot = async (sel, name) => { const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await el.screenshot({ path: join(out, name), omitBackground: true }); };
  const parts = page.locator('.p-made .part');
  const n = await parts.count();
  const names = ['sig-element.png', 'sig-sign.png', 'sig-mode.png'];
  for (let i = 0; i < n && i < 3; i++) { const p = parts.nth(i); const el = p.locator('svg.sg, i.mode').first(); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await el.screenshot({ path: join(out, names[i]), omitBackground: true }); }
  // planet sigils for "How it is connected", drawn by the app's own sigil code in the same panel style
  const SIGN_NAMES = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
  // plus every sign and element, in this card's own colours, for the cards it is linked to
  const bodies = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', ...SIGN_NAMES, 'Fire', 'Water', 'Air', 'Earth'];
  await page.evaluate(async (ids) => {
    const m = await import('/src/deck/sigils.ts'), host = document.querySelector('.p-made .parts');
    for (const id of ids) host.insertAdjacentHTML('beforeend', `<section class="part" data-body="${id}">${m.sigil(id, '', id)}<div></div></section>`);
  }, bodies);
  await page.waitForTimeout(2600);
  for (const id of bodies) { const el = page.locator(`.part[data-body="${id}"] svg.sg`); await el.scrollIntoViewIfNeeded(); await page.waitForTimeout(200); await el.screenshot({ path: join(out, `sig-${id.toLowerCase()}.png`), omitBackground: true }); }
  if (!info.sky.some((t) => /Sun crosses/.test(t))) {
    // an Ace is the root of its element: all three of the element's signs are lit (the app's connections name two)
    const trine = { wands: [0, 4, 8], pentacles: [1, 5, 9], swords: [2, 6, 10], cups: [3, 7, 11] }[/^(\w+)-01$/.exec(slug)?.[1]];
    const homes = trine ?? detail.connected.map((c) => SIGN_NAMES.indexOf(c.title.split(' ')[0])).filter((i) => i >= 0);
    if (homes.length) {
      await page.evaluate(async (idx) => {
        const m = await import('/src/deck/sigils.ts'), old = document.querySelector('.p-wheel svg.dial');
        old.outerHTML = m.dial({ lit: idx.map((i) => [i * 30, i * 30 + 30]), marks: [] });
      }, homes);
      await page.waitForTimeout(2500);
    }
  }
  await shot('.p-wheel svg.dial', 'dial.png');
  await shot('.p-tree svg.tree', 'tree.png');
  // the constellation that stands beside the card in the scene
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(1500);
  await page.addStyleTag({ content: '.stack, .name, .side, .ctl, .hint, .bar, .read { visibility: hidden !important; }' });
  if (await page.locator('.emblem .cn-box svg').count()) await shot('.emblem .cn-box svg', 'constellation.png');

  info.detail = detail;
  info.cardBox = { x: CARD_PAGE.cx - CARD_PAGE.w / 2, y: CARD_PAGE.cy - cardH / 2, w: CARD_PAGE.w, h: cardH };
  writeFileSync(join(out, 'info.json'), JSON.stringify(info, null, 1));
  await context.close();
}

await browser.close();
if (values.only !== 'scene' && !existsSync(join(out, 'card.jpg'))) copyFileSync(join(orrery, `public/tarot/hd/${slug}.jpg`), join(out, 'card.jpg'));
console.log('captured', slug, '->', out);
