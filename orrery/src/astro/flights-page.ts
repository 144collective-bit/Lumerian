// The Flights page: the Lumen's missions by family, the stars won on each and the best run, and the pilot's rank.
// Progress is kept on this device only.
import { esc, byId } from './data';
import { MISSIONS, CATS, RANKS, MAX_STARS, loadRecords, saveRecords, totalStars, rankOf, fmtBest } from './flight/missions';

const stars = (n: number) => [0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('');

export function flightsPage(): string {
  const recs = loadRecords(), total = totalStars(recs), rank = rankOf(total);
  const pct = rank.next ? ((total - rank.at) / (rank.next.at - rank.at)) * 100 : 100;
  return `<div class="page-in flights">
    <header class="p-head"><p class="kicker">Missions for the Lumen LX-01</p><h2>Flights</h2>
    <p class="lede">${MISSIONS.length} flights through the solar system as it is today, flown by hand: the autopilot stays off. Each gives up to three stars, and the stars add up to your pilot rank. Times for the stars are set when a flight starts, from the real distances of the day.</p></header>
    <section class="card fl-rank" aria-label="Pilot rank">
      <div><p class="kicker">Pilot rank</p><p class="fl-rname">${rank.name}</p>
      <p class="dim">${total} of ${MAX_STARS} stars${rank.next ? ` · ${rank.next.at - total} more for ${rank.next.name}` : ' · the highest rank'}</p></div>
      <div class="fl-ladder">
        <div class="fl-bar" role="progressbar" aria-label="Progress to the next rank" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}"><i style="width:${pct}%"></i></div>
        <ol>${RANKS.map((r) => `<li class="${total >= r.at ? 'on' : ''}${r.name === rank.name ? ' cur' : ''}"><b>${r.name}</b><span>${r.at}★</span></li>`).join('')}</ol>
      </div>
    </section>
    ${CATS.map((c) => `<section class="card"><div class="card-head"><h3>${c.label} <small>${esc(c.blurb)}</small></h3></div>
      <ul class="fl-list">${MISSIONS.filter((m) => m.cat === c.id).map((m) => {
        const r = recs[m.id];
        return `<li>
          <div class="fl-stars" aria-label="${r?.stars ?? 0} of 3 stars">${stars(r?.stars ?? 0)}</div>
          <div class="fl-body"><b>${esc(m.title)}</b><p>${esc(m.blurb)}</p>
          <p class="dim small">From ${esc(byId.get(m.start)?.name ?? m.start)}${r && !Number.isNaN(r.best) ? ` · best ${fmtBest(m, r.best)}` : ''}</p></div>
          <a class="btn fly-btn" href="#/fly/mission/${m.id}" aria-label="Fly ${esc(m.title)}">Fly</a>
        </li>`;
      }).join('')}</ul></section>`).join('')}
    <p class="dim small">Progress is kept in this browser only. <button class="linkish" data-act="reset-flights">Reset progress</button></p>
  </div>`;
}

export function wireFlights(root: HTMLElement) {
  root.querySelector('[data-act="reset-flights"]')?.addEventListener('click', () => {
    if (!confirm('Clear every star and best time?')) return;
    saveRecords({});
    root.innerHTML = flightsPage(); wireFlights(root);
  });
}
