// The weather behind the Path on Home: that of the card the next lesson opens with, as on the Path itself. One canvas is
// kept and moved into each redraw of Home, and nothing is drawn while it is off the screen or Home is put away.
import type { Weather } from './deck/atmosphere';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches, lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

export class PathSky {
  private canvas = Object.assign(document.createElement('canvas'), { className: 'hp-sky' });
  private parts: { make: (slug: string) => Weather; card: { w: number; h: number } } | null = null;
  private weather: Weather | null = null;
  private slug = ''; private raf = 0; private last = 0; private t = 0; private seen = false;

  constructor() {
    this.canvas.setAttribute('aria-hidden', 'true');
    new IntersectionObserver((es) => { this.seen = es[es.length - 1].isIntersecting; if (this.seen) this.start(); }).observe(this.canvas);
    document.addEventListener('visibilitychange', () => this.start());
    new ResizeObserver(() => { if (still) this.frame(performance.now()); }).observe(this.canvas);
    void Promise.all([import('./deck/atmosphere'), import('./deck/scenes'), import('./deck/signature')]).then(([a, s, g]) => {
      this.parts = { make: (slug) => new a.Weather(g.entry(slug).sig, lite), card: s.card }; this.dress(); this.start();
    }).catch(() => { /* offline before it was ever loaded: the widget keeps its plain background */ });
  }
  mount(host: HTMLElement, slug: string) {
    host.prepend(this.canvas);
    if (slug !== this.slug) { this.slug = slug; this.dress(); }
    this.start();
  }
  private dress() { if (this.parts && this.slug) { this.weather = this.parts.make(this.slug); if (still) this.frame(performance.now()); } }
  private start() {
    if (this.raf || !this.weather) return;
    if (still) { this.frame(performance.now()); return; }
    const tick = (ms: number) => {
      if (document.hidden || !this.seen || !this.canvas.isConnected) { this.raf = 0; return; }
      this.raf = requestAnimationFrame(tick);
      if (ms - this.last >= (lite ? 40 : 30)) this.frame(ms);
    };
    this.raf = requestAnimationFrame(tick);
  }
  private frame(ms: number) {
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight, at = c.parentElement?.querySelector('.hp-card')?.getBoundingClientRect(); if (!w || !h || !at || !this.weather || !this.parts) return;
    const dt = still ? 0 : Math.min(0.05, (ms - (this.last || ms)) / 1000), r = c.getBoundingClientRect(), dpr = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    this.last = ms; this.t += dt;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // the card's size is shared with the other scenes on Home, so it is set for each drawing
    this.parts.card.w = at.width; this.parts.card.h = at.height;
    this.weather.draw(g, w, h, at.left + at.width / 2 - r.left, at.top + at.height / 2 - r.top, this.t, dt, 1);
  }
}
