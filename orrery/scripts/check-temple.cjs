// Checks the temple page as a learner uses it, in a real browser, on the built app: where leaving a lesson leads, that no press of Back is
// wasted, the note at the door, where the keyboard is, the front page, and that old links still arrive, with a network and without. Run `npm run build` first, then: node scripts/check-temple.cjs
// It starts the app itself and stops it again, prints one line for each check, and exits 1 when any of them fails.
const { spawn, execSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const { createServer } = require('node:net');
const { resolve } = require('node:path');
const playwright = (() => { try { return require('playwright'); } catch { return require(resolve(execSync('npm root -g').toString().trim(), 'playwright')); } })();

const ROOT = resolve(__dirname, '..');
/** A port nobody has, so that what answers on it is this app and no other. */
const freePort = () => new Promise((done, fail) => { const s = createServer(); s.on('error', fail); s.listen(0, () => { const { port } = s.address(); s.close(() => done(port)); }); });
let URL = '', HOME = '', app = null;
const COUNT = { h1: 6, h2: 8, w1: 7, w2: 6, w3: 6, w4: 6, w5: 6, w6: 7 };
const ALL = Object.entries(COUNT).flatMap(([c, n]) => Array.from({ length: n }, (_, i) => `${c}-${i + 1}`)), OLD = ALL.filter((id) => id.startsWith('w'));
/** Saved progress with these lessons done. Without `more` it is someone from before the temple. */
const saved = (ids, more = { rooms: Object.keys(COUNT), asked: true, told: true }) => JSON.stringify({ learn: { xp: 300, done: {}, cards: {}, units: [], work: { xp: 300, done: Object.fromEntries(ids.map((id) => [id, { n: 1, best: 1 }])), known: {}, units: [], ...more } } });

let browser, failed = 0;
function check(name, got, want) { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`}`); }

