/**
 * Gradients that fade to transparent, turned into small pictures before printing.
 *
 * Chromium writes such a gradient into a PDF as a shading under a luminosity mask, and Ghostscript drops it without a
 * word: the coloured line along the top of a panel was in the RGB file and gone from the CMYK one. A picture with an
 * alpha channel says the same and comes through. A gradient between solid colours is left alone: it stays a shading.
 */

export interface Fade {
  kind: 'linear' | 'radial';
  /** Degrees, as CSS counts them: 0 is up, 90 is to the right. */
  angle: number;
  from: number[];
  to: number[];
}

const rgba = (c: string) => {
  const [r, g, b, a = 1] = (c.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  return [r, g, b, a];
};

/** Reads a computed `background-image`. Null when it is not a two-colour gradient, or when both its colours are solid. */
export function readFade(css: string): Fade | null {
  const kind = css.match(/^(linear|radial)-gradient\(/)?.[1] as Fade['kind'] | undefined;
  const colours = css.match(/rgba?\([^)]*\)/g);
  if (!kind || colours?.length !== 2) return null;
  const [from, to] = colours.map(rgba);
  if (from[3] === 1 && to[3] === 1) return null;
  return { kind, angle: Number(css.match(/(-?[\d.]+)deg/)?.[1] ?? 180), from, to };
}

/** The colour part of the way along, mixed as CSS mixes it: by how much of each colour is there to be seen. */
export function mix({ from, to }: Pick<Fade, 'from' | 'to'>, t: number): number[] {
  const a = from[3] * (1 - t) + to[3] * t;
  if (a === 0) return [...(t < 0.5 ? from : to).slice(0, 3), 0];
  return [...[0, 1, 2].map((i) => (from[i] * from[3] * (1 - t) + to[i] * to[3] * t) / a), a];
}

/** How far along the gradient a point is, in a box `w` by `h`. */
export function along(f: Pick<Fade, 'kind' | 'angle'>, x: number, y: number, w: number, h: number): number {
  const dx = x - w / 2, dy = y - h / 2;
  if (f.kind === 'radial') return Math.min(1, Math.hypot(dx, dy) / Math.hypot(w / 2, h / 2));
  const r = (f.angle * Math.PI) / 180, s = Math.sin(r), c = Math.cos(r);
  const length = Math.abs(w * s) + Math.abs(h * c);
  return Math.min(1, Math.max(0, 0.5 + (dx * s - dy * c) / length));
}

/** 150 dots to the inch is plenty for a smooth change of colour. */
const dots = (px: number) => Math.min(1200, Math.max(4, Math.round((px / 96) * 150)));

function picture(f: Fade, w: number, h: number): string {
  // along one axis only, the other needs no detail
  const flat = f.kind === 'linear' && f.angle % 90 === 0, across = Math.abs(f.angle % 180) === 90;
  const pw = flat && !across ? 4 : dots(w), ph = flat && across ? 4 : dots(h);
  const canvas = document.createElement('canvas');
  canvas.width = pw;
  canvas.height = ph;
  const ctx = canvas.getContext('2d')!, image = ctx.createImageData(pw, ph);
  for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
    const [r, g, b, a] = mix(f, along(f, ((x + 0.5) / pw) * w, ((y + 0.5) / ph) * h, w, h));
    image.data.set([r, g, b, a * 255].map(Math.round), (y * pw + x) * 4);
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

/** Swaps every fading gradient under `root` for its picture. Returns how many there were. */
export async function flattenFades(root: HTMLElement): Promise<number> {
  const made = new Map<string, string>();
  let n = 0;
  for (const el of root.querySelectorAll<HTMLElement>('[style*="gradient"]')) {
    const css = getComputedStyle(el), fade = readFade(css.backgroundImage);
    if (!fade) continue;
    const w = el.clientWidth || parseFloat(css.width), h = el.clientHeight || parseFloat(css.height);
    if (!(w > 0) || !(h > 0)) continue;
    const key = `${css.backgroundImage} ${w} ${h}`;
    if (!made.has(key)) made.set(key, picture(fade, w, h));
    el.style.backgroundImage = `url("${made.get(key)}")`;
    el.style.backgroundSize = '100% 100%';
    n++;
  }
  // a background has no load event of its own
  await Promise.all([...made.values()].map((src) => Object.assign(new Image(), { src }).decode()));
  return n;
}
