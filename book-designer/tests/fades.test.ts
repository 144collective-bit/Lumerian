import { describe, expect, it } from 'vitest';
import { along, mix, readFade } from '../src/render/fades';

describe('gradients that fade to transparent, on their way to print', () => {
  it('picks out the ones with a see-through end, and leaves solid ones as they are', () => {
    expect(readFade('linear-gradient(90deg, rgba(90, 232, 220, 0), rgba(90, 232, 220, 0.55))')).toEqual({ kind: 'linear', angle: 90, from: [90, 232, 220, 0], to: [90, 232, 220, 0.55] });
    expect(readFade('radial-gradient(circle, rgba(0, 0, 0, 0.5), rgb(9, 8, 7))')).toMatchObject({ kind: 'radial', to: [9, 8, 7, 1] });
    // a browser leaves out an angle of 180 degrees
    expect(readFade('linear-gradient(rgba(0, 0, 0, 0), rgb(1, 2, 3))')?.angle).toBe(180);
    expect(readFade('linear-gradient(45deg, rgb(1, 2, 3), rgb(4, 5, 6))')).toBeNull();
    expect(readFade('none')).toBeNull();
    expect(readFade('repeating-linear-gradient(45deg, rgba(0, 0, 0, 0), rgb(1, 2, 3))')).toBeNull();
  });

  it('mixes colours by how much of each is seen, so a fade keeps its own colour', () => {
    expect(mix({ from: [0, 0, 0, 0], to: [200, 100, 50, 1] }, 0.5)).toEqual([200, 100, 50, 0.5]);
    expect(mix({ from: [0, 0, 0, 1], to: [100, 100, 100, 1] }, 0.25)).toEqual([25, 25, 25, 1]);
    expect(mix({ from: [1, 2, 3, 0], to: [4, 5, 6, 0] }, 0)).toEqual([1, 2, 3, 0]);
  });

  it('runs the way CSS does: 90 degrees to the right, 180 down, a circle out to the corners', () => {
    expect(along({ kind: 'linear', angle: 90 }, 25, 5, 100, 10)).toBeCloseTo(0.25);
    expect(along({ kind: 'linear', angle: 180 }, 50, 2, 100, 10)).toBeCloseTo(0.2);
    expect(along({ kind: 'linear', angle: 45 }, 0, 10, 100, 10)).toBeCloseTo(0);
    expect(along({ kind: 'linear', angle: 45 }, 100, 0, 100, 10)).toBeCloseTo(1);
    expect(along({ kind: 'radial', angle: 0 }, 50, 5, 100, 10)).toBe(0);
    expect(along({ kind: 'radial', angle: 0 }, 100, 10, 100, 10)).toBeCloseTo(1);
  });
});
