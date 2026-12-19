// The pages still to come: Mysticism and Quantum (Kabbalah has its own, src/kabbalah). Each is a hall with its emblem drawing itself over its
// own moving ground, a word on what the part will hold, the chapters planned for it, and the pages of Lumerian that
// already touch on it. The page reads which part it is from <body data-soon>.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './soon.css';
import '../pageHeader.css';
import { soonFig, type SoonId } from './figures';
import { Field } from './field';

interface Chapter { name: string; line: string }
interface Topic { name: string; over: string; line: string; intro: string; chapters: Chapter[]; related: [string, string, string][] }

const TOPICS: Record<Exclude<SoonId, 'kabbalah'>, Topic> = {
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

const id = document.body.dataset.soon as Exclude<SoonId, 'kabbalah'>, t = TOPICS[id];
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
