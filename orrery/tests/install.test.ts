import { describe, it, expect } from 'vitest';
import { shouldOffer, isIos } from '../src/install';

describe('install card', () => {
  const now = Date.UTC(2026, 11, 6);
  it('waits for a second day of use, a way to install, and a month after "not now"', () => {
    expect(shouldOffer({ days: ['a'], later: 0 }, now, true)).toBe(false);
    expect(shouldOffer({ days: ['a', 'b'], later: 0 }, now, true)).toBe(true);
    expect(shouldOffer({ days: ['a', 'b'], later: 0 }, now, false)).toBe(false);
    expect(shouldOffer({ days: ['a', 'b'], later: now - 10 * 864e5 }, now, true)).toBe(false);
    expect(shouldOffer({ days: ['a', 'b'], later: now - 31 * 864e5 }, now, true)).toBe(true);
  });
  it('knows iPhones and iPads, including iPads that say they are Macs', () => {
    expect(isIos('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe(true);
    expect(isIos('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe(false);
    expect(isIos('Mozilla/5.0 (Linux; Android 15)', 5)).toBe(false);
  });
});
