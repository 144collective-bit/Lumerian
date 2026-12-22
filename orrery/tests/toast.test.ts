// The line at the foot of the app: a notice nobody asked for waits until an "Undo" has had its time.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fake = () => {
  const on = new Set<string>(), kids: unknown[] = [];
  return { textContent: '', kids, onclick: null as null | (() => void), append: (...k: unknown[]) => { kids.push(...k); },
    classList: { contains: (c: string) => on.has(c), add: (...c: string[]) => c.forEach((x) => on.add(x)), remove: (...c: string[]) => c.forEach((x) => on.delete(x)), toggle: (c: string, f: boolean) => { if (f) on.add(c); else on.delete(c); } } };
};
describe('toasts', () => {
  const line = fake();
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('window', globalThis); vi.stubGlobal('document', { querySelector: () => line, getElementById: () => line, createElement: fake }); });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
  it('keeps an Undo up while a notice waits its turn', async () => {
    const { toast, notice } = await import('../src/modal');
    toast('Added', 7000, { label: 'Undo', run: () => {} });
    notice('Ready offline');
    vi.advanceTimersByTime(6500);
    expect(line.textContent).toBe('Added');
    vi.advanceTimersByTime(2000);
    expect(line.textContent).toBe('Ready offline');
    notice('Badge earned'); // no button showing: at once
    expect(line.textContent).toBe('Badge earned');
  });
  it('runs what the button offers, once, and goes', async () => {
    const { toast } = await import('../src/modal'), run = vi.fn();
    toast('Added', 7000, { label: 'Undo', run });
    (line.kids[line.kids.length - 1] as { onclick: () => void }).onclick();
    expect(run).toHaveBeenCalledTimes(1);
    expect(line.classList.contains('show')).toBe(false);
  });
});
