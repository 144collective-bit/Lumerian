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
