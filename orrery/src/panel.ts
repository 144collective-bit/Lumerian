import { geo, helio, speed, moonInfo, isPoint, aspects, declination, PERIOD_DAYS, type BodyId } from './ephemeris';
import { starHits } from './tools';
import { hc } from './fmt';
import { call } from './rpc';
import { BODIES, SIGNS, ELEMENT_GLYPH, ELEMENT_QUALITIES, signOf, decanOf, formatDegree, dignity, type TarotCard } from './correspondences';

const AU_KM = 149597870.7;
const fmtDate = (d: Date) => d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...hc() });
const row = (k: string, v: string | undefined) => (v ? `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>` : '');
const SIGN_DATES = ['21 Mar – 19 Apr', '20 Apr – 20 May', '21 May – 20 Jun', '21 Jun – 22 Jul', '23 Jul – 22 Aug', '23 Aug – 22 Sep', '23 Sep – 22 Oct', '23 Oct – 21 Nov', '22 Nov – 21 Dec', '22 Dec – 19 Jan', '20 Jan – 18 Feb', '19 Feb – 20 Mar'];

function cardHtml(card: TarotCard, role: string): string {
  return `<figure class="card">
    <button class="card-flip" aria-label="${card.title}: turn the card over"><span class="card-inner">
      <span class="card-face drawn"><span class="num">${card.numeral}</span><span class="cg">${card.glyph}</span>
        <span class="ct">${card.title}</span><img src="tarot/${card.slug}.jpg" alt="${card.title}" loading="lazy" onerror="this.remove()"></span>
      <span class="card-face card-back"><span class="num">${card.numeral}</span><span class="cm">${card.meaning.split(' · ').join('<br>')}</span><span class="ct">${card.title}${card.subtitle ? `<br><i>${card.subtitle}</i>` : ''}</span></span>
    </span></button>
    <figcaption>${role}</figcaption></figure>`;
}

function period(id: BodyId): string {
  const d = PERIOD_DAYS[id];
  return d < 800 ? `${d.toFixed(1)} days` : `${(d / 365.25).toFixed(1)} years`;
}

// Quotations from the vault's Gaskell dictionary, loaded once on first use.
interface Quote { h: string; d: string; p: string }
interface Vault { body: Record<string, Quote[]>; sign: Record<string, Quote[]>; element: Record<string, Quote[]> }
let vault: Vault | null = null, vaultLoading: Promise<void> | null = null;
function loadVault(then: () => void) {
  if (vault) return;
  vaultLoading ??= fetch('data/vault.json').then((r) => r.json()).then((v: Vault) => { vault = v; }).catch(() => { vault = { body: {}, sign: {}, element: {} }; });
  void vaultLoading.then(then);
}
const quotes = (list: Quote[] | undefined) => (list ?? []).map((q) => `<blockquote><b>${q.h.toLowerCase().replace(/(^|[\s(-])\w/g, (m) => m.toUpperCase())}</b><p>${q.d}</p></blockquote>`).join('');

export class Panel {
  private id: BodyId | null = null;
  private sign: number | null = null;
  private cache: Record<string, string> = {};
  private eventsAt = NaN;
  private eventsFor: BodyId | null = null;
  onClose: () => void = () => {};
  onPick: (id: BodyId) => void = () => {};
  get isOpen() { return this.id !== null || this.sign !== null; }
  get bodyId() { return this.id; }

