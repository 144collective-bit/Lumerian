// Runs inside the browser for build-bindings.mjs: draws the gold, then works out cloth, leather, wear and relief.
(() => {
  const W = 1000, H = 1640, SW = 400;
  const CLOTH = new Set(['bullinger', 'isis1', 'isis2']);
  const LEATHER = { hall: [96, 30, 24], kjv1: [20, 19, 22], kjv2: [66, 28, 74] };
  const BANDS = [0.135, 0.265, 0.74, 0.86];   // where the raised bands cross a leather spine; books3d.ts has the same
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = step(0, 1, x - i), v = step(0, 1, y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  const fbm = (x, y, n = 4) => { let s = 0, a = 0.5; for (let k = 0; k < n; k++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a /= 2; } return s / (1 - 2 ** -n); };
  /** the pebbles of goatskin: how far a point is inside its cell */
  const grain = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const dx = i + p + hash(i + p, j + q) - x, dy = j + q + hash(j + q + 91, i + p) - y, d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return clamp((b - a) * 1.7); };
  /** plain weave: threads over and under each other */
  const weave = (x, y, p) => { const u = x / p + noise(y / 60, 3) * 0.5, v = y / p + noise(x / 60, 7) * 0.5, over = (Math.floor(u) + Math.floor(v)) & 1; return over ? Math.sin(Math.PI * (v - Math.floor(v))) : 0.8 * Math.sin(Math.PI * (u - Math.floor(u))); };

  const esc = (s) => s.replace(/&/g, '&amp;');
  window.stageGold = async (b, part) => {
    const C = await import('/src/library/covers.ts');
    const el = document.createElement('div'); document.body.replaceChildren(el);
    const w = part === 'cover' ? W : SW; el.style.cssText = `position:relative;width:${w}px;height:${H}px;background:#000;color:#fff;overflow:hidden;--title:Cinzel;--sans:Inter`;
    const vol = b.volume?.match(/Volume ([IVX]+)/)?.[1] ?? '', name = b.volume?.split(' · ')[1] ?? '';
    const line = (y, s, size, gap = 0.05, font = 'Cinzel') => `<div style="position:absolute;left:0;right:0;top:${y * H}px;text-align:center;font:600 ${size}px/1 ${font};letter-spacing:${gap}em;text-indent:${gap}em;white-space:nowrap">${esc(s)}</div>`;
    const rule = (y, x = 0.12, t = 3) => `<div style="position:absolute;left:${x * 100}%;right:${x * 100}%;top:${y * H}px;height:${t}px;background:#fff"></div>`;
    const mark = (y, s) => `<div style="position:absolute;left:${(w - s) / 2}px;top:${y * H}px;width:${s}px">${C.spineMark(b.id).replace('<svg', `<svg width="${s}" height="${s}"`)}</div>`;
    if (part === 'cover') {
      if (b.id.startsWith('isis')) {
        // the winged globe from covers.ts, in the upper field of the cloth, and the title in the lower one
        const svg = C.coverSvg(b, 485), art = new DOMParser().parseFromString(svg, 'image/svg+xml');
        const k = [...art.documentElement.children]; const emblem = k.filter((g) => g.tagName === 'g')[1];
        el.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="position:absolute;inset:0"><g id="em">${emblem ? emblem.outerHTML : ''}</g></svg>` + line(0.618, 'ISIS UNVEILED', 90, 0.05) + rule(0.7, 0.4, 5) + line(0.725, `VOL. ${vol}. ${name.toUpperCase()}`, 48, 0.12) + line(0.793, 'H. P. BLAVATSKY', 44, 0.12);
        el.querySelectorAll('#em [stroke-width]').forEach((e) => e.setAttribute('stroke-width', e.getAttribute('stroke-width') * 1.6));
        const g = el.querySelector('#em'), bb = g.getBBox(), s = Math.min(400 / bb.height, 620 / bb.width);
        g.setAttribute('transform', `translate(${W / 2 - (bb.x + bb.width / 2) * s} ${0.276 * H - (bb.y + bb.height / 2) * s}) scale(${s})`);
      } else if (!CLOTH.has(b.id)) el.innerHTML = C.coverSvg(b, (300 * H) / W).replace('<svg', `<svg width="${W}" height="${H}" style="display:block"`);
    } else if (b.id === 'bullinger') el.innerHTML = rule(0.03, 0, 8) + rule(0.04, 0, 3) + mark(0.42, 190) + line(0.8, 'BULLINGER', 44, 0.06) + rule(0.955, 0, 3) + rule(0.963, 0, 8);
    else if (b.id.startsWith('isis')) el.innerHTML = line(0.16, 'ISIS', 96, 0.05) + line(0.235, 'UNVEILED', 50, 0.02) + rule(0.29, 0.34) + line(0.308, name.toUpperCase(), 42, 0.06) + mark(0.6, 170) + line(0.745, `VOL. ${vol}`, 50, 0.08) + line(0.815, 'BLAVATSKY', 40, 0.05);
    else {
      const foot = C.spineFoot(b), title = b.id.startsWith('kjv') ? b.short : b.title,   // the two Bibles go by their Testaments
        one = title.length < 18, L = 0.425 * 0.92 * H, fs = one ? Math.min(118, L / (title.length * 0.8)) : 62;
      el.innerHTML = BANDS.map((y) => rule(y - 0.017, 0) + rule(y + 0.0155, 0)).join('') + rule(0.016, 0, 7) + rule(0.977, 0, 7) + mark(0.035, 130) + mark(0.151, 156)
        + `<div style="position:absolute;left:62px;right:62px;top:${0.29 * H}px;height:${0.425 * H}px;border:3px solid #fff;outline:2px solid #fff;outline-offset:-12px;display:grid;place-items:center"><span style="writing-mode:vertical-rl;transform:rotate(180deg);font:600 ${fs}px/1.12 Cinzel;letter-spacing:.06em;text-align:center;max-height:92%">${esc(title.toUpperCase())}</span></div>`
        + (vol ? line(0.778, vol, 70, 0.04) : mark(0.76, 120)) + line(0.905, foot.toUpperCase(), foot.length > 9 ? 34 : 42, 0.08, 'Inter');
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [w, H];
  };

  const pixels = async (src, w, h, crop) => {
    const i = new Image(); i.src = src; await i.decode();
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high'; const [x, y, X, Y] = crop ?? [0, 0, 1, 1];
    g.drawImage(i, x * i.naturalWidth, y * i.naturalHeight, (X - x) * i.naturalWidth, (Y - y) * i.naturalHeight, 0, 0, w, h);
    return g.getImageData(0, 0, w, h).data;
  };
  /** the broad tones of a scan, without its gold, marks or grain: block averages, smoothly joined */
  const broad = (px, w, h, skip, n = 25) => {
    const cw = Math.ceil(w / n) + 1, ch = Math.ceil(h / n) + 1, s = new Float64Array(cw * ch * 4), all = [0, 0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (skip(x / w, y / h, px[i], px[i + 1], px[i + 2])) continue; const k = (Math.floor(y / n) * cw + Math.floor(x / n)) * 4; for (let c = 0; c < 3; c++) { s[k + c] += px[i + c]; all[c] += px[i + c]; } s[k + 3]++; all[3]++; }
    const at = (i, j, c) => { const k = (clamp(j, 0, ch - 2) * cw + clamp(i, 0, cw - 2)) * 4; return s[k + 3] > n * n * 0.25 ? s[k + c] / s[k + 3] : all[c] / all[3]; };
    return (x, y, c) => { const u = x / n - 0.5, v = y / n - 0.5, i = Math.floor(u), j = Math.floor(v); return mix(mix(at(i, j, c), at(i + 1, j, c), u - i), mix(at(i, j + 1, c), at(i + 1, j + 1, c), u - i), v - j); };
  };

  window.bake = async ({ b, scan, isPhoto, cover, spine }) => {
    const files = {}, cloth = CLOTH.has(b.id), isis = b.id.startsWith('isis');
    let goldOf = null, tone = null, relief = null, px = null;
    if (scan) {
      px = await pixels(scan, W, H, isPhoto ? null : isis ? [0.012, 0.004, 0.975, 0.994] : [0.012, 0.004, 0.998, 0.996]);
      if (isPhoto) tone = null;
      else if (isis) {
        tone = broad(px, W, H, () => false, 50);
        const fine = broad(px, W, H, () => false, 5);
        relief = (x, y) => clamp(0.5 + (fine(x, y, 0) + fine(x, y, 1) - tone(x, y, 0) - tone(x, y, 1)) / 90);
      } else {
        const sticker = (u, v) => u < 0.19 && v > 0.81;
        const gold = (r, g, bl) => (r + g) / 2 - bl;
        tone = broad(px, W, H, (u, v, r, g, bl) => sticker(u, v) || gold(r, g, bl) > -14, 50);
        goldOf = (x, y) => { const i = (y * W + x) * 4; return sticker(x / W, y / H) ? 0 : step(-12, 58, gold(px[i], px[i + 1], px[i + 2])); };
      }
    }
    // gold is lost on a light cloth: there the lettering is stamped in a dark bronze, which shines only a little
    let lum = 0; if (tone && !isPhoto) for (let k = 1; k < 10; k++) lum += [0.3, 0.59, 0.11].reduce((s, q, c) => s + q * tone(W / 2, (H * k) / 10, c), 0) / 9;
    const dark = lum > 95, FOIL = dark ? [40, 25, 14] : [232, 184, 98], SHINE = dark ? 0.25 : 1;
    for (const part of ['cover', 'spine', 'back']) {
      // the back is the bare cloth or leather, so it needs no picture of its gold
      const w = part === 'spine' ? SW : W, drawn = part === 'back' ? new Uint8ClampedArray(W * H * 4) : await pixels(part === 'cover' ? cover : spine, w, H);
      const col = new ImageData(w, H), dep = new ImageData(w * 2, H);
      for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, k = i * 4, u = x / w, v = y / H, sx = part === 'cover' ? x : x + 3000;
        let gold = drawn[k] / 255;
        if (part === 'cover' && goldOf) gold = goldOf(x, y);
        // the title on Bullinger's spine is the cover's own lettering, taken from the scan
        if (part === 'spine' && goldOf && v > 0.075 && v < 0.27) { const X = Math.round(mix(0.055, 0.765, (u - 0.1) / 0.8) * W), Y = Math.round(mix(0.03, 0.255, (v - 0.075) / 0.195) * H); if (u > 0.1 && u < 0.9 && !(X > 0.68 * W && Y < 0.176 * H)) gold = Math.max(gold, goldOf(X, Y)); }
        const blot = fbm(sx / 210, y / 210), speck = fbm(sx / 9, y / 9, 3);
        let r, g, bl, h;
        if (cloth) {
          const wv = weave(sx, y, isis ? 5 : 4), t = part === 'spine' ? [W * 0.5, y] : [x, y];
          [r, g, bl] = [0, 1, 2].map((c) => tone(t[0], t[1], c)); const m = (0.9 + 0.2 * blot) * (0.86 + 0.22 * wv) * (isis ? 1 : 1.25); r *= m; g *= m; bl *= m;
          h = 0.42 + 0.16 * wv;
          if (relief) { const q = relief(part !== 'spine' ? x : W * 0.5 + (x - SW / 2) * 0.9, y); h += (q - 0.5) * 0.9; const s = (0.55 + 0.9 * q) * 0.74; r *= s * 0.9; g *= s * 0.98; bl *= s * 1.16; }   // the lamp is warm: this keeps the cloth its own blue-grey
        } else {
          const cr = fbm(sx / 40, y / 13, 3), gr = grain(sx / 6.5 + cr * 1.5, y / 7.5); const c = LEATHER[b.id] ?? LEATHER.hall, m = (0.66 + 0.62 * blot) * (0.8 + 0.27 * gr) * (0.9 + 0.2 * cr); r = c[0] * m; g = c[1] * m; bl = c[2] * m;
          h = 0.34 + 0.24 * gr + 0.08 * cr;
          // the label let into the spine is a smoother, darker skin
          if (part === 'spine' && u > 0.15 && u < 0.85 && v > 0.288 && v < 0.717) { r *= 0.5; g *= 0.5; bl *= 0.5; h = 0.3 + 0.08 * gr; }
        }
        if (isPhoto && part === 'cover') { r = px[k]; g = px[k + 1]; bl = px[k + 2]; gold = 0; h = 0.45 + 0.03 * speck; }
        // wear: the edges and most of all the corners are rubbed, in patches
        const ex = Math.min(x, w - 1 - x), ey = Math.min(y, H - 1 - y), edge = part !== 'spine' ? Math.min(ex, ey) : ey, corner = part !== 'spine' ? Math.hypot(ex, ey) : ey * 1.6;
        const rub = clamp(step(12, 0, edge + speck * 16 - 4) * 0.55 + step(62, 6, corner + speck * 46) * 0.7) * (isPhoto ? 0.6 : cloth ? 0.7 : 1);
        const pale = cloth ? [150, 148, 138] : [148, 108, 76]; r = mix(r, pale[0], rub * 0.55); g = mix(g, pale[1], rub * 0.55); bl = mix(bl, pale[2], rub * 0.55); h -= rub * 0.1;
        // gold sits pressed in, and has thinned here and there
        gold *= clamp(1.12 - 0.6 * step(0.6, 0.85, speck) * step(0.45, 0.75, blot) - rub * 0.8);
        const gt = 0.9 + 0.16 * blot; r = mix(r, FOIL[0] * gt, gold); g = mix(g, FOIL[1] * gt, gold); bl = mix(bl, FOIL[2] * gt, gold); h -= gold * 0.12;
        col.data.set([r, g, bl, 255], k);
        const a = (y * w * 2 + x) * 4, G = gold * 255 * SHINE; dep.data.set([h * 255, h * 255, h * 255, 255], a); dep.data.set([G, G, G, 255], a + w * 4);
      }
      const save = (img, q) => { const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }); c.getContext('2d').putImageData(img, 0, 0); return c.toDataURL('image/webp', q); };
      if (part === 'back') { const c = Object.assign(document.createElement('canvas'), { width: 500, height: 820 }), s = await createImageBitmap(col); c.getContext('2d').drawImage(s, 0, 0, 500, 820); files.back = c.toDataURL('image/webp', 0.7); continue; }
      files[part] = save(col, 0.8); files[`${part}-d`] = save(dep, 0.72);
    }
    return files;
  };
})();
