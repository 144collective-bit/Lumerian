import { describe, it, expect, beforeEach } from 'vitest';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { needsWelcome, markWelcomed } = await import('../src/onboard');
beforeEach(() => mem.clear());

describe('the welcome', () => {
  it('greets a first visit only', () => {
    expect(needsWelcome(false)).toBe(true);
    expect(needsWelcome(true)).toBe(false);                          // someone from before the welcome, who took the tour
    mem.set('orrery.charts', JSON.stringify({ charts: [{ id: 'a' }] }));
    expect(needsWelcome(false)).toBe(false);                         // already has a chart
    mem.clear(); markWelcomed();
    expect(needsWelcome(false)).toBe(false);
  });
});
