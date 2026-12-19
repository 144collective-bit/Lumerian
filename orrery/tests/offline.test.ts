import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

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
