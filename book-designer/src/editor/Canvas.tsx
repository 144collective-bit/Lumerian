import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { coverGeometry } from '../geometry';
import { isBackdrop, picked, withGroups } from '../model/arrange';
import type { Element, ImageElement, Pin } from '../model/types';
import { assetUrl } from '../render/assets';
import { spreads } from '../render/layout';
import { imagePlacement, CoverView, PageView } from '../render/views';
import {
  book,
  checkpoint,
  cropping,
  draftElements,
  editingText,
  elementsOf,
  layout,
  previewMode,
  profile,
  select,
  selection,
  showGuides,
  update,
  view,
  zoom,
  activeEntry,
} from '../store/state';
import { pasteLook, pinPage, placeImage, setFrameImage, setPin, updateElement, uploadImages } from './actions';
import { markHits } from './finding';
import { pinsOn } from './panels/NotesPanel';
import { hasLines, keptAt, linesOn, RULER, Rulers, setLine } from './Rulers';
import { StageBar } from './StageBar';
import { activePin, fitZoom, flowEditor, oversetIds, painting, panel, rulers } from './ui';

const PX_PER_MM = 96 / 25.4;
const mm = (v: number) => `${+v.toFixed(3)}mm`;

type Drag =
  | { kind: 'move'; sx: number; sy: number; orig: Map<string, Element>; moved: boolean; scope: string }
  | { kind: 'resize'; sx: number; sy: number; orig: Element; handle: [number, number]; moved: boolean; scope: string; keep: boolean }
  | { kind: 'rotate'; orig: Element; cx: number; cy: number; moved: boolean; scope: string }
  /** A box drawn over the page. Until it moves it is a click on `tap`, the backdrop under it, or on the page itself. */
  | { kind: 'box'; sx: number; sy: number; tap: string | null; page: string; moved: boolean; scope: string; held: string[] }
  | { kind: 'pin'; sx: number; sy: number; pin: Pin; moved: boolean; scope: string }
  /** One of your lines, pulled from a ruler (`n` -1) or moved. */
  | { kind: 'line'; sx: number; sy: number; axis: 'x' | 'y'; n: number; moved: boolean; scope: string }
  | { kind: 'pan'; sx: number; sy: number; orig: ImageElement; moved: boolean; scope: string };

const HANDLES: [number, number][] = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];

function rot(x: number, y: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
}