/** The page at an address, in a browser of its own, with the few things these checks do with it. */
async function visit(hash, progress) {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage();
  await c.addInitScript((s) => { if (s && !localStorage.getItem('orrery.progress')) localStorage.setItem('orrery.progress', s); }, progress);
  p.on('pageerror', (e) => check(`no error on the page at ${hash}`, e.message, ''));
  await p.goto(URL + hash); await p.waitForSelector('.view h1, .pl-body', { state: 'attached' });
  const settle = () => p.waitForTimeout(250);
  const t = {
    p, settle, close: () => c.close(),
    at: () => p.evaluate(() => `${location.hash} ${document.body.classList.contains('playing') ? 'a lesson' : document.querySelector('.view h1').textContent}`),
    length: () => p.evaluate(() => history.length),
    focus: () => p.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.textContent.trim()}`; }),
    ring: () => p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle),
    back: async () => { await p.evaluate(() => history.back()); await settle(); },
    press: async (s) => { await p.click(s); await settle(); },
    /** Opens a lesson from the list of its room, as a learner does. */
    lesson: async (id) => { await t.press(`[data-lesson="${id}"]`); await t.press('.sheet [data-start]'); },
    leave: () => t.press('.pl-x'),
    /** Plays a round to its end. A miss shows the right answer, and the question comes back. */
    play: async () => {
      const right = new Map();
      for (let i = 0; i < 200; i++) {
        if (await p.$('.play .won')) return;
        if (!(await p.$('.pl-body'))) { await p.waitForTimeout(50); continue; }   // it is being saved
        if (await p.evaluate(() => { const b = document.querySelector('.pl-foot .go'); b?.click(); return !!b; })) { await p.waitForTimeout(20); continue; }   // in one go, as the last one takes the button away
        if (await p.$('.k-pairs')) { for (const k of await p.$$eval('.k-pairs > :first-child .opt', (all) => all.map((b) => b.dataset.k))) for (const side of ['first', 'last']) await p.click(`.k-pairs > :${side}-child [data-k="${k}"]`); continue; }
        const ask = await p.$eval('.pl-body', (b) => [...b.querySelectorAll('h2, blockquote')].map((x) => x.textContent).join('|')), all = await p.$$('.pl-body .opts .opt');
        if (!all.length) throw new Error(`a step this check cannot play: ${ask}`);
        const say = await Promise.all(all.map((b) => b.evaluate((x) => x.getAttribute('aria-label') || x.textContent.trim())));
        await all[Math.max(0, say.indexOf(right.get(ask)))].click(); right.set(ask, await p.$eval('.opt.yes', (x) => x.getAttribute('aria-label') || x.textContent.trim()));
      }
      throw new Error('the round did not end');
    },
    /** Through what the round earned, to its last screen. */
    earned: async () => { while (!(await p.$('.play .btn.ghost.go'))) { await p.click('.play .go'); await p.waitForTimeout(60); } },
  };
  return t;
}

const CHECKS = {
  async 'leaving a lesson'() {
    const gate = ALL.slice(0, 6); let t = await visit('#r=gate', saved(gate)), n = await t.length();
    for (const time of ['once', 'twice']) { await t.lesson('h1-2'); check(`a finished lesson opens from its room, ${time}`, await t.at(), '#l=h1-2 a lesson'); await t.leave(); check(`leaving it ${time} leads to its room`, await t.at(), '#r=gate The Gate'); }
    check('opening and leaving twice adds one step to the history, and not two', await t.length(), n + 1); await t.close();

    t = await visit('#work', saved(gate)); await t.p.evaluate(() => { location.hash = '#r=gate'; }); await t.settle(); await t.lesson('h1-2'); await t.leave(); await t.back();
    check('after that, one press of Back leads to the page before the room', await t.at(), '#work The Hall of Seven Principles'); await t.close();

    t = await visit('#r=gate', saved(gate)); await t.lesson('h1-6'); await t.play(); await t.earned(); await t.press('.play [data-next]'); check('Next leads on into the next room’s lesson', await t.at(), '#l=h2-1 a lesson');
    await t.leave(); check('leaving that lesson leads to its own room', await t.at(), '#r=hall The Hall of Seven Principles'); await t.back(); check('and one press of Back to the room before', await t.at(), '#r=gate The Gate'); await t.close();

    t = await visit('#work', saved(ALL.slice(0, 5))); await t.press('.rm-go [data-start]'); await t.play(); await t.earned(); await t.press('.play .btn.ghost.go');
    check('the last lesson of a room leads back to that room', await t.at(), '#r=gate The Gate'); check('where the next door is open', await t.p.textContent('.rm-go .btn'), 'Through the next door'); await t.close();

    t = await visit('#work', saved(gate)); await t.press('.rm-go [data-start]'); await t.back(); check('the browser’s own Back leaves a lesson', await t.at(), '#work The Hall of Seven Principles');
    await t.p.evaluate(() => { location.hash = '#l=h1-2'; }); await t.settle(); await t.leave(); check('and is forgotten: a lesson come to by its address leads to its room', await t.at(), '#r=gate The Gate'); await t.close();

    t = await visit('#l=h1-2', saved(gate)); await t.leave(); check('a lesson the page was opened at leads to its room', await t.at(), '#r=gate The Gate'); check('and moves the focus to its name', await t.focus(), 'H1 The Gate'); await t.close();

    t = await visit('#practice', saved(ALL.slice(0, 20))); await t.press('[data-act="practice"]'); await t.leave(); check('leaving a practice round leads to the page it began on', await t.at(), '#practice Practice'); await t.close();
  },
  async 'the note at the door'() {
    const t = await visit('#work', saved(OLD.slice(0, 10), {})), noted = () => t.p.evaluate(() => !document.querySelector('.sheet').hidden); check('someone from before the temple is greeted', await noted(), true);
    await t.p.evaluate(() => { location.hash = '#r=court'; }); await t.settle(); check('another address closes the note, and it does not come again', await noted(), false);
    await t.p.evaluate(() => { location.hash = '#work'; }); await t.settle(); check('nor at the next one', await noted(), false); await t.close();
  },
  async 'the keyboard'() {
    const t = await visit('#work', saved(ALL.slice(0, 6))); check('opening the page moves no focus', await t.focus().then((x) => x.split(' ')[0]), 'BODY');
    await t.press('.rooms-b'); await t.press('.sheet [href="#r=gate"]'); check('another room moves the focus to its name', await t.focus(), 'H1 The Gate'); check('with no ring around it for a mouse', await t.ring(), 'none');
    await t.lesson('h1-2'); await t.leave(); check('so does leaving a lesson', await t.focus(), 'H1 The Gate');
    await t.press('.rm-go .btn'); check('and the next door', await t.focus(), 'H1 The Hall of Seven Principles');
    await t.p.focus('.rooms-b'); await t.p.keyboard.press('Enter'); await t.p.keyboard.press('Escape'); check('closing the list moves it back to the button', await t.focus(), 'BUTTON Rooms');
    const n = await t.length(); await t.p.keyboard.press('Enter'); await t.p.keyboard.press('Enter'); await t.settle(); check('choosing the room you are in only closes the list', [await t.focus(), await t.length()], ['BUTTON Rooms', n]);
    await t.p.keyboard.press('Enter'); await t.p.focus('.sheet [href="#rewards"]'); await t.p.keyboard.press('Enter'); await t.settle(); check('a page moves it to its name', await t.focus(), 'H1 Rewards'); check('with a ring for the keyboard', await t.ring(), 'solid'); await t.close();
  },
  async 'the front page'() {
    const open = async (at, progress) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', (e) => check('no error on the front page', e.message, ''));
      await c.addInitScript((s) => { if (s) localStorage.setItem('orrery.progress', s); }, progress); await p.goto(`${HOME}hermetics.html${at}`); await p.waitForTimeout(400); return { c, p }; };
    const kept = (p) => p.evaluate(() => localStorage.getItem('orrery.progress')), says = (p) => p.$$eval('.gate :is(.rm-at, .btn, .rm-word, .gate-far)', (all) => all.filter((x) => !x.hidden).map((x) => x.textContent.trim()));
    let { c, p } = await open('', undefined); check('someone new is asked to enter', (await says(p))[0], 'Enter'); check('the button is in sight on a phone', await p.$eval('.gate .btn', (b) => b.getBoundingClientRect().bottom < 844), true); check('and nothing is saved', await kept(p), null);
    await p.focus('.tile[href="#rhythm"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); check('a principle opens from the keyboard, and has the focus', await p.evaluate(() => `${location.hash} ${document.activeElement.textContent}`), '#rhythm Rhythm');
    await p.focus('[data-step="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); check('Next leads on, and stays under the finger', await p.evaluate(() => `${location.hash} ${document.activeElement.dataset.step}`), '#cause 1');
    await p.evaluate(() => history.back()); await p.waitForTimeout(600); check('Back leads to the front page, and to the tile', await p.evaluate(() => `${location.hash}${document.activeElement.getAttribute('href')} ${document.querySelector('.el-view').hidden}`), '#rhythm true'); await c.close();
    const before = saved(ALL.slice(0, 3), {}); ({ c, p } = await open('', before)); check('a learner is asked to go on, with the title, the next lesson and the count', await says(p), ['Neophyte', 'Continue', 'Next: The Emerald Tablet', '3 of 52 lessons finished']); check('and nothing is saved for them either', await kept(p), before); await c.close();
  },
  /** Last, as it stops the app to take the network away. */
  async 'old links'() {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => check('no error after an old link', e.message, ''));
    await c.addInitScript((s) => { if (!localStorage.getItem('orrery.progress')) localStorage.setItem('orrery.progress', s); }, saved(ALL));
    const where = () => p.evaluate(() => `${location.pathname.slice(1)}${location.search}${location.hash}`);
    const LINKS = [['alchemy.html#lead', 'hermetics.html#lead', '.el-view h1', 'Lead'], ['alchemy.html?x=1#polarity', 'hermetics.html?x=1#polarity', '.el-view h1', 'Polarity'], ['alchemy.html', 'hermetics.html', '.gate h1', 'Hermetics'], ['work.html#l=w3-2', 'hermetics-temple.html#l=w3-2', '.pl-body', ''], ['work.html?x=1#practice', 'hermetics-temple.html?x=1#practice', '.view h1', 'Practice']];
    const all = async (how) => { for (const [old, now, part, name] of LINKS) {
      await p.goto(`${HOME}wheel.html`); await p.goto(HOME + old); await p.waitForSelector(part); check(`${old} arrives, ${how}`, [await where(), name ? await p.textContent(part) : ''], [now, name]);
      await p.evaluate(() => history.back()); await p.waitForTimeout(500); check('and Back leads to the page before it', (await where()).split('#')[0], 'wheel.html');
    } };
    await p.goto(`${HOME}index.html`); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 60000 });
    await all('with a network'); app.kill(); for (let i = 0; i < 40 && await fetch(HOME).then(() => true, () => false); i++) await new Promise((r) => setTimeout(r, 100));
    check('the network is gone', await fetch(HOME).then(() => true, () => false), false); await all('without one'); await c.close();
  },
};

(async () => {
  if (!existsSync(resolve(ROOT, 'dist/hermetics-temple.html'))) { console.log('FAIL there is no built app: run `npm run build` first'); process.exit(1); }
  const port = await freePort(); HOME = `http://localhost:${port}/`; URL = `${HOME}hermetics-temple.html`;
  app = spawn(process.execPath, [resolve(ROOT, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort'], { cwd: ROOT, stdio: 'ignore' }); let gone = false; app.on('exit', () => { gone = true; });
  process.on('exit', () => app.kill()); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1));   // however this ends, the app ends with it
  try {
    for (let i = 0; ; i++) { if (gone) throw new Error(`the app did not start on port ${port}`); if (await fetch(URL).then((r) => r.ok, () => false)) break; if (i > 60) throw new Error('the app did not answer'); await new Promise((r) => setTimeout(r, 250)); }
    browser = await playwright.chromium.launch();
    for (const [name, run] of Object.entries(CHECKS)) await run().catch((e) => check(name, e.message.split('\n')[0], ''));
  } catch (e) { check('the browser and the app start', e.message, ''); } finally { await browser?.close(); app.kill(); }
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})();
