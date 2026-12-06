import { describe, it, expect } from 'vitest';
import { aspectKeyHtml } from '../src/aspect-key';
import { astro } from '../src/ephemeris';

describe('the aspect line key', () => {
  it('lists the aspects in use with their colours and meanings', () => {
    astro.minor = false;
    const h = aspectKeyHtml();
    expect(h.match(/<li>/g)).toHaveLength(5);
    expect(h).toContain('background:#e5674e');   // squares are red
    expect(h).toContain('Trine <small>harmony');
    astro.minor = true;
    expect(aspectKeyHtml().match(/<li>/g)).toHaveLength(10);
    astro.minor = false;
  });
});

describe('the aspects in the elements', async () => {
  const { aspectElements } = await import('../src/guide/alchemy-view');
  const row = (name: string) => aspectElements().split('<tr>').find((r) => r.includes(`</span> ${name}<br>`))!;
  it('trines join one element, sextiles and oppositions friendly ones, squares the rest', () => {
    expect(row('Trine')).toContain('The same element');
    expect(row('Trine')).not.toContain('m-friendly');
    for (const n of ['Sextile', 'Opposition']) { expect(row(n)).toContain('m-friendly'); expect(row(n)).not.toMatch(/m-(neutral|contrary|same)/); }
    expect(row('Square')).toMatch(/m-contrary/); expect(row('Square')).toMatch(/m-neutral/); expect(row('Square')).not.toContain('m-friendly');
    expect(row('Quincunx')).not.toMatch(/m-(friendly|same)/);
  });
});
