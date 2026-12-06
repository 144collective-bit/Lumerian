// The day as a story: a few full-screen slides (your strongest transit, the Moon in your houses, your
// sign, the card of the day, your practice) that move on by themselves, or with a swipe or a tap on
// either side. Holding a finger down pauses it; Escape or the cross closes it.

export interface Slide { kicker: string; title: string; body: string; art: string; action?: { label: string; act: string } }

const DWELL = 7000;
const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export class Story {
  private el: HTMLElement | null = null;
  private i = 0;
  private started = 0;
  private held = 0;
  private paused = false;
  private raf = 0;
  private back: HTMLElement | null = null;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private act: (a: string) => void) {}

  open(slides: Slide[], accent: string, at = 0) {
    this.close();
    this.back = document.activeElement as HTMLElement | null;
    const el = document.createElement('div');
    el.className = 'story'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Today’s story');
    el.style.setProperty('--acc', accent);
    el.innerHTML = `<div class="st-bars">${slides.map(() => '<i><b></b></i>').join('')}</div>
      <button class="st-x" aria-label="Close">×</button>
      <div class="st-track">${slides.map((s, k) => `<section class="st-slide" aria-roledescription="slide" aria-label="${k + 1} of ${slides.length}">
        <div class="st-art" aria-hidden="true">${s.art}</div>
        <p class="st-kick">${esc(s.kicker)}</p><h2>${esc(s.title)}</h2><p class="st-body">${esc(s.body)}</p>
        ${s.action ? `<button class="st-go" data-act="${esc(s.action.act)}">${esc(s.action.label)}</button>` : ''}</section>`).join('')}</div>
      <button class="st-prev" aria-label="Previous"></button><button class="st-next" aria-label="Next"></button>`;
    document.body.appendChild(el);
    this.el = el;
    const track = el.querySelector<HTMLElement>('.st-track')!;
    el.querySelector('.st-x')!.addEventListener('click', () => this.close());
    el.querySelector('.st-prev')!.addEventListener('click', () => this.go(this.i - 1));
    el.querySelector('.st-next')!.addEventListener('click', () => this.go(this.i + 1));
    el.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest<HTMLElement>('[data-act]'); if (a) { this.close(); this.act(a.dataset.act!); } });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); else if (e.key === 'ArrowRight') this.go(this.i + 1); else if (e.key === 'ArrowLeft') this.go(this.i - 1); });
    // holding pauses, as on any story
    el.addEventListener('pointerdown', () => { this.paused = true; this.held = performance.now(); });
    const release = () => { if (this.paused) { this.started += performance.now() - this.held; this.paused = false; } };
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
    // a swipe scrolls the track; the slide it settles on becomes the current one
    let t = 0;
    track.addEventListener('scroll', () => { window.clearTimeout(t); t = window.setTimeout(() => { const k = Math.round(track.scrollLeft / track.clientWidth); if (k !== this.i) this.show(k, false); }, 90); }, { passive: true });
    requestAnimationFrame(() => el.classList.add('in'));
    this.show(Math.min(at, slides.length - 1), false);
    if (at) requestAnimationFrame(() => { track.scrollLeft = this.i * track.clientWidth; });
    el.querySelector<HTMLElement>('.st-x')!.focus();
    this.raf = requestAnimationFrame((n) => this.tick(n));
  }

  private go(k: number) {
    const n = this.el?.querySelectorAll('.st-slide').length ?? 0;
    if (k >= n) { this.close(); return; }
    this.show(Math.max(0, k), true);
  }

  private show(k: number, scroll: boolean) {
    const el = this.el; if (!el) return;
    this.i = k; this.started = performance.now();
    const track = el.querySelector<HTMLElement>('.st-track')!;
    if (scroll) track.scrollTo({ left: k * track.clientWidth, behavior: this.still ? 'auto' : 'smooth' });
    el.querySelectorAll<HTMLElement>('.st-slide').forEach((s, j) => s.classList.toggle('on', j === k));
    el.querySelectorAll<HTMLElement>('.st-bars b').forEach((b, j) => { b.style.transform = `scaleX(${j < k ? 1 : 0})`; });
  }

  private tick(now: number) {
    const el = this.el; if (!el) return;
    this.raf = requestAnimationFrame((n) => this.tick(n));
    if (this.paused) return;
    const f = Math.min(1, (now - this.started) / DWELL);
    const bar = el.querySelectorAll<HTMLElement>('.st-bars b')[this.i];
    if (bar) bar.style.transform = `scaleX(${f})`;
    if (f >= 1) this.go(this.i + 1);
  }

  close() {
    cancelAnimationFrame(this.raf);
    const el = this.el; if (!el) return;
    this.el = null;
    el.classList.remove('in');
    window.setTimeout(() => el.remove(), this.still ? 0 : 260);
    this.back?.focus?.();
  }
}