export function Canvas() {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const stageRef = useRef<HTMLDivElement>(null);
  const spreadRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [snapLines, setSnapLines] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  /** The box being drawn, in spread millimetres. */
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  /** The line being pulled: null off the pages, where letting go drops it. */
  const [pulled, setPulled] = useState<{ axis: 'x' | 'y'; n: number; at: number; on: boolean } | null>(null);
  const [stageSize, setStageSize] = useState({ w: 1000, h: 700 });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setStageSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
    // The stage only exists once the book has laid out, so attach when it appears.
  }, [Boolean(b && p && l)]);

  // Flag text boxes whose text overflows.
  useEffect(() => {
    const root = spreadRef.current;
    if (!root) return;
    const t = setTimeout(() => {
      const over = new Set<string>();
      root.querySelectorAll<HTMLElement>('[data-text]').forEach((n) => {
        const tx = n.querySelector<HTMLElement>('.tx');
        if (tx && n.dataset.el && tx.scrollHeight > n.clientHeight + 2 && !n.style.writingMode) over.add(n.dataset.el);
      });
      const prev = oversetIds.value;
      if (over.size !== prev.size || [...over].some((id) => !prev.has(id))) oversetIds.value = over;
    }, 150);
    return () => clearTimeout(t);
  });

  // Mark what the Find panel is looking for, once the page has drawn.
  useEffect(() => {
    const t = setTimeout(() => markHits(spreadRef.current), 60);
    return () => clearTimeout(t);
  });

  if (!b || !p || !l) return <div class="stage loading-stage">Laying out pages…</div>;

  const v = view.value;
  const isCover = v.kind === 'cover';
  const bl = p.bleed;
  const W = p.trim.w;
  const H = p.trim.h;
  const g = isCover ? coverGeometry(p, b.cover.spine) : null;
  const SW = g ? g.width : 2 * W + 2 * bl;
  const SH = g ? g.height : H + 2 * bl;
  const all = spreads(l);
  const si = v.kind === 'spread' ? Math.min(v.index, all.length - 1) : 0;
  const spread = all[si] ?? {};
  // Stage padding is 48 px each side and 48 px top, 72 px bottom (room for the spread nav).
  // on a narrow stage the page gets more of the width (.stage.tight has the smaller margins to match)
  const tight = stageSize.w < 560;
  const fit = Math.min((stageSize.w - (tight ? 28 : 112)) / (SW * PX_PER_MM), (stageSize.h - 128) / (SH * PX_PER_MM));
  const z = zoom.value || Math.max(0.15, fit);
  useEffect(() => {
    if (Number.isFinite(fit) && fit > 0) fitZoom.value = Math.max(0.15, fit);
  }, [fit]);
  const guides = showGuides.value && !previewMode.value;
  const edit = previewMode.value ? 'thumb' : 'edit';
  const ruled = rulers.value && !previewMode.value, lines = ruled ? linesOn(b.guides?.[isCover ? 'cover' : 'pages'], isCover, bl, W) : { x: [], y: [] };

  /** Trim origin of a scope in spread millimetres. */
  const origin = (scope: string): [number, number] => {
    if (scope === 'cover') return [bl, bl];
    const first = l.firstPage[scope];
    return [first !== undefined && first % 2 === 1 ? bl : bl + W, bl];
  };
  const toMm = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = spreadRef.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * SW, ((e.clientY - r.top) / r.height) * SH];
  };
  /** The design page (or the cover) under a point. */
  const scopeAt = (x: number): string | null => {
    if (isCover) return 'cover';
    const inst = x < bl + W ? spread.left : spread.right;
    if (!inst || inst.blank) return null;
    const entry = b.pages[inst.entryIndex];
    return entry?.type === 'design' ? entry.id : null;
  };

  /** The size a page's items are measured against: the page, or the front board of the cover. */
  const pageSize = (scope: string) => (scope === 'cover' ? p.cover.board : p.trim);
  const scopesShown = () => (isCover ? ['cover'] : ([spread.left, spread.right].map((i) => (i && !i.blank ? b.pages[i.entryIndex]?.id : null)).filter(Boolean) as string[]));

  const snapTargets = (scope: string, skip: Set<string>) => {
    const xs: number[] = [];
    const ys: number[] = [bl, bl + H / 2, bl + H, 0, SH];
    const m = l.margins;
    if (isCover && g) {
      xs.push(0, SW, g.trim.x, g.trim.x + g.trim.w, g.back.x, g.back.x + g.back.w, g.front.x, g.front.x + g.front.w, g.spineRect.x, g.spineRect.x + g.spineRect.w, g.spineRect.x + g.spineRect.w / 2);
      xs.push(g.backSafe.x, g.backSafe.x + g.backSafe.w, g.frontSafe.x, g.frontSafe.x + g.frontSafe.w, g.back.x + g.back.w / 2, g.front.x + g.front.w / 2);
      ys.length = 0;
      ys.push(0, SH, g.trim.y, g.trim.y + g.trim.h, g.back.y, g.back.y + g.back.h, g.frontSafe.y, g.frontSafe.y + g.frontSafe.h, SH / 2);
    } else {
      xs.push(0, bl, bl + W / 2, bl + W, bl + W + W / 2, bl + 2 * W, SW);
      xs.push(bl + m.outside, bl + W - m.inside, bl + W + m.inside, bl + 2 * W - m.outside);
      ys.push(bl + m.top, bl + H - m.bottom);
    }
    const scopes = isCover ? ['cover'] : [spread.left, spread.right].map((i) => (i && !i.blank ? b.pages[i.entryIndex]?.id : null)).filter(Boolean) as string[];
    for (const sc of scopes) {
      const [ox, oy] = origin(sc);
      for (const e of elementsOf(sc) ?? []) {
        if (skip.has(e.id) || e.rotation) continue;
        xs.push(ox + e.x, ox + e.x + e.w / 2, ox + e.x + e.w);
        ys.push(oy + e.y, oy + e.y + e.h / 2, oy + e.y + e.h);
      }
    }
    void scope;
    xs.push(...lines.x.map((q) => q.at));
    ys.push(...lines.y.map((q) => q.at));
    return { xs, ys };
  };
  const snap = (vals: number[], targets: number[], tol: number): { d: number; line: number | null } => {
    let best = { d: 0, line: null as number | null, dist: tol };
    for (const v0 of vals) for (const t of targets) {
      const dist = Math.abs(t - v0);
      if (dist < best.dist) best = { d: t - v0, line: t, dist };
    }
    return { d: best.d, line: best.line };
  };

  // ---------- pointer handling ----------

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || previewMode.value) return;
    const t = e.target as HTMLElement;
    if (t.closest('[contenteditable]') || t.closest('.text-tools') || t.closest('.spread-nav') || t.closest('.mode-hint')) return;
    const [x, y] = toMm(e);
    const hold = () => (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const ruler = t.closest<HTMLElement>('[data-ruler]')?.dataset.ruler, line = t.closest<HTMLElement>('[data-line]')?.dataset.line?.split(',');
    if (ruler || line) {
      // the ruler along the top gives lines that run across
      const axis = line ? (line[0] as 'x' | 'y') : ruler === 'x' ? 'y' : 'x';
      drag.current = { kind: 'line', sx: x, sy: y, axis, n: line ? +line[1] : -1, moved: false, scope: '' };
      hold();
      e.preventDefault();
      return;
    }
    const pinned = t.closest<HTMLElement>('[data-pin]');
    if (pinned) {
      const pin = b.pins?.find((n) => n.id === pinned.dataset.pin);
      if (!pin) return;
      activePin.value = pin.id;
      panel.value = 'notes';
      drag.current = { kind: 'pin', sx: x, sy: y, pin, moved: false, scope: pin.on };
      hold();
      return;
    }
    const handle = t.closest<HTMLElement>('[data-handle]');
    const sel = selection.value;
    const els = elementsOf(sel.scope) ?? [];
    if (handle && sel.ids.length === 1) {
      const el = els.find((x0) => x0.id === sel.ids[0])!;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      if (handle.dataset.handle === 'rot') {
        const [ox, oy] = origin(sel.scope);
        drag.current = { kind: 'rotate', orig: el, cx: ox + el.x + el.w / 2, cy: oy + el.y + el.h / 2, moved: false, scope: sel.scope };
      } else {
        const [hx, hy] = handle.dataset.handle!.split(',').map(Number) as [number, number];
        drag.current = { kind: 'resize', sx: x, sy: y, orig: el, handle: [hx, hy], moved: false, scope: sel.scope, keep: el.type === 'image' && el.fit === 'contain' };
      }
      e.preventDefault();
      return;
    }
    const hit = t.closest<HTMLElement>('[data-el]');
    if (hit) {
      const scope = hit.dataset.page!;
      const id = hit.dataset.el!;
      if (cropping.value === id) {
        const el = (elementsOf(scope) ?? []).find((x0) => x0.id === id) as ImageElement;
        drag.current = { kind: 'pan', sx: x, sy: y, orig: el, moved: false, scope };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        return;
      }
      const current = elementsOf(scope) ?? [];
      const el0 = current.find((x0) => x0.id === id);
      // From a locked item, or a scene that fills the page, a drag draws a box; a click still chooses it.
      if (el0 && e.pointerType !== 'touch' && !painting.value && isBackdrop(el0, pageSize(scope)) && (el0.locked || !(sel.scope === scope && sel.ids.includes(id)))) {
        drag.current = { kind: 'box', sx: x, sy: y, tap: id, page: scope, moved: false, scope, held: e.shiftKey && sel.scope === scope ? sel.ids : [] };
        hold();
        return;
      }
      const mine = e.ctrlKey || e.metaKey ? [id] : withGroups(current, [id]);
      if (painting.value) {
        select(scope, mine);
        pasteLook(scope, mine);
        return;
      }
      let ids = mine;
      if (e.shiftKey && sel.scope === scope) ids = sel.ids.includes(id) ? sel.ids.filter((i) => !mine.includes(i)) : [...new Set([...sel.ids, ...mine])];
      else if (sel.scope === scope && sel.ids.includes(id) && !(e.ctrlKey || e.metaKey)) ids = sel.ids;
      select(scope, ids);
      const orig = new Map(current.filter((x0) => ids.includes(x0.id) && !x0.locked).map((x0) => [x0.id, x0]));
      if (orig.size) {
        drag.current = { kind: 'move', sx: x, sy: y, orig, moved: false, scope };
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
      return;
    }
    const sheet = t.closest<HTMLElement>('[data-page-index]');
    if (e.pointerType !== 'touch') {
      const inst = sheet ? l.pages[Number(sheet.dataset.pageIndex)] : null;
      const page = isCover ? 'cover' : inst && !inst.blank ? (b.pages[inst.entryIndex]?.id ?? '') : '';
      drag.current = { kind: 'box', sx: x, sy: y, tap: null, page, moved: false, scope: page, held: e.shiftKey && sel.scope === page ? sel.ids : [] };
      hold();
      return;
    }
    if (sheet) {
      const inst = l.pages[Number(sheet.dataset.pageIndex)];
      const entry = inst && !inst.blank ? b.pages[inst.entryIndex] : null;
      select(entry?.id ?? '', []);
      if (entry) activeEntry.value = entry.id;
      return;
    }
    select(isCover ? 'cover' : '', []);
  };

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const [x, y] = toMm(e);
    const tol = 7 / (PX_PER_MM * z);
    if (!d.moved) {
      if (d.kind !== 'rotate' && Math.hypot(x - (d as any).sx, y - (d as any).sy) < 2 / (PX_PER_MM * z) * 1.5) return;
      if (d.kind !== 'box' && d.kind !== 'line') checkpoint();
      d.moved = true;
    }
    if (d.kind === 'line') {
      const s = stageRef.current!.getBoundingClientRect(), v = d.axis === 'x' ? x : y, size = d.axis === 'x' ? SW : SH;
      const { xs, ys } = snapTargets('', new Set()), own = new Set((d.axis === 'x' ? lines.x : lines.y).map((q) => q.at));
      const to = e.altKey ? null : snap([v], (d.axis === 'x' ? xs : ys).filter((q) => !own.has(q)), tol).line;
      // half a millimetre at a time, counted from the edge of the page
      const at = to ?? (e.altKey ? v : bl + Math.round((v - bl) * 2) / 2);
      setPulled({ axis: d.axis, n: d.n, at, on: v >= 0 && v <= size && (d.axis === 'x' ? e.clientX - s.left : e.clientY - s.top) > RULER });
      return;
    }
    if (d.kind === 'box') {
      const r = { x: Math.min(x, d.sx), y: Math.min(y, d.sy), w: Math.abs(x - d.sx), h: Math.abs(y - d.sy) };
      setBox(r);
      // The page the box began on; from outside the pages, the one with most in it.
      const inside = (sc: string) => {
        const [bx, by] = origin(sc);
        return picked(elementsOf(sc) ?? [], { ...r, x: r.x - bx, y: r.y - by }, pageSize(sc));
      };
      const [scope, ids] = d.page ? [d.page, inside(d.page)] as const : scopesShown().map((sc) => [sc, inside(sc)] as const).sort((q, w) => w[1].length - q[1].length)[0] ?? ['', []];
      const next = [...new Set([...d.held, ...ids])], was = selection.value;
      if (was.scope !== scope || was.ids.length !== next.length || next.some((i) => !was.ids.includes(i))) select(scope, next);
      return;
    }
    if (d.kind === 'pin') {
      const clamp = (v0: number, max: number) => Math.round(Math.min(max, Math.max(0, v0)) * 10) / 10;
      const size = d.scope === 'cover' ? { w: SW - 2 * bl, h: SH - 2 * bl } : p.trim;
      update((dr) => {
        const n = dr.pins?.find((q) => q.id === d.pin.id);
        if (n) (n.x = clamp(d.pin.x + x - d.sx, size.w)), (n.y = clamp(d.pin.y + y - d.sy, size.h));
      }, { history: false });
      return;
    }
    const [ox, oy] = origin(d.scope);
    if (d.kind === 'move') {
      let dx = x - d.sx;
      let dy = y - d.sy;
      const lines = { x: [] as number[], y: [] as number[] };
      if (!e.altKey) {
        const boxes = [...d.orig.values()];
        const minX = Math.min(...boxes.map((o) => o.x)) + ox + dx;
        const maxX = Math.max(...boxes.map((o) => o.x + o.w)) + ox + dx;
        const minY = Math.min(...boxes.map((o) => o.y)) + oy + dy;
        const maxY = Math.max(...boxes.map((o) => o.y + o.h)) + oy + dy;
        const { xs, ys } = snapTargets(d.scope, new Set(d.orig.keys()));
        const sx = snap([minX, (minX + maxX) / 2, maxX], xs, tol);
        const sy = snap([minY, (minY + maxY) / 2, maxY], ys, tol);
        dx += sx.d;
        dy += sy.d;
        if (sx.line !== null) lines.x.push(sx.line);
        if (sy.line !== null) lines.y.push(sy.line);
      }
      setSnapLines(lines);
      update(
        (dr) => {
          for (const el of draftElements(dr, d.scope) ?? []) {
            const o = d.orig.get(el.id);
            if (o) {
              el.x = o.x + dx;
              el.y = o.y + dy;
            }
          }
        },
        { history: false },
      );
    } else if (d.kind === 'resize') {
      const o = d.orig;
      const [ldx, ldy] = rot(x - d.sx, y - d.sy, -o.rotation);
      const [hx, hy] = d.handle;
      let w = Math.max(2, o.w + hx * ldx);
      let h = Math.max(2, o.h + hy * ldy);
      const lines = { x: [] as number[], y: [] as number[] };
      if (!o.rotation && !e.altKey) {
        const { xs, ys } = snapTargets(d.scope, new Set([o.id]));
        if (hx) {
          const edge = hx > 0 ? ox + o.x + w : ox + o.x + o.w - w;
          const s = snap([edge], xs, tol);
          if (s.line !== null) {
            w += hx * s.d;
            lines.x.push(s.line);
          }
        }
        if (hy) {
          const edge = hy > 0 ? oy + o.y + h : oy + o.y + o.h - h;
          const s = snap([edge], ys, tol);
          if (s.line !== null) {
            h += hy * s.d;
            lines.y.push(s.line);
          }
        }
      }
      if ((e.shiftKey || d.keep) && hx && hy) {
        const k = Math.max(w / o.w, h / o.h);
        w = o.w * k;
        h = o.h * k;
      }
      if (!hx) w = o.w;
      if (!hy) h = o.h;
      // Keep the opposite edge fixed, in the element's rotated frame.
      const [cdx, cdy] = rot((hx * (w - o.w)) / 2, (hy * (h - o.h)) / 2, o.rotation);
      const cx = o.x + o.w / 2 + cdx;
      const cy = o.y + o.h / 2 + cdy;
      setSnapLines(lines);
      updateElement(d.scope, o.id, (el) => {
        el.w = w;
        el.h = h;
        el.x = cx - w / 2;
        el.y = cy - h / 2;
      });
    } else if (d.kind === 'rotate') {
      let a = (Math.atan2(y - d.cy, x - d.cx) * 180) / Math.PI + 90;
      a = ((a % 360) + 360) % 360;
      const step = e.shiftKey ? 15 : 45;
      const near = Math.round(a / step) * step;
      if (e.shiftKey || Math.abs(near - a) < 3) a = near % 360;
      updateElement(d.scope, d.orig.id, (el) => {
        el.rotation = Math.round(a * 10) / 10;
      });
    } else if (d.kind === 'pan') {
      const o = d.orig;
      const a = o.assetId ? b.assets[o.assetId] : null;
      if (!a) return;
      const pl = imagePlacement(o, a.w, a.h);
      const ovx = (pl.dw - o.w) / 2;
      const ovy = (pl.dh - o.h) / 2;
      const clamp = (v0: number) => Math.max(-1, Math.min(1, v0));
      updateElement(d.scope, o.id, (el) => {
        if (el.type !== 'image') return;
        if (Math.abs(ovx) > 0.01) el.panX = clamp(o.panX - (x - d.sx) / ovx);
        if (Math.abs(ovy) > 0.01) el.panY = clamp(o.panY - (y - d.sy) / ovy);
      });
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    setBox(null);
    if (d?.kind === 'line') {
      setPulled(null);
      if (d.moved && pulled && e.type !== 'pointercancel') setLine(isCover, d.axis, d.n, pulled.on ? keptAt(d.axis, pulled.at, isCover, bl, W) : null);
      return;
    }
    if (d?.kind === 'box') {
      if (d.moved || e.type === 'pointercancel') return;
      const sel = selection.value;
      if (d.tap) {
        const mine = e.ctrlKey || e.metaKey ? [d.tap] : withGroups(elementsOf(d.scope) ?? [], [d.tap]);
        select(d.scope, d.held.includes(d.tap) ? d.held.filter((i) => !mine.includes(i)) : [...new Set([...d.held, ...mine])]);
      } else if (!d.held.length || sel.scope !== d.scope) {
        select(d.page, []);
        if (d.page && d.page !== 'cover') activeEntry.value = d.page;
      }
      return;
    }
    setSnapLines({ x: [], y: [] });
    if (!d?.moved || d.kind !== 'move' || isCover) return;
    // An item dragged onto the facing page moves to that page.
    const leftId = spread.left && !spread.left.blank ? b.pages[spread.left.entryIndex] : null;
    const rightId = spread.right && !spread.right.blank ? b.pages[spread.right.entryIndex] : null;
    if (leftId?.type !== 'design' || rightId?.type !== 'design') return;
    const fromLeft = d.scope === leftId.id;
    // one repeated on many pages stays on its own: the facing page may have a copy already
    const els = (elementsOf(d.scope) ?? []).filter((e) => d.orig.has(e.id) && !e.repeat);
    const moving = els.filter((e) => (fromLeft ? e.x + e.w / 2 > W : e.x + e.w / 2 < 0) && e.w < W * 1.5);
    if (!moving.length) return;
    const target = fromLeft ? rightId.id : leftId.id;
    update(
      (dr) => {
        const src = draftElements(dr, d.scope)!;
        const dst = draftElements(dr, target)!;
        for (const m0 of moving) {
          const i = src.findIndex((e) => e.id === m0.id);
          const [el] = src.splice(i, 1);
          el.x += fromLeft ? -W : W;
          dst.push(el);
        }
      },
      { history: false },
    );
    select(target, moving.map((m0) => m0.id));
  };

  const onDblClick = (e: MouseEvent) => {
    if (previewMode.value) return;
    const t = e.target as HTMLElement;
    // The press before this captured the pointer, so the event can arrive on the canvas itself, and a small box
    // lies under its own handles once it is selected: look through everything under the pointer for the box.
    const under = [t, ...(document.elementsFromPoint(e.clientX, e.clientY) as HTMLElement[])];
    const hit = under.map((q) => q.closest<HTMLElement>('[data-el]')).find(Boolean);
    if (hit) {
      const el = (elementsOf(hit.dataset.page!) ?? []).find((x0) => x0.id === hit.dataset.el);
      if (el?.type === 'text' && !el.locked) {
        select(hit.dataset.page!, [el.id]);
        editingText.value = el.id;
      } else if (el?.type === 'image' && el.assetId) {
        select(hit.dataset.page!, [el.id]);
        cropping.value = cropping.value === el.id ? null : el.id;
      }
      return;
    }
    const flow = t.closest<HTMLElement>('[data-flow]');
    if (flow) flowEditor.value = flow.dataset.flow!;
  };

  const onDrop = async (e: DragEvent) => {
    e.preventDefault();
    const [x, y] = toMm(e);
    const scope = scopeAt(x);
    const hit = (e.target as HTMLElement).closest<HTMLElement>('[data-el]');
    const frame = hit ? (elementsOf(hit.dataset.page!) ?? []).find((x0) => x0.id === hit.dataset.el) : null;
    let assetIds: string[] = [];
    const assetId = e.dataTransfer?.getData('application/x-asset');
    if (assetId) assetIds = [assetId];
    else if (e.dataTransfer?.files.length) assetIds = await uploadImages(e.dataTransfer.files);
    if (!assetIds.length) return;
    if (frame?.type === 'image') {
      setFrameImage(hit!.dataset.page!, frame.id, assetIds[0]);
      assetIds = assetIds.slice(1);
    }
    if (!scope) return;
    const [ox, oy] = origin(scope);
    assetIds.forEach((id, i) => placeImage(id, { scope, x: x - ox + i * 8, y: y - oy + i * 8 }));
  };

  const onWheel = (e: WheelEvent) => {
    if (cropping.value && !e.ctrlKey) {
      const id = cropping.value;
      const scope = selection.value.scope;
      e.preventDefault();
      updateElement(scope, id, (el) => {
        if (el.type === 'image') el.zoom = Math.max(1, Math.min(6, el.zoom * (e.deltaY < 0 ? 1.06 : 1 / 1.06)));
      }, 'crop-zoom');
      return;
    }
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      zoom.value = Math.max(0.1, Math.min(4, z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    }
  };

  const commitText = (id: string, html: string) => {
    const scope = selection.value.scope;
    updateElement(scope, id, (el) => {
      if (el.type === 'text') el.html = html;
    });
    if (editingText.value === id) editingText.value = null;
  };

  // ---------- render ----------

  const sel = selection.value;
  const selEls = (elementsOf(sel.scope) ?? []).filter((e0) => sel.ids.includes(e0.id));
  const [sox, soy] = sel.scope ? origin(sel.scope) : [0, 0];
  const hs = 9 / (PX_PER_MM * z);
  const over = oversetIds.value;
  const editingEl = selEls.find((e0) => e0.id === editingText.value);

  const overlay = (
    <div class="overlay" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 60 }}>
      {[...over]
        .map((id) => {
          for (const scope of isCover ? ['cover'] : ([spread.left, spread.right].map((i) => (i && !i.blank ? b.pages[i.entryIndex]?.id : null)).filter(Boolean) as string[])) {
            const el = (elementsOf(scope) ?? []).find((x0) => x0.id === id);
            if (el) return { el, o: origin(scope) };
          }
          return null;
        })
        .filter(Boolean)
        .map((r) => (
          <div class="overset" title="Text does not fit" style={{ left: mm(r!.o[0] + r!.el.x), top: mm(r!.o[1] + r!.el.y), width: mm(r!.el.w), height: mm(r!.el.h), transform: r!.el.rotation ? `rotate(${r!.el.rotation}deg)` : undefined }}>
            <span style={{ fontSize: mm(hs * 1.2) }}>+</span>
          </div>
        ))}
      {scopesShown().flatMap((scope) => {
        const [ox, oy] = origin(scope), shown = pinsOn(b.pins, scope);
        return shown.map((n, k) => {
          // a chapter runs over many pages: only the notes on the ones in view
          const page = pinPage(n), at = page === null ? ox : page === spread.left?.index ? bl : page === spread.right?.index ? bl + W : null;
          return at === null ? null : (
            <button
              type="button"
              key={n.id}
              data-pin={n.id}
              class={`pin${n.done ? ' done' : ''}${activePin.value === n.id ? ' on' : ''}`}
              title={n.text || 'Empty note'}
              style={{ left: mm(at + n.x), top: mm(oy + n.y), transform: `translate(-50%, -50%) scale(${1 / z})` }}
            >
              {n.done ? '✓' : k + 1}
            </button>
          );
        });
      })}
      {box && <div class="pick" style={{ left: mm(box.x), top: mm(box.y), width: mm(box.w), height: mm(box.h), borderWidth: mm(1 / (PX_PER_MM * z)) }} />}
      {selEls.map((el) => (
        <div
          class={`sel${el.locked ? ' locked' : ''}${cropping.value === el.id ? ' cropping' : ''}`}
          style={{ left: mm(sox + el.x), top: mm(soy + el.y), width: mm(el.w), height: mm(el.h), transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined, borderWidth: mm(1.5 / (PX_PER_MM * z)) }}
        >
          {cropping.value === el.id && el.type === 'image' && el.assetId && <CropGhost el={el} />}
          {selEls.length === 1 && !el.locked && editingText.value !== el.id && cropping.value !== el.id && (
            <>
              {HANDLES.map(([hx, hy]) => (
                <div class="handle" data-handle={`${hx},${hy}`} style={{ width: mm(hs), height: mm(hs), left: `calc(${50 + hx * 50}% - ${mm(hs / 2)})`, top: `calc(${50 + hy * 50}% - ${mm(hs / 2)})`, cursor: cursorFor(hx, hy, el.rotation) }} />
              ))}
              <div class="handle rot" data-handle="rot" style={{ width: mm(hs * 1.2), height: mm(hs * 1.2), left: `calc(50% - ${mm(hs * 0.6)})`, top: mm(-hs * 3.2) }} />
            </>
          )}
        </div>
      ))}
      {(['x', 'y'] as const).flatMap((axis) =>
        lines[axis].filter((q) => !(pulled?.axis === axis && pulled.n === q.n)).map((q) => {
          const wide = mm(7 / (PX_PER_MM * z)), half = mm(3.5 / (PX_PER_MM * z));
          return <div key={`${axis}${q.at}`} class={`own-line ${axis}`} data-line={`${axis},${q.n}`} style={axis === 'x' ? { left: `calc(${mm(q.at)} - ${half})`, width: wide, top: 0, bottom: 0 } : { top: `calc(${mm(q.at)} - ${half})`, height: wide, left: 0, right: 0 }}><i style={{ [axis === 'x' ? 'width' : 'height']: mm(1 / (PX_PER_MM * z)) }} /></div>;
        }),
      )}
      {pulled && (
        <div class={`own-line pulling ${pulled.axis}${pulled.on ? '' : ' off'}`} style={pulled.axis === 'x' ? { left: mm(pulled.at), top: 0, bottom: 0 } : { top: mm(pulled.at), left: 0, right: 0 }}>
          <i style={{ [pulled.axis === 'x' ? 'width' : 'height']: mm(1.5 / (PX_PER_MM * z)) }} />
          <b style={{ zoom: 1 / z }}>{pulled.on ? `${keptAt(pulled.axis, pulled.at, isCover, bl, W)} mm` : pulled.n < 0 ? 'Let go to cancel' : 'Let go to remove'}</b>
        </div>
      )}
      {snapLines.x.map((x) => (
        <div class="snap" style={{ left: mm(x), top: 0, width: mm(0.6 / (PX_PER_MM * z)), height: '100%' }} />
      ))}
      {snapLines.y.map((y) => (
        <div class="snap" style={{ top: mm(y), left: 0, height: mm(0.6 / (PX_PER_MM * z)), width: '100%' }} />
      ))}
      {editingEl && (
        <div class="text-tools" style={{ left: mm(sox + editingEl.x), top: mm(soy + editingEl.y - 11 / (PX_PER_MM * z) * 3.2), zoom: 1 / z, pointerEvents: 'auto' }}>
          {[
            ['bold', 'B'],
            ['italic', 'I'],
            ['underline', 'U'],
          ].map(([cmd, label]) => (
            <button
              type="button"
              class={`tt-${cmd}`}
              onMouseDown={(e) => {
                e.preventDefault();
                document.execCommand(cmd);
              }}
            >
              {label}
            </button>
          ))}
          <span>Esc to finish</span>
        </div>
      )}
    </div>
  );

  const pageLabel = (inst?: { index: number; blank: boolean }) => (inst ? `Page ${inst.index + 1}${inst.blank ? ', blank' : l.labels[inst.index] && l.labels[inst.index] !== String(inst.index + 1) ? `, numbered ${l.labels[inst.index]}` : ''}` : '');

  return (
    <div
      class={`stage${previewMode.value ? ' preview' : ''}${tight ? ' tight' : ''}${painting.value ? ' painting' : ''}`}
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDblClick={onDblClick}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      onWheel={onWheel}
    >
      <div class="stage-scroll">
        <div class="spread-wrap" style={{ width: `${SW * PX_PER_MM * z}px`, height: `${SH * PX_PER_MM * z}px` }}>
          <div class="spread" ref={spreadRef} style={{ width: mm(SW), height: mm(SH), zoom: z }}>
            {isCover ? (
              <CoverView book={b} profile={p} mode={edit} guides={guides} editingId={editingText.value} onTextCommit={commitText} />
            ) : (
              <>
                {spread.left ? (
                  <div style={{ position: 'absolute', left: 0, top: 0 }}>
                    <PageView book={b} profile={p} layout={l} page={spread.left} mode={edit} guides={guides} clipSpine editingId={editingText.value} onTextCommit={commitText} />
                  </div>
                ) : (
                  <div class="no-page" style={{ left: mm(bl), top: mm(bl), width: mm(W), height: mm(H) }}>
                    <span>Inside front cover</span>
                  </div>
                )}
                {spread.right ? (
                  <div style={{ position: 'absolute', left: mm(W), top: 0 }}>
                    <PageView book={b} profile={p} layout={l} page={spread.right} mode={edit} guides={guides} clipSpine editingId={editingText.value} onTextCommit={commitText} />
                  </div>
                ) : (
                  <div class="no-page" style={{ left: mm(bl + W), top: mm(bl), width: mm(W), height: mm(H) }}>
                    <span>Inside back cover</span>
                  </div>
                )}
                {!previewMode.value && <div class="spine-shadow" style={{ left: mm(bl + W - 6), top: mm(bl), width: mm(12), height: mm(H) }} />}
              </>
            )}
            {!previewMode.value && overlay}
          </div>
          {!isCover && (
            <div class="page-labels">
              <span>{pageLabel(spread.left)}</span>
              <span>{pageLabel(spread.right)}</span>
            </div>
          )}
        </div>
      </div>
      {ruled && <Rulers stage={stageRef} spread={spreadRef} px={PX_PER_MM * z} size={{ w: SW, h: SH }} bl={bl} pages={isCover ? null : { W, H }} />}
      {ruled && !hasLines() && !pulled && <div class="ruler-tip">Pull a line out of either ruler</div>}
      <StageBar index={si} count={all.length} left={spread.left} right={spread.right} />
      {cropping.value && <div class="mode-hint">Crop: drag to move the picture, scroll to zoom. Press Esc when done.</div>}
      {painting.value && !cropping.value && (
        <div class="mode-hint">
          Click items to give them the copied look, on any page.
          <button type="button" onClick={() => (painting.value = false)}>
            Done
          </button>
        </div>
      )}
    </div>
  );
}

function cursorFor(hx: number, hy: number, rotation: number): string {
  const angle = ((Math.atan2(hy, hx) * 180) / Math.PI + rotation + 360) % 180;
  const c = ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize'];
  return c[Math.round(angle / 45) % 4];
}

/** Faint view of the whole image while cropping, so you can see what is cut off. */
function CropGhost({ el }: { el: ImageElement }) {
  const b = book.value!;
  const a = b.assets[el.assetId!];
  if (!a) return null;
  const pl = imagePlacement(el, a.w, a.h);
  return (
    <div class="crop-ghost" style={{ left: mm(pl.left), top: mm(pl.top), width: mm(pl.dw), height: mm(pl.dh) }}>
      <img src={assetUrl(a.id, 'preview')} alt="" style={{ transform: el.flipX ? 'scaleX(-1)' : undefined }} />
    </div>
  );
}
