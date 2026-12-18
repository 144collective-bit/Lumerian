// The pages still to come: Kabbalah, Mysticism and Quantum. Each is a hall with its emblem drawing itself over its
// own moving ground, a word on what the part will hold, the chapters planned for it, and the pages of Lumerian that
// already touch on it. The page reads which part it is from <body data-soon>.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './soon.css';
import { soonFig, type SoonId } from './figures';
import { Field } from './field';

interface Chapter { name: string; line: string }
interface Topic { name: string; over: string; line: string; intro: string; chapters: Chapter[]; related: [string, string, string][] }

const TOPICS: Record<SoonId, Topic> = {
  kabbalah: {
    name: 'Kabbalah', over: 'The Tree of Life · and its paths', line: 'Ten spheres, twenty-two paths, and one light coming down',
    intro: 'The Kabbalah maps how the one light of the Ein Sof comes down into the world through ten spheres, and how a soul climbs back along the twenty-two paths between them. This part of Lumerian will walk the Tree sphere by sphere, with its Hebrew letters, its four worlds and its ties to the planets and the trumps.',
    chapters: [
      { name: 'The Ten Sephiroth', line: 'Crown to Kingdom: each sphere, its divine name, its angel and its planet' },
      { name: 'The Twenty-two Paths', line: 'The Hebrew letters that join the spheres, and the trumps that walk them' },
      { name: 'The Four Worlds', line: 'Emanation, creation, formation and action, and the four suits' },
      { name: 'The Three Pillars', line: 'Severity, Mercy and the middle way between them' },
      { name: 'Ein Sof', line: 'The light without end, and the three veils before the Crown' },
    ],
    related: [
      ['./#tree', 'The Tree of Life', 'In Arcana, with today’s planets on it'],
      ['deck.html?g=major#major-00', 'The Major Arcana', 'The twenty-two trumps of the paths'],
      ['library.html#b=hall&c=the-tree-of-the-sephiroth', 'The Tree of the Sephiroth', 'Manly P. Hall'],
      ['library.html#b=isis2&c=chapter-v-mysteries-of-the-kabala', 'Mysteries of the Kabala', 'H. P. Blavatsky'],
    ],
  },
  mysticism: {
    name: 'Mysticism', over: 'The inner way · east and west', line: 'The direct meeting with the sacred, in every tradition',
    intro: 'Behind every religion runs a quieter current: those who sought the sacred not in doctrine but in direct experience. This part of Lumerian will follow them, from the Mysteries of the ancient world to the contemplatives, the Sufis, the yogis and the Hermeticists, and the practices they left behind.',
    chapters: [
      { name: 'The Ancient Mysteries', line: 'Eleusis, Isis, Mithras and the initiations of the old world' },
      { name: 'The Hermetic Way', line: 'As above, so below: Thoth, Hermes and the Emerald Tablet' },
      { name: 'The Contemplatives', line: 'The desert fathers, the Christian mystics and the Sufis' },
      { name: 'The Eastern Paths', line: 'Yoga, Vedanta, the Tao and the Buddhist way of mind' },
      { name: 'Practices', line: 'Meditation, prayer, breath and the inner light' },
    ],
    related: [
      ['library.html#b=hall&c=the-ancient-mysteries-and-secret-societies', 'The Ancient Mysteries', 'Manly P. Hall'],
      ['library.html#b=hall&c=the-life-and-teachings-of-thoth-hermes-trismegistus', 'Thoth Hermes Trismegistus', 'Manly P. Hall'],
      ['library.html#b=hall&c=mystic-christianity', 'Mystic Christianity', 'Manly P. Hall'],
      ['alchemy.html', 'Alchemy', 'The Great Work, the inner art'],
    ],
  },
  quantum: {
    name: 'Quantum', over: 'The physics of the very small', line: 'Waves, chance and the strangeness at the root of matter',
    intro: 'At the smallest scales the world stops behaving like things. Light is both a wave and a particle, an electron is a cloud of chances, and two particles can stay linked across any distance. This part of Lumerian will explain the ideas plainly, and keep clear which are proven physics and which are interpretations of it.',
    chapters: [
      { name: 'Wave and Particle', line: 'The double slit, and light that is both at once' },
      { name: 'Uncertainty', line: 'Heisenberg’s limit on what can be known together' },
      { name: 'Superposition', line: 'Schrödinger’s cat, and many states held at once until measured' },
      { name: 'Entanglement', line: 'Two particles that stay linked across any distance' },
      { name: 'The Quantum Atom', line: 'Orbitals, energy levels, and why matter holds together' },
    ],
    related: [
      ['astronomy.html', 'Astronomy', 'The solar system, measured'],
      ['astronomy.html#/flights', 'Fly near light speed', 'Special relativity, in the Lumen'],
      ['library.html#b=hall&c=pythagorean-mathematics', 'Pythagorean Mathematics', 'Number at the root of things'],
    ],
  },
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const id = document.body.dataset.soon as SoonId, t = TOPICS[id];
document.querySelector('.hall')!.innerHTML = `<header class="top">
    <a class="lbl back" href="./">← Lumerian</a>
    <div class="title"><p class="lbl">${esc(t.over)}</p><h1>${esc(t.name)}</h1></div>
    <span class="lbl back ghost" aria-hidden="true">← Lumerian</span>
  </header>
  <section class="stage" aria-labelledby="soon-h">
    <div class="emb"><span class="halo" aria-hidden="true"></span>${soonFig(id, 'fig')}</div>
    <p class="chip lbl"><i aria-hidden="true"></i>Coming soon</p>
    <h2 id="soon-h" class="kick">${esc(t.line)}</h2>
    <p class="intro">${esc(t.intro)}</p>
  </section>
  <section class="plan" aria-labelledby="plan-h">
    <h2 id="plan-h" class="lbl sect">What will be here</h2>
    <ol class="chapters">${t.chapters.map((c, i) => `<li class="ch" style="--n:${i}"><span class="num">${ROMAN[i]}</span><span class="ch-txt"><b>${esc(c.name)}</b><i>${esc(c.line)}</i></span><small class="lbl soon">Soon</small></li>`).join('')}</ol>
  </section>
  <section class="rel" aria-labelledby="rel-h">
    <h2 id="rel-h" class="lbl sect">Already in Lumerian</h2>
    <nav class="links">${t.related.map(([href, name, under], i) => `<a class="link" href="${href}" style="--n:${i}"><b>${esc(name)}</b><small>${esc(under)}</small><span aria-hidden="true">›</span></a>`).join('')}</nav>
  </section>
  <footer class="foot"><a class="lbl pill" href="./">Back to Lumerian</a></footer>`;

const field = new Field(document.querySelector<HTMLCanvasElement>('.field')!, id);
field.start();
// the chapters and links rise as they come into view
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { threshold: 0.15 });
document.querySelectorAll('.plan, .rel').forEach((s) => seen.observe(s));
addEventListener('pageshow', (e) => { if (e.persisted) field.start(); });
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('on')));
