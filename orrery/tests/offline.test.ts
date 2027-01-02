import { ROOMS } from '../src/work/rooms';
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { LAYERS } from '../src/deck/doorArt';
import { UNIT_ART, UNIT_FILES } from '../src/learn/unitArt';
import { CARD_COUNT, PLANET_FILES, offlineWords } from '../src/offline';

// Every page vite builds must be precached by the service worker, or it will not open offline until visited.
const root = resolve(import.meta.dirname, '..');
const sw = readFileSync(resolve(root, 'public/sw.js'), 'utf8');
const pages = JSON.parse(sw.match(/const PAGES = (\[[^\]]*\])/)![1].replace(/'/g, '"')) as string[];

describe('offline pages', () => {
  it('precaches every page vite builds', () => {
    const config = readFileSync(resolve(root, 'vite.config.ts'), 'utf8');
    const built = [...config.matchAll(/'([\w/-]+\.html)'/g)].map((m) => m[1]).map((f) => (f === 'index.html' ? './' : f));
    expect(built.length).toBeGreaterThan(1);
    expect([...pages].sort()).toEqual([...new Set(built)].sort());
  });
  it('has a built page for every HTML file at the top of the app and in quantum/', () => {
    const html = [...readdirSync(root), ...readdirSync(resolve(root, 'quantum')).map((f) => `quantum/${f}`)].filter((f) => f.endsWith('.html')).map((f) => (f === 'index.html' ? './' : f));
    expect([...pages].sort()).toEqual(html.sort());
  });
});

// Settings › Offline counts what the worker saves at install; the numbers must match its lists
describe('offline pictures', () => {
  it('saves every card and the planet pictures it promises, and they exist', () => {
    const suits = sw.match(/\[('wands'[^\]]*)\]/)![1].split(',').length, per = Number(sw.match(/length: (\d+) \}, \(_, i\) => `\$\{s\}/)![1]);
    const majors = Number(sw.match(/length: (\d+) \}, \(_, i\) => `major-/)![1]);
    expect(majors + suits * per).toBe(CARD_COUNT);
    const planets = JSON.parse(sw.match(/const planets = (\[[^\]]*\])/)![1].replace(/'/g, '"')) as string[];
    expect(planets.length + 1).toBe(PLANET_FILES);   // and Saturn's ring
    expect(sw).toContain("'textures/saturn_ring.png'");
    const tarot = readdirSync(resolve(root, 'public/tarot')).filter((f) => /^[a-z]+-\d\d\.webp$/.test(f));
    expect(tarot.length).toBe(CARD_COUNT);
    const tex = readdirSync(resolve(root, 'public/textures'));
    for (const p of planets) expect(tex).toContain(`${p}.jpg`);
  });
  it('saves every layer of the Tarot page\'s doors and every drawing on the Path, and they exist', () => {
    const list = (n: string) => JSON.parse(sw.match(new RegExp(`const ${n} = (\\[[^\\]]*\\])|${n} = (\\[[^\\]]*\\])`))!.slice(1).find(Boolean)!.replace(/\.\.\.figures, /, '').replace(/'/g, '"')) as string[], figures = list('figures');
    const kept = [...[...list('doors'), ...figures].map((x) => `${x}-s`), ...[...figures, ...list('lines')].map((x) => `${x}-l`)];
    const saved = JSON.parse(sw.match(/const doors = (\[[^\]]*\])/)![1].replace(/'/g, '"')) as string[], used = Object.values(LAYERS).flat();
    expect([...saved].sort()).toEqual([...used].sort());
    for (const f of UNIT_FILES) expect(kept).toContain(f);
    expect(sw).toContain('lines.map((x) => `medals/${x}.webp`)');
    expect(readdirSync(resolve(root, 'public/medals')).sort()).toEqual([...new Set(list('lines').concat(figures))].map((x) => `${x}.webp`).sort());
    for (const a of Object.values(UNIT_ART)) expect(existsSync(resolve(root, `public/medals/${a}.webp`))).toBe(true);
    expect(readdirSync(resolve(root, 'public/doors')).sort()).toEqual([...used, ...kept].map((f) => `${f}.webp`).sort());
  });
  it('saves the Library\'s books as Home shows them, and they exist', () => {
    const index = JSON.parse(readFileSync(resolve(root, 'public/library/index.json'), 'utf8')) as { books: { id: string }[] };
    const books = JSON.parse(sw.match(/const books = (\[[^\]]*\])/)![1].replace(/'/g, '"')) as string[], have = readdirSync(resolve(root, 'public/library/bindings'));
    expect([...books].sort()).toEqual(index.books.map((b) => b.id).sort());
    for (const b of books) for (const k of ['s', 'sp']) expect(have).toContain(`${b}-${k}.webp`);
  });
  it('saves the temple\'s rooms in the small size, keeps each picture once seen, and holds every picture to its weight', () => {
    const names = [...new Set(ROOMS.map((r) => r.still))].sort(), kept = JSON.parse(sw.match(/(\[[^\]]*\])\.map\(\(x\) => `temple\/\$\{x\}-s\.webp`/)![1].replace(/'/g, '"')) as string[];
    expect([...kept].sort()).toEqual(names); expect(readdirSync(resolve(root, 'public/temple')).sort()).toEqual(names.flatMap((n) => [`${n}-s.webp`, `${n}.webp`]).sort());
    for (const n of names) { expect(statSync(resolve(root, `public/temple/${n}.webp`)).size, n).toBeLessThanOrEqual(250_000); expect(statSync(resolve(root, `public/temple/${n}-s.webp`)).size, n).toBeLessThanOrEqual(80_000); }
    expect(sw).toMatch(/const immutable = .*\|temple\|/);
    const rules = (JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8')) as { headers: { source: string; headers: unknown }[] }).headers, of = (d: string) => rules.find((h) => h.source === `/${d}/(.*)`)?.headers;
    expect(of('temple')).toBeDefined(); expect(of('temple')).toEqual(of('tarot'));
  });
  it('words each state for Settings', () => {
    expect(offlineWords({ state: 'ready', cards: 78, planets: 12 })).toMatch(/^Ready offline\. All 78 cards/);
    expect(offlineWords({ state: 'partial', cards: 70, planets: 12 })).toContain('70 of 78 cards and 12 of 12');
    expect(offlineWords({ state: 'saving', cards: 0, planets: 0 })).toMatch(/^Saving/);
    expect(offlineWords({ state: 'off', cards: 0, planets: 0 })).toMatch(/not available/);
  });
});
