import { useEffect, useRef, useState } from 'preact/hooks';
import { book, layout, profile, view } from '../store/state';
import { Icon } from './controls';
import { FrontCover, PageThumb } from './Thumb';
import { fullView } from './ui';

/** The sides of the book's leaves in order: cover, inside cover, the pages, inside back cover, back cover. */
type Face = { kind: 'front' | 'inside' | 'back' } | { kind: 'page'; index: number };

const TURN_MS = 640;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The book as its reader will hold it: the whole screen, no tools, pages that turn. */
export function Reading() {
  const b = book.value, p = profile.value, l = layout.value, root = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: innerWidth, h: innerHeight }), [idle, setIdle] = useState(false);
  // An opening is what lies flat: 0 is the closed book, 1 the inside cover and page 1, then a spread each.
  const v0 = view.peek(), [at, setAt] = useState(v0.kind === 'cover' ? 0 : v0.index + 1), [to, setTo] = useState<number | null>(null);
  const [half, setHalf] = useState<'left' | 'right'>('right');
  const timer = useRef(0), down = useRef<{ x: number; y: number } | null>(null), live = useRef({ at, to });
  live.current = { at, to };

  const faces: Face[] = l ? [{ kind: 'front' }, { kind: 'inside' }, ...l.pages.map((q) => ({ kind: 'page' as const, index: q.index })), ...(l.pages.length % 2 ? [{ kind: 'inside' as const }] : []), { kind: 'inside' }, { kind: 'back' }] : [];
  const last = faces.length / 2;

  const land = () => {
    clearTimeout(timer.current);
    if (live.current.to === null) return;
    setAt(live.current.to);
    setTo(null);
    live.current = { at: live.current.to, to: null };
  };
  const go = (target: number) => {
    land();
    const t = Math.max(0, Math.min(last, target));
    if (t === live.current.at) return;
    if (calm() || room.w < room.h) return setAt(t);
    setTo(t);
    live.current.to = t;
    timer.current = window.setTimeout(land, TURN_MS + 30);
  };
  const close = () => {
    const now = live.current.to ?? live.current.at;
    view.value = now === 0 || now === last ? { kind: 'cover' } : { kind: 'spread', index: now - 1 };
    fullView.value = null;
  };

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, size = () => setRoom({ w: innerWidth, h: innerHeight });
    root.current?.focus({ preventScroll: true });
    addEventListener('resize', size);
    return () => {
      removeEventListener('resize', size);
      clearTimeout(timer.current);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  // The controls leave once nothing moves.
  const rest = useRef(0);
  const wake = () => {
    setIdle(false);
    clearTimeout(rest.current);
    rest.current = window.setTimeout(() => setIdle(true), 2600);
  };
  useEffect(() => (wake(), () => clearTimeout(rest.current)), []);
  if (!b || !p || !l) return null;

  // Upright screens show one page at a time.
  const single = room.w < room.h, sides = single ? 1 : 2;
  const pageW = Math.min((room.w - (single ? 24 : 96)) / sides, ((room.h - 112) * p.trim.w) / p.trim.h), pageH = (pageW * p.trim.h) / p.trim.w;
  const onLeft = at > 0, onRight = at < last;
  const shown = half === 'left' ? (onLeft ? 'left' : 'right') : onRight ? 'right' : 'left';
  const next = () => (single && shown === 'left' && onRight ? setHalf('right') : (setHalf('left'), go(at + 1)));
  const prev = () => (single && shown === 'right' && onLeft ? setHalf('left') : (setHalf('right'), go(at - 1)));
  const jump = (t: number) => (setHalf(t === 0 ? 'right' : 'left'), go(t));

  const role = (i: number): string | null => {
    if (single) return i === (shown === 'left' ? 2 * at - 1 : 2 * at) ? 'only' : null;
    const L = (o: number) => 2 * o - 1, R = (o: number) => 2 * o;
    if (to === null) return i === L(at) ? 'left' : i === R(at) ? 'right' : null;
    if (to > at) return i === L(at) ? 'left' : i === R(to) ? 'right' : i === R(at) ? 'right leave-right' : i === L(to) ? 'left land-left' : null;
    return i === R(at) ? 'right' : i === L(to) ? 'left' : i === L(at) ? 'left leave-left' : i === R(to) ? 'right land-right' : null;
  };
  // Pages next to the ones in view are drawn already, out of sight, so their pictures are ready when they turn.
  const near = faces.map((f, i) => ({ f, i, r: role(i) })).filter(({ i, r }) => r || Math.abs(i - 2 * at + 0.5) < 4);
  const flat = to ?? at, one = (i: number) => (l.pages[i] ? i + 1 : null);
  const from = one(2 * (flat - 1) - 1), till = one(2 * (flat - 1));
  const label = flat === 0 ? 'Cover' : flat === last ? 'Back cover' : single ? `Page ${(shown === 'left' ? from : till) ?? from ?? till ?? 1} of ${l.pages.length}` : from && till ? `Pages ${from}–${till} of ${l.pages.length}` : `Page ${from ?? till} of ${l.pages.length}`;

  return (
    <div
      class={`full reading${idle ? ' idle' : ''}`}
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-label="Reading view"
      onPointerMove={wake}
      onKeyDown={(e) => {
        wake();
        const slider = (e.target as HTMLElement).tagName === 'INPUT', k = e.key;
        const act = k === 'Escape' ? close : slider ? null : k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey) ? next : k === 'ArrowLeft' || k === 'PageUp' || k === ' ' ? prev : k === 'Home' ? () => jump(0) : k === 'End' ? () => jump(last) : null;
        if (!act || (k === ' ' && (e.target as HTMLElement).tagName === 'BUTTON')) return;
        e.preventDefault();
        e.stopPropagation();
        act();
      }}
    >
      <div
        class="rd-desk"
        onPointerDown={(e) => (down.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const d = down.current;
          down.current = null;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - d.y)) return dx < 0 ? next() : prev();
          if (Math.abs(dx) < 8) (e.clientX > room.w / 2 ? next : prev)();
        }}
      >
        <div class={`rd-book${single ? ' single' : flat === 0 ? ' shut' : flat === last ? ' shut-back' : ''}`} style={{ width: `${pageW * sides}px`, height: `${pageH}px`, '--turn': `${TURN_MS}ms` }}>
          {near.map(({ f, i, r }) => (
            <div key={i} class={`rd-face ${f.kind} ${r ?? 'waiting'}`} style={{ width: `${pageW}px`, height: `${pageH}px` }} aria-hidden={!r}>
              {f.kind === 'page' ? <PageThumb book={b} profile={p} layout={l} page={l.pages[f.index]} width={pageW} /> : f.kind !== 'inside' && <FrontCover book={b} profile={p} width={pageW} back={f.kind === 'back'} />}
              <i class="rd-shade" />
            </div>
          ))}
        </div>
      </div>
      <div class="rd-bar">
        <button type="button" class="ghost" title="Back (←)" disabled={flat === 0} onClick={prev}>
          <Icon name="left" />
        </button>
        <input type="range" min={0} max={last} step={1} value={flat} aria-label="Place in the book" aria-valuetext={label} style={{ '--p': `${(flat / last) * 100}%` }} onInput={(e) => jump(+e.currentTarget.value)} />
        <span class="rd-label">{label}</span>
        <button type="button" class="ghost" title="Next (→)" disabled={flat === last} onClick={next}>
          <Icon name="right" />
        </button>
      </div>
      <div class="rd-top">
        {document.fullscreenEnabled && (
          <button type="button" class="ghost" title="Fill the screen" onClick={() => void (document.fullscreenElement ? document.exitFullscreen() : root.current!.requestFullscreen()).catch(() => {})}>
            <Icon name="expand" />
          </button>
        )}
        <button type="button" class="ghost" title="Close (Esc)" aria-label="Close" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
    </div>
  );
}