  constructor(private el: HTMLElement) {
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const pick = t.closest<HTMLElement>('[data-body]');
      if (t.closest('.close')) this.onClose();
      else if (pick) this.onPick(pick.dataset.body as BodyId);
      else t.closest('.card-flip')?.classList.toggle('flipped');
    });
  }

  private shell(glyph: string, title: string, blurb: string, sections: string[]) {
    this.cache = {};
    this.el.innerHTML = `<button class="close" aria-label="Close">×</button>
      <header class="grab-zone"><span class="big-glyph">${glyph}</span><div><h2>${title}</h2><p class="blurb">${blurb}</p></div></header>
      ${sections.map((s) => `<section data-s="${s}"></section>`).join('')}`;
    this.el.scrollTop = 0;
    this.el.classList.add('open');
    document.body.classList.add('panel-open');
  }

  open(id: BodyId | null, date: Date) {
    this.id = id; this.sign = null; this.eventsAt = NaN;
    if (!id) { this.el.classList.remove('open'); document.body.classList.remove('panel-open'); return; }
    const lore = BODIES[id];
    this.shell(lore.glyph, lore.name, lore.blurb, ['position', 'tarot', 'aspects', 'alchemy', 'lore', 'vault', 'astro', 'events']);
    this.refresh(date);
  }

  openSign(index: number, date: Date) {
    this.id = null; this.sign = index;
    const s = SIGNS[index];
    this.shell(s.glyph, s.name, `${s.modality} ${s.element} · ${SIGN_DATES[index]}`, ['position', 'tarot', 'decans', 'alchemy', 'vault']);
    this.refresh(date);
  }

  private set(section: string, html: string) {
    if (this.cache[section] === html) return;
    this.cache[section] = html;
    const s = this.el.querySelector(`[data-s="${section}"]`);
    if (s) s.innerHTML = html;
  }

  refresh(date: Date) {
    if (this.sign !== null) this.refreshSign(this.sign, date);
    else if (this.id) this.refreshBody(this.id, date);
  }

  private refreshSign(index: number, date: Date) {
    const s = SIGNS[index], opp = SIGNS[(index + 6) % 12];
    const here = (Object.keys(BODIES) as BodyId[]).filter((id) => id !== 'earth' && id !== 'snode' && Math.floor(geo(id, date).lon / 30) === index);
    this.set('position', `<h3>In ${s.name} now</h3>${here.length
      ? `<div class="chips">${here.map((id) => `<button class="chip" data-body="${id}">${BODIES[id].glyph} ${BODIES[id].name} ${formatDegree(geo(id, date).lon)}</button>`).join('')}</div>`
      : '<p class="note">No planets are in this sign at the moment.</p>'}`);
    this.set('tarot', `<h3>Tarot <small>tap a card to turn it</small></h3><div class="cards">${cardHtml(s.card, s.name)}${[0, 1].map((k) => cardHtml(decanOf(index * 30 + k * 10 + 5).card, `${['First', 'Second'][k]} decan`)).join('')}</div>`);
    this.set('decans', `<h3>Decans</h3><dl>${[0, 1, 2].map((k) => { const d = decanOf(index * 30 + k * 10 + 5); return row(`${k * 10}°–${k * 10 + 10}°`, `${BODIES[d.ruler].glyph} ${BODIES[d.ruler].name} · ${d.card.title}, ${d.card.subtitle}`); }).join('')}</dl>`);
    this.set('alchemy', `<h3>Correspondences</h3><dl>
      ${row('Element', `<span class="el el-${s.element}">${ELEMENT_GLYPH[s.element]}</span> ${s.element} — ${ELEMENT_QUALITIES[s.element]}`)}
      ${row('Mode', s.modality)}${row('Operation', s.process)}
      ${row('Ruler', `${BODIES[s.ruler].glyph} ${BODIES[s.ruler].name}${s.modernRuler ? ` · modern ${BODIES[s.modernRuler].glyph} ${BODIES[s.modernRuler].name}` : ''}`)}
      ${row('Exaltation', s.exalt ? `${BODIES[s.exalt].glyph} ${BODIES[s.exalt].name}` : undefined)}
      ${row('Detriment', `${BODIES[opp.ruler].glyph} ${BODIES[opp.ruler].name}`)}${row('Fall', opp.exalt ? `${BODIES[opp.exalt].glyph} ${BODIES[opp.exalt].name}` : undefined)}
      ${row('Hebrew letter', s.letter)}${row('Opposite sign', `${opp.glyph} ${opp.name}`)}</dl>`);
    loadVault(() => { if (this.sign === index) this.refreshSign(index, date); });
    const q = quotes(vault?.sign[s.name]) + quotes(vault?.element[s.element]);
    this.set('vault', q ? `<h3>From Gaskell’s Dictionary</h3>${q}` : '');
  }

  private refreshBody(id: BodyId, date: Date) {
    const lore = BODIES[id];
    loadVault(() => { if (this.id === id) this.refreshBody(id, date); });

    if (id === 'earth') {
      const d = Math.hypot(...helio('earth', date));
      this.set('position', `<p class="note">Astrology is drawn from Earth’s point of view, so Earth itself holds no sign. Switch to the geocentric view to stand here and watch the sky turn.</p>`);
      this.set('lore', `<h3>Correspondences</h3><dl>${row('Element', `${ELEMENT_GLYPH.Earth} Earth — ${ELEMENT_QUALITIES.Earth}`)}${row('Sephirah', lore.sephirah)}${row('Deities', lore.deities)}</dl>`);
      this.set('vault', vault?.body.earth?.length ? `<h3>From Gaskell’s Dictionary</h3>${quotes(vault.body.earth)}` : '');
      this.set('astro', `<h3>Astronomy</h3><dl>${row('Distance from Sun', `${d.toFixed(4)} AU · ${(d * AU_KM / 1e6).toFixed(1)} million km`)}${row('Orbital period', period(id))}</dl>`);
      return;
    }

    const g = geo(id, date);
    const sign = signOf(g.lon), signIndex = SIGNS.indexOf(sign), decan = decanOf(g.lon);
    const v = speed(id, date);
    const retro = v < 0 && id !== 'node' && id !== 'snode';
    const dig = dignity(id, signIndex);

    this.set('position', `
      <div class="placement"><span class="sign-glyph">${sign.glyph}</span>
        <div><div class="deg">${formatDegree(g.lon)} <b>${sign.name}</b>${retro ? ' <span class="rx" title="Retrograde">℞</span>' : ''}</div>
        <div class="sub">${decan.ordinal} decan · ruled by ${BODIES[sign.ruler].glyph} ${BODIES[sign.ruler].name}</div></div></div>
      <div class="chips"><span class="chip el-${sign.element}">${ELEMENT_GLYPH[sign.element]} ${sign.element}</span><span class="chip">${sign.modality}</span>
        <span class="chip ${retro ? 'rx' : ''}">${retro ? '℞ Retrograde' : id === 'node' || id === 'snode' ? 'Always backward' : 'Direct'}</span><span class="chip">${Math.abs(v).toFixed(v > 2 || v < -2 ? 2 : 3)}°/day</span></div>
      ${dig ? `<p class="dignity">${dig}</p>` : ''}`);

    const cards = [lore.card ? cardHtml(lore.card, lore.name) : '', cardHtml(sign.card, sign.name), cardHtml(decan.card, `${decan.ordinal} decan`)].join('');
    this.set('tarot', `<h3>Tarot <small>tap a card to turn it</small></h3><div class="cards">${cards}</div>
      <p class="note">${decan.ordinal} decan of ${sign.name}, ruled by ${BODIES[decan.ruler].glyph} ${BODIES[decan.ruler].name}.${lore.cardNote ? ' ' + lore.cardNote : ''}${lore.card ? '' : ' No Golden Dawn trump is assigned to this body; the cards shown are those of its sign and decan.'}</p>`);

    const mine = aspects(date).filter((a) => a.a === id || a.b === id);
    this.set('aspects', mine.length ? `<h3>Aspects</h3><dl>${mine.map((a) => {
      const otherId = a.a === id ? a.b : a.a, other = BODIES[otherId];
      return `<div class="row"><dt><span class="el" style="color:#${a.type.color.toString(16).padStart(6, '0')}">${a.type.glyph}</span> ${a.type.name}</dt><dd><button class="inline" data-body="${otherId}">${other.glyph} ${other.name}</button> · ${a.orb.toFixed(1)}° ${a.applying ? 'applying' : 'separating'}</dd></div>`;
    }).join('')}</dl>` : '');

    this.set('alchemy', `<h3>Alchemy</h3><dl>
      ${row('Element', `<span class="el el-${sign.element}">${ELEMENT_GLYPH[sign.element]}</span> ${sign.element} — ${ELEMENT_QUALITIES[sign.element]}`)}
      ${row('Operation', `${sign.process} <i>(the work of ${sign.name})</i>`)}
      ${row('Metal', lore.metal)}${row('Principle', lore.principle)}
      ${row('Sign ruler', `${BODIES[sign.ruler].glyph} ${BODIES[sign.ruler].name}${sign.modernRuler ? ` · modern ${BODIES[sign.modernRuler].glyph} ${BODIES[sign.modernRuler].name}` : ''}`)}</dl>`);

    const star = starHits([{ id, lon: g.lon }], date, 1.5)[0];
    const loreRows = row('Fixed star', star ? `✶ ${star.star} · ${star.orb.toFixed(1)}° <i>(${star.nature})</i>` : undefined) + row('Day', lore.day) + row('Colour', lore.colour) + row('Sephirah', lore.sephirah) + row('Hebrew letter', lore.letter) + row('Deities', lore.deities);
    this.set('lore', loreRows ? `<h3>Correspondences</h3><dl>${loreRows}</dl>` : '');
    const q = quotes(vault?.body[id]) + quotes(vault?.sign[sign.name]?.slice(0, 1));
    this.set('vault', q ? `<h3>From Gaskell’s Dictionary</h3>${q}` : '');

    if (isPoint(id)) {
      this.set('astro', `<h3>Astronomy</h3><p class="note">A calculated point of the Moon’s orbit, not a physical body. One circuit of the zodiac takes ${period(id)}.</p>`);
    } else {
      const hs = id === 'sun' ? 0 : Math.hypot(...helio(id, date));
      const lightMin = g.dist * 8.316746;
      let moonRows = '';
      if (id === 'moon') {
        const m = moonInfo(date);
        moonRows = row('Phase', `${m.name} · ${(m.illum * 100).toFixed(0)}% lit`) + row('Next New Moon', m.nextNew ? fmtDate(m.nextNew) : '') + row('Next Full Moon', m.nextFull ? fmtDate(m.nextFull) : '');
      }
      this.set('astro', `<h3>Astronomy</h3><dl>${moonRows}
        ${row('From Earth', id === 'moon' ? `${Math.round(g.dist * AU_KM).toLocaleString()} km` : `${g.dist.toFixed(3)} AU · ${(g.dist * AU_KM / 1e6).toFixed(1)} million km`)}
        ${id === 'sun' || id === 'moon' ? '' : row('From Sun', `${hs.toFixed(3)} AU`)}
        ${row('Declination', (() => { const d = declination(id, date); return `${Math.abs(d).toFixed(2)}° ${d >= 0 ? 'N' : 'S'}`; })())}
        ${row('Light travel time', lightMin < 1 ? `${(lightMin * 60).toFixed(2)} s` : lightMin < 90 ? `${lightMin.toFixed(1)} min` : `${(lightMin / 60).toFixed(2)} h`)}
        ${row(id === 'sun' ? 'Zodiac circuit' : 'Orbital period', period(id))}</dl>`);
    }

    // Upcoming events are searched for in the background worker and refreshed when the date moves on.
    const t = date.getTime();
    if (this.eventsFor !== id || isNaN(this.eventsAt) || Math.abs(t - this.eventsAt) > 86400000) {
      if (this.eventsFor !== id || isNaN(this.eventsAt)) this.set('events', `<h3>Ahead</h3><p class="note">Searching the ephemeris…</p>`);
      this.eventsFor = id; this.eventsAt = t;
      call('ahead', id, t).then((r) => {
        if (this.id !== id) return;
        this.set('events', `<h3>Ahead</h3><dl>
          ${r.ing ? row('Next sign change', `${SIGNS[r.ing.sign].glyph} ${SIGNS[r.ing.sign].name} · ${fmtDate(new Date(r.ing.t))}`) : ''}
          ${r.st ? row(r.st.retro ? 'Turns retrograde' : 'Turns direct', fmtDate(new Date(r.st.t))) : ''}</dl>`);
      }).catch(() => this.set('events', ''));
    }
  }
}
