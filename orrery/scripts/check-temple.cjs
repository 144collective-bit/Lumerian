// Checks the temple as a learner uses it, in a real browser, on the built app: a first lesson from the front page to its reward, someone
// coming back, a question from before, the keyboard, every size of screen, where leaving a lesson leads, that no press of Back is wasted,
// and that old links still arrive, with a network and without. Run `npm run build` first, then: node scripts/check-temple.cjs
// It starts the app itself and stops it again, prints one line for each check, and exits 1 when any of them fails.
const { AsyncLocalStorage } = require('node:async_hooks');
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
const saved = (ids, more = { rooms: Object.keys(COUNT), asked: true }) => JSON.stringify({ learn: { xp: 300, done: {}, cards: {}, units: [], work: { xp: 300, done: Object.fromEntries(ids.map((id) => [id, { n: 1, best: 1 }])), known: {}, units: [], ...more } } });

let browser, failed = 0;
/** Whatever went wrong on any page: an error nobody caught, or one written to the console. */
const errors = [], watch = (p, where) => { p.on('pageerror', (e) => errors.push(`${where}: ${e.message}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(`${where}: ${m.text()}`); }); };
/** The groups run side by side, and each keeps its lines until it ends, so that they are read in order. */
const group = new AsyncLocalStorage();
function check(name, got, want) { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) failed++; (group.getStore() ?? console).log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`}`); }

/** The page at an address, in a browser of its own, with the few things these checks do with it. */
async function visit(hash, progress, { page = '', size = [390, 844], motion = 'reduce' } = {}) {
  const c = await browser.newContext({ viewport: { width: size[0], height: size[1] }, reducedMotion: motion, serviceWorkers: 'block' }), p = await c.newPage(), right = new Map();
  await c.addInitScript((s) => { if (s && !localStorage.getItem('orrery.progress')) localStorage.setItem('orrery.progress', s); }, progress);
  watch(p, page + hash);
  await p.goto((page ? HOME + page : URL) + hash); await p.waitForSelector('.view h1, .pl-body, .gate h1', { state: 'attached' });
  const settle = () => p.waitForTimeout(250);
  const t = {
    p, settle, right, close: () => c.close(),
    says: (s) => p.$eval(s, (e) => e.textContent.trim()), kept: () => p.evaluate(() => JSON.parse(localStorage.getItem('orrery.progress') ?? 'null')),
    dialog: () => p.evaluate(() => document.querySelector('.sheet').hidden ? '' : document.querySelector('.sheet h2').textContent),
    at: () => p.evaluate(() => `${location.hash} ${document.body.classList.contains('playing') ? 'a lesson' : document.querySelector('.view h1').textContent}`),
    length: () => p.evaluate(() => history.length),
    focus: () => p.evaluate(() => { const e = document.activeElement; return `${e.tagName} ${e.textContent.trim()}`; }),
    ring: () => p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle),
    back: async () => { await p.evaluate(() => history.back()); await settle(); },
    press: async (s) => { await p.click(s); await settle(); },
    /** Opens a lesson from the list of its room, as a learner does. */
    lesson: async (id) => { await t.press(`[data-lesson="${id}"]`); await t.press('.sheet [data-start]'); },
    leave: () => t.press('.pl-x'),
    /** Plays a round to its end. A miss shows the right answer, which is kept in `right` for the next time it is asked. `see` is told of
     *  each step before it is answered; `miss` picks those to get wrong, among the ones whose answer is known. */
    play: async ({ see = () => {}, miss = () => false } = {}) => {
      for (let i = 0; i < 200; i++) {
        if (await p.$('.play .won')) return;
        if (!(await p.$('.pl-body'))) { await p.waitForTimeout(50); continue; }   // it is being saved
        const ask = await p.$eval('.pl-body', (b) => [...b.querySelectorAll('.k-before, h2, blockquote')].map((x) => x.textContent).join('|'));
        if (await p.$('.pl-foot .go')) { await see(ask, true); await p.evaluate(() => document.querySelector('.pl-foot .go')?.click()); await p.waitForTimeout(20); continue; }   // in one go, as the last one takes the button away
        await see(ask, false);
        if (await p.$('.k-pairs')) { for (const k of await p.$$eval('.k-pairs > :first-child .opt', (all) => all.map((b) => b.dataset.k))) for (const side of ['first', 'last']) await p.click(`.k-pairs > :${side}-child [data-k="${k}"]`); continue; }
        if (await p.$('.wh [role="button"]')) { await p.focus(`.wh [role="button"][data-el="${right.get(ask) ?? 'fire'}"]`); await p.keyboard.press('Enter'); right.set(ask, await p.$eval('.wh .hot', (x) => x.dataset.el)); continue; }
        const key = ask.replace('From before|', ''), all = await p.$$('.pl-body .opts .opt'); if (!all.length) throw new Error(`a step this check cannot play: ${ask}`);
        const say = await Promise.all(all.map((b) => b.evaluate((x) => x.getAttribute('aria-label') || x.textContent.trim()))), at = say.indexOf(right.get(key));
        await all[at < 0 ? 0 : miss(ask) ? (at + 1) % all.length : at].click(); right.set(key, await p.$eval('.opt.yes', (x) => x.getAttribute('aria-label') || x.textContent.trim()));
      }
      throw new Error('the round did not end');
    },
    /** Through what the round earned, to its last screen. */
    earned: async () => { while (!(await p.$('.play .btn.ghost.go'))) { await p.click('.play .go'); await p.waitForTimeout(60); } },
  };
  return t;
}

/** Everything the first lesson asks, with the answers, so that a slip in it is made on purpose and never by guessing. */
const THOTH = { 'Where does Thoth come from?': 'Egypt', 'Which bird’s head does Thoth have?': 'An ibis', 'What did Egyptians say Thoth invented?': 'Writing', 'What was the heart weighed against?': 'A feather',
  'What did Thoth do at the weighing?': 'He wrote down the result', 'What brought Horus back to life?': 'Thoth’s words of power', 'Who cried out to the sky for help?': 'Isis, his mother', 'Which of these would belong to Thoth?': 'A page full of writing' };
/** This one runs alone at the end, as it stops the app to take the network away. */
const LAST = 'old links';
const CHECKS = {
  async 'a new learner'() {
    const t = await visit('', undefined, { page: 'hermetics.html' }), { p } = t; await Promise.all([p.waitForURL(/hermetics-temple/), p.click('.gate .btn')]); await p.waitForSelector('.sheet .btn'); check('Enter leads to the welcome', await t.dialog(), 'Hermetics');
    await t.press('.sheet [data-hello]'); check('and the welcome into the Gate', [await t.dialog(), await t.at(), await t.says('.rm-at')], ['', ' The Gate', 'Neophyte level · Room 1 of 11']);
    const light = (s) => p.$eval(s, (b) => getComputedStyle(b).color); check('the button has the temple’s light words, and not another course’s dark ones', await light('.rm-go .btn'), 'rgb(255, 255, 255)');
    await t.press('.rm-go [data-start]'); check('and so has Continue in a lesson', await light('.pl-foot .go'), 'rgb(255, 255, 255)'); 
    const asked = []; for (const [ask, answer] of Object.entries(THOTH)) t.right.set(ask, answer); const first = Object.keys(THOTH)[0], n = Object.keys(THOTH).length, had = (await t.kept())?.learn?.xp ?? 0;
    await t.play({ see: (ask, told) => { if (!told) asked.push(ask); }, miss: (ask) => ask === first && asked.filter((x) => x === ask).length === 1 });
    check('the lesson asks what this check knows, and the wrong answer comes back, once', asked.slice().sort(), [...Object.keys(THOTH), first].sort()); check('it ends with exactly one slip', [await t.says('.won .over'), await t.says('.won .teach')], ['Thoth, who knows the words', `${n - 1} of ${n} right first time.`]);
    const won = Number((await t.says('.won .big-xp b')).slice(1)); check('and what it says was earned is what was saved', [won > 0, (await t.kept()).learn.xp - had, await p.$$eval('.won .parts b', (all) => all.reduce((a, b) => a + Number(b.textContent), 0))], [true, won, won]);
    await t.earned(); await t.press('.play .btn.ghost.go'); check('Back to the room leads to the Gate, with a tick', [(await t.at()).split(' ').slice(1).join(' '), await p.$$eval('.rm-row.done', (all) => all.map((b) => b.dataset.lesson))], ['The Gate', ['h1-1']]);
    await p.reload(); await p.waitForSelector('.rm-go .btn'); check('after a reload Continue gives the second lesson', [await t.says('.rm-go .btn'), await p.$eval('.rm-go .btn', (b) => b.dataset.start)], ['Continue', 'h1-2']); await t.close();
  },
  async 'the whole Gate'() {
    const t = await visit('', undefined); await t.press('.sheet [data-hello]'); await t.press('.rm-go [data-start]');
    for (let n = 1; n < 6; n++) { await t.play(); await t.earned(); await t.press('.play [data-next]'); check(`Next leads to lesson ${n + 1}`, await t.at(), `#l=h1-${n + 1} a lesson`); }
    await t.play(); await t.earned(); await t.press('.play .btn.ghost.go'); check('the last one leads back to the Gate', await t.at(), '#r=gate The Gate');
    check('where the next door is open', await t.says('.rm-go .btn'), 'Through the next door'); await t.press('.rm-go .btn'); check('and leads into the Hall', await t.at(), '#r=hall The Hall of Seven Principles'); await t.close();
  },
  async 'someone coming back'() {
    const nine = OLD.slice(0, 9), before = JSON.parse(saved(nine, {})); let t = await visit('#work', JSON.stringify(before)); check('with nine lessons, the note is there', await t.dialog(), 'The Work has become a temple');
    await t.press('.sheet [data-start="h1-1"]'); check('Start at the Gate opens the first lesson', await t.at(), '#l=h1-1 a lesson'); await t.leave(); await t.p.evaluate(() => { location.hash = '#work'; }); await t.settle();
    check('left again, Continue gives the lesson they were at', await t.p.$eval('.rm-go [data-start]', (b) => [b.textContent, b.dataset.start]), ['Continue', 'w2-3']);
    const now = (await t.kept()).learn; check('and nothing they had is changed', [now.xp, now.work.done], [before.learn.xp, before.learn.work.done]); await t.close();

    t = await visit('#work', saved(OLD, {})); check('with all thirty-eight, the note has one button', await t.p.$$eval('.sheet .btn', (all) => all.map((b) => b.textContent)), ['Start at the Gate']); await t.press('.sheet [data-close]'); const shut = [];
    for (const id of OLD) { await t.p.evaluate((h) => { location.hash = h; }, `#l=${id}`); await t.p.waitForTimeout(60); if (await t.at() !== `#l=${id} a lesson` || !(await t.p.$('.pl-body h2'))) shut.push(id); } check('and every old lesson opens', shut, []); await t.close();
  },
  async 'a lesson that is not open'() {
    const t = await visit('#l=w5-3', undefined); check('leads someone new to its room', await t.at(), '#r=black The Black Chamber'); await t.close();
  },
  async 'a question from before'() {
    const t = await visit('#l=h1-6', saved(ALL.slice(0, 6))); await t.play(); await t.earned(); await t.press('.play .btn.ghost.go');   // this teaches the check the answers that it has to miss
    let before = [], missed = false; const open = async () => { await t.p.evaluate(() => { location.hash = '#r=hall'; }); await t.settle(); await t.press('[data-lesson="h2-1"]'); await t.press('.sheet [data-start]'); };
    await open(); await t.play();
    for (let i = 0; i < 6 && !missed; i++) { await t.earned(); await t.press('.play .btn.ghost.go'); await open(); before = []; await t.play({ see: async (ask, told) => { if (!ask.startsWith('From before')) return; if (told) missed = !!(await t.p.$('.opt.no')); else before.push(ask); }, miss: (ask) => ask.startsWith('From before') }); }
    check('answered wrong, it is explained and does not come back', [missed, before.length], [true, 1]);
    check('and a lesson without a slip still earns No mistakes', [await t.says('.won h2'), await t.p.$$eval('.won .parts span', (all) => all.some((x) => x.textContent === 'No mistakes'))], ['Without a mistake', true]); await t.close();
  },
  async 'the label of a lesson'() {
    const t = await visit('#l=w1-2', saved(ALL)), seen = []; const note = () => t.p.$eval('.k-from', (f) => { const n = f.querySelector('.k-note'), a = n.querySelector('a'); return [f.querySelector('.k-era').getAttribute('aria-expanded'), n.getClientRects().length > 0, a.getClientRects().length > 0 && a.textContent.length > 10 && a.href.startsWith('https://')]; });
    check('a question from before comes first, with no label', [await t.says('.k-before'), !!(await t.p.$('.k-era'))], ['From before', false]); await t.press('.pl-body .opt'); await t.press('.pl-foot .go');
    check('the first step that teaches says how old that is, and is closed', [await t.says('.k-era'), ...await note()], ['Ancient', 'false', false, false]); await t.press('.k-era'); check('a press opens it on its note and its source', await note(), ['true', true, true]); await t.press('.k-era'); check('and another closes it', await note(), ['false', false, false]);
    await t.play({ see: async () => { const now = await t.p.$eval('.pl-body', (b) => [b.classList.contains('t-teach'), !!b.querySelector('.k-era')]); if (now[0]) seen.push(now[1]); else if (now[1]) seen.push('on a question'); } });
    check('no other step of the lesson has it', [seen[0], seen.length > 1, seen.slice(1).some(Boolean)], [true, true, false]); await t.close();
  },
  /** Measured with the room around a thing that also takes the finger. A link inside running text is left out, as its line sets its height. */
  async 'every size of screen'() {
    const half = saved(ALL.slice(0, 9)), PLACES = [['hermetics.html', ''], ['hermetics.html', '#rhythm'], ['hermetics.html', '#aether'], ...['#r=gate', '#r=hall', '#r=court', '#r=black', '#practice', '#elements', '#rewards', '#l=h1-5', '#l=h2-1'].map((h) => ['', h]), ['', '#work', '.rooms-b'], ['', '#r=gate', '[data-lesson="h1-2"]'], ['', '#l=h1-1', '.k-era']];
    for (const size of [[320, 568], [844, 390], [1440, 900]]) {
      const wide = [], small = []; for (const [page, hash, press] of PLACES) {
        const t = await visit(hash, half, { page, size }); await t.settle(); if (press) await t.press(press); const where = `${page}${hash}${press ?? ''}`;
        const got = await t.p.evaluate(() => { const on = (e) => e.getClientRects().length && !e.closest('[inert]'); return { wide: [document.documentElement, ...document.querySelectorAll('.view, .play, .pl-body, .sheet, .sh-in')].some((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth),
          small: [...document.querySelectorAll('button, .btn, .pill, [role="button"], .more .main, .rl-row[href], .rl-page, .rm-back, a.back, .tile, .portal, .ky-from a, .k-note a')].filter(on).filter((e) => { const r = e.getBoundingClientRect(); if (r.width >= 43.5 && r.height >= 43.5) return false;
            e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return [[0, -21.5], [0, 21.5], [-21.5, 0], [21.5, 0]].some(([dx, dy]) => !e.contains(document.elementFromPoint(q.x + q.width / 2 + dx, q.y + q.height / 2 + dy))); }).map((e) => `${e.className || e.tagName} ${e.textContent.trim().slice(0, 20)}`) }; });
        if (got.wide) wide.push(where); for (const x of got.small) small.push(`${where}: ${x}`); await t.close();
      }
      check(`nothing scrolls sideways at ${size.join(' x ')}`, wide, []); if (size[0] < 1000) check('and nothing to tap there is smaller to the finger than 44 px', small, []);
    }
  },
  async 'a lesson by keyboard alone'() {
    for (const motion of ['reduce', 'no-preference']) {
      const t = await visit('#r=hall', saved(ALL.slice(0, 6)), { motion }), { keyboard } = t.p, how = motion === 'reduce' ? ', with less motion' : ''; for (let i = 0; i < 30 && !(await t.p.evaluate(() => document.activeElement.matches('.rm-go .btn'))); i++) await keyboard.press('Tab');
      await keyboard.press('Enter'); await t.p.waitForSelector('.pl-body'); let steps = 0, lost = 0; const right = new Map(), ask = () => t.p.$eval('.pl-body', (b) => [...b.querySelectorAll('h2, blockquote')].map((x) => x.textContent).join('|')), all = () => t.p.$$eval('.pl-body .opt', (o) => o.map((x) => x.textContent.trim()));
      for (; steps < 120 && !(await t.p.$('.play .won')); steps++) { if (await t.p.$('.pl-foot .go')) { if (!(await t.p.evaluate(() => document.activeElement.matches('.pl-foot .go')))) lost++; await keyboard.press('Enter'); } else if (await t.p.$('.pl-body .opt')) { const q = await ask(); await keyboard.press(String(Math.max(0, (await all()).indexOf(right.get(q))) + 1)); right.set(q, await t.p.$eval('.opt.yes', (x) => x.textContent.trim())); } await t.p.waitForTimeout(40); }
      check(`h2-1 can be played to its end${how}, with Continue always in focus`, [!!(await t.p.$('.play .won')), lost], [true, 0]);
      for (let i = 0; i < 12 && !(await t.p.$('.play .btn.ghost.go')); i++) { await keyboard.press('Enter'); await t.p.waitForTimeout(80); } await keyboard.press('Tab'); await keyboard.press('Enter'); await t.p.waitForTimeout(400); check(`and left for its room${how}`, [await t.at(), await t.focus()], ['#r=hall The Hall of Seven Principles', 'H1 The Hall of Seven Principles']); await t.close();
    }
  },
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

    t = await visit('#work', saved(ALL.slice(0, 3))); await t.press('.rm-go [data-start]'); await t.back(); check('the browser’s own Back leaves a lesson', await t.at(), '#work The Gate');
    for (const h of ['#rewards', '#l=h1-2']) { await t.p.evaluate((x) => { location.hash = x; }, h); await t.settle(); } await t.leave(); check('and is forgotten: a lesson come to by its address leads to its room', await t.at(), '#r=gate The Gate'); await t.close();

    for (const [how, again] of [['a reload', (t) => t.p.reload()], ['Back and then Forward', async (t) => { await t.back(); await t.p.evaluate(() => history.forward()); }]]) {
      t = await visit('#practice', saved(gate)); await t.p.evaluate(() => { location.hash = '#r=gate'; }); await t.settle(); await t.lesson('h1-2'); await again(t); await t.p.waitForSelector('.pl-body'); await t.settle(); check(`after ${how} the lesson is there`, await t.at(), '#l=h1-2 a lesson');
      await t.leave(); check('leaving it leads to its room', await t.at(), '#r=gate The Gate'); await t.back(); check('and one press of Back to the page before', await t.at(), '#practice Practice'); await t.close();
    }

    t = await visit('#l=h1-2', saved(gate)); await t.leave(); check('a lesson the page was opened at leads to its room', await t.at(), '#r=gate The Gate'); check('and moves the focus to its name', await t.focus(), 'H1 The Gate'); await t.close();

    t = await visit('#practice', saved(ALL.slice(0, 20))); await t.press('[data-act="practice"]'); await t.leave(); check('leaving a practice round leads to the page it began on', await t.at(), '#practice Practice'); await t.close();
  },
  async 'the note at the door'() {
    const t = await visit('#work', saved(OLD.slice(0, 10), {})), raw = () => t.p.evaluate(() => localStorage.getItem('orrery.progress')), was = await raw(), noted = () => t.p.evaluate(() => !document.querySelector('.sheet').hidden); check('someone from before the temple is greeted', await noted(), true);
    await t.p.evaluate(() => { location.hash = '#r=court'; }); await t.settle(); check('another address closes the note, and it does not come again', await noted(), false);
    await t.p.evaluate(() => { location.hash = '#work'; }); await t.settle(); check('nor at the next one', await noted(), false); check('answering it leaves the saved progress as it was, to the letter', await raw() === was, true);
    await t.p.reload(); await t.p.waitForSelector('.view h1'); await t.settle(); check('nor after a reload', await noted(), false); await t.close();
    for (const size of [[390, 844], [320, 568]]) { const s = await visit('#work', saved(OLD.slice(0, 10), {}), { size }); check(`both its buttons are in sight at ${size.join(' x ')}`, await s.p.$$eval('.sheet .btn', (all) => all.map((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })), [true, true]); check('and its words are not cut off', await s.p.$eval('.sheet .rm-at', (e) => e.getBoundingClientRect().top >= 0), true); await s.close(); }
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
    const open = async (at, progress) => { const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', serviceWorkers: 'block' }), p = await c.newPage(); watch(p, `hermetics.html${at}`);
      await c.addInitScript((s) => { if (s) localStorage.setItem('orrery.progress', s); }, progress); await p.goto(`${HOME}hermetics.html${at}`); await p.waitForTimeout(400); return { c, p }; };
    const kept = (p) => p.evaluate(() => localStorage.getItem('orrery.progress')), says = (p) => p.$$eval('.gate :is(.rm-at, .btn, .rm-word, .gate-far)', (all) => all.filter((x) => !x.hidden).map((x) => x.textContent.trim()));
    let { c, p } = await open('', undefined); check('someone new is asked to enter', (await says(p))[0], 'Enter'); check('the button is in sight on a phone', await p.$eval('.gate .btn', (b) => b.getBoundingClientRect().bottom < 844), true); check('and nothing is saved', await kept(p), null);
    await p.focus('.tile[href="#rhythm"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); check('a principle opens from the keyboard, and has the focus', await p.evaluate(() => `${location.hash} ${document.activeElement.textContent}`), '#rhythm Rhythm');
    await p.focus('[data-step="1"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); check('Next leads on, with the focus on the new name, in sight', await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return `${location.hash} ${e.tagName} ${e.textContent} ${r.top >= 0 && r.bottom <= innerHeight}`; }), '#cause H1 Cause and Effect true');
    const way = () => p.$eval('.key-view .more', (n) => [n.querySelector('.main').textContent, n.innerText.includes('The Gate comes first')]); check('the Hall is not open yet, so it can only be seen', await way(), ['See it in the temple', true]);
    await p.evaluate(() => history.back()); await p.waitForTimeout(600); check('Back leads to the front page, and to the tile', await p.evaluate(() => `${location.hash}${document.activeElement.getAttribute('href')} ${document.querySelector('.el-view').hidden}`), '#rhythm true'); await c.close();
    const before = saved(ALL.slice(0, 3), {}); ({ c, p } = await open('', before)); check('a learner is asked to go on, with the title, the next lesson and the count', await says(p), ['Neophyte', 'Continue', 'Next: The Emerald Tablet', '3 of 52 lessons finished']); check('and nothing is saved for them either', await kept(p), before); await c.close();
    for (const [n, want] of [[3, ['See it in the temple', true]], [6, ['Learn it in the temple', false]]]) { ({ c, p } = await open('#rhythm', saved(ALL.slice(0, n)))); check(`with ${n} lessons of the Gate finished, a principle says so`, await p.$eval('.key-view .more', (x) => [x.querySelector('.main').textContent, x.innerText.includes('The Gate comes first')]), want); await c.close(); }
  },
  async [LAST]() {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), p = await c.newPage(); p.on('pageerror', (e) => errors.push(`an old link: ${e.message}`));   // the console tells of every file the network could not give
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
    const run = async (name) => { const lines = []; await group.run({ log: (x) => lines.push(x) }, () => CHECKS[name]().catch((e) => check(name, e.message.split('\n')[0], ''))); console.log(`\n${name}\n${lines.join('\n')}`); };
    await Promise.all(Object.keys(CHECKS).filter((name) => name !== LAST).map(run)); await run(LAST);
    console.log('');
    check('no error on any page', errors, []);
  } catch (e) { check('the browser and the app start', e.message, ''); } finally { await browser?.close(); app.kill(); }
  console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})();
