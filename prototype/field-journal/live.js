// The nightly forecast: next year on the same map. From 2 March a job writes one file a night (live/latest.json) for three insects,
// and once a week a scorecard. Here they are drawn with what is already there: the lines are the forecast dates, a gold wash around
// the gold line is how sure it is, the dots are this season's photos, and "How sure?" shows how each forecast did, misses too.
// An insect without a forecast shows an ordinary year. In this preview the season is a PRACTICE: 2026's weather and photos, re-dated.
const NEXT = 2027;
const Live = {
  key: { 60: 'luna', 164: 'firefly', 22: 'japanese-beetle' }, strips: { '37-39': 'Louisville', '39-41': 'Indianapolis', '41-43': 'Chicago', '43-45': 'Minneapolis', '45-49': 'Duluth' },
  /** Practice nights to try. `wait`: days without a new file, as when the weather feed is down (the run stops and the last file stays). */
  nights: [['03-02', 'Mar 2, the first night'], ['05-17', 'May 17'], ['05-17', 'May 19, two nights missed', 2], ['06-14', 'Jun 14'], ['09-13', 'Sep 13, all scored']],
  f: null, card: null, now: 0, shift: null, get on() { return YEAR === NEXT && !!this.f; },
  doy: (ms) => (Math.floor(ms / 864e5) * 864e5 - Date.UTC(NEXT, 0, 0)) / 864e5, get today() { return this.doy(this.now); },
  /** One insect's part of the file, or null: a broken part costs only that insect its forecast. */
  part(s) { if (!this.on || s < 0 || s === GUEST) return null; const k = this.key[CAST[s].i], p = k && (k === 'luna' ? this.f : this.f.species?.[k]), n = data.cells.length, ok = (a) => Array.isArray(a) && a.length === n; return p && ok(p.median) && ok(p.lo) && ok(p.hi) && p.median.some((q) => q && q[0] != null) ? p : null; },
  names: () => [60, 164, 22].map((i) => CAST.findIndex((c) => c.i === i)),
  /** Late means one thing: in season, and no new file for 36 hours. The weather in it is always three or four days behind. */
  get over() { return this.now >= Date.UTC(NEXT, 9, 1); }, get late() { return !this.f.backfill && !this.over && this.now - Date.parse(this.f.generated) > (this.f.stale_after_hours || 36) * 36e5; },
  async start(k) {
    const [d, , wait = 0] = this.nights[k], box = $('when-l'); box.setAttribute('aria-busy', 'true'); Years.want = `n${k}`; let f, card;
    try { await Years.open(); [f, card] = await Promise.all([Years.get(`data/live/${NEXT}-${d}.json`), Years.get(`data/live/${NEXT}-${d}-score.json`).catch(() => null)]); if (f.version !== 1 || f.kind !== 'live' || f.cells?.length !== data.cells.length) throw 0; } catch { say('No forecast to show. Try again later.'); return; } finally { box.removeAttribute('aria-busy'); }
    if (Years.want !== `n${k}` || $('sheet').hidden) return; $('sheet').hidden = true; if (YEAR === NEXT) Years.set(THIS); this.f = f; this.card = card; this.now = Date.parse(f.generated) + wait * 864e5; this.night = k; this.shift = null;
    // this season's photos: the three insects, and the two travellers the job also follows
    const of = (n) => CAST.findIndex((c) => c.name === n), rows = [[of('Luna Moth'), f.sightings], [of('Big Dipper Firefly'), f.species?.firefly?.sightings], [of('Japanese Beetle'), f.species?.['japanese-beetle']?.sightings], [of('Monarch'), f.front?.monarch?.sightings], [of('Red Admiral'), f.front?.['red-admiral']?.sightings]].flatMap(([s, l]) => (Array.isArray(l) && s >= 0 ? l.filter((r) => Array.isArray(r) && r.length > 5).map((r) => [s, r[2], r[3], r[4]]) : [])).sort((a, b) => a[1] - b[1]), n = rows.length, weeks = new Array(52).fill(0); for (const r of rows) weeks[Math.min(51, (r[1] - 1) / 7 | 0)]++;
    Years.set(NEXT, { n, px: Float32Array.from(rows, (r) => X(r[3])), pz: Float32Array.from(rows, (r) => Z(r[2])), doy: Uint16Array.from(rows, (r) => r[1]), sp: Uint8Array.from(rows, (r) => r[0]), seen: new Uint8Array(data.days.length * data.cells.length), weeks });
    // the pencil on the map moves with the forecast: each cell's year slides so that its first wave falls on the forecast day
    const shift = new Map(); for (const s of this.names()) { const p = this.part(s); if (!p) continue; const f0 = Fronts.plain(s), h = data.cells.map((c, i) => { const was = Fronts.at(f0, ...c), q = p.median[i]; return was && q ? q[0] - was : null; }), l = h.filter((v) => v !== null).sort((a, b) => a - b), mid = l.length ? l[l.length >> 1] : 0; shift.set(s, h.map((v) => v ?? mid)); } this.shift = shift; Fronts.held.clear();
    day = clamp(this.today, D0, COLD - 2); if (followed < 0 && !meadow) follow(this.names()[0]); if (followed >= 0) nightTo = who(followed).n ? 1 : 0; dirty = true;
  },
  /** [forecast, earliest likely, latest likely] day an insect's first 1 in 20 are out at your place, or in the middle of the Midwest. */
  when(s) { const p = this.part(s), at1 = meadow && Rto < 1 ? [at.x, at.z] : kept.home && [X(kept.home[0]), Z(kept.home[1])], c = at1 ? cellAt(...at1)[0] : cellAt(X(-88.5), Z(42.5))[0]; return p?.median[c] && { here: !!at1, c, d: p.median[c][0], a: p.lo[c][0], b: p.hi[c][0] }; },
  span: (a, b) => { const p = dateOf(a), q = dateOf(b); return `${p} to ${p.slice(0, 3) === q.slice(0, 3) ? q.slice(4) : q}`; },
  strip(c) { const lat = LAT(data.cells[c][1]); return Object.keys(this.strips).find((k) => { const [a, b] = k.split('-').map(Number); return lat >= a && lat < b; }); },
  score(s, c = this.card) { return c?.layers?.[this.key[CAST[s]?.i]]; },
  note(s) {
    const w = this.when(s), got = dateOf(this.doy(Date.parse(this.f.generated))), late = this.late ? `No new forecast since ${got}. ` : ''; if (s < 0) return `${late}Three insects have a nightly forecast.`; if (!w) return `No forecast for this insect yet. This is an ordinary year.`;
    const b = this.score(s)?.bands?.find((o) => o.band === this.strip(w.c)), place = w.here ? 'your place' : 'the middle of the Midwest';
    if (b?.status === 'scored') { const k = Math.round(b.onset.forecast) - Math.round(b.onset.real); return `Around ${w.here ? 'your' : 'Chicago’s'} latitude it began on ${dateOf(b.onset.real)}. The forecast said ${dateOf(b.onset.forecast)}${k ? `, ${Math.abs(k)} day${Math.abs(k) > 1 ? 's' : ''} too ${k > 0 ? 'late' : 'early'}` : ''}.`; }
    return this.over ? `The season is over. The forecast for ${place} was ${dateOf(w.d)}.` : `${late}${this.today > w.b ? `It should have reached ${place} around ${dateOf(w.d)}` : `Forecast for ${place}: ${dateOf(w.d)}`}, likely ${this.span(w.a, w.b)}.`;
  },
  /** "How sure?" for an insect with a forecast: how tonight's was made, and every strip of the map against what happened. */
  async sure(s, box, say1) {
    const p = this.part(s), c = this.on ? this.card : await Years.get('data/live/scorecard.json').catch(() => null), l = this.score(s, c); if (p) { const f = this.f; say1('Tonight’s forecast', `was run 121 times: real weather to ${dateOf(this.doy(Date.parse(f.as_of)))},${f.forecast_through > f.as_of ? ' the 7-day forecast,' : ''} then the way 11 past years went on. The gold line is the middle run. The gold wash is where it likely stands, widened by how far past forecasts missed.`); }
    if (!l) { if (!p) say1('From March 2,', 'this insect gets a new forecast every night.'); return; } const m = l.summary, seas = c.season; say1(p ? 'So far' : 'Practised on 2026:', m.scored ? `its start and peak dates were off by ${m.miss} days on average. A plain calendar was off by ${m.calendar_miss}${m.calendar_miss < m.miss ? ', so the calendar did better' : ''}.${p ? '' : ' From March 2 it gets a new forecast every night.'}` : 'nothing is scored yet. A place is scored once its first wave is over and the photos are two weeks old.');
    if (!m.scored) return; const far = Math.max(6, ...l.bands.filter((b) => b.onset).flatMap((b) => [b.onset.real - b.onset.forecast, b.onset.likely[0] - b.onset.forecast, b.onset.likely[1] - b.onset.forecast]).map(Math.abs)), x = (v) => (.5 + v / far / 2).toFixed(3), lane = document.createElement('div'); lane.className = 'lane score';
    for (const b of [...l.bands].reverse()) { const e = document.createElement('div'), n = document.createElement('span'), i = document.createElement('i'), t = document.createElement('b'), o = b.onset; n.textContent = this.strips[b.band] || `${b.band}° N`; i.style.setProperty('--m', '.5'); if (o && b.status === 'scored') { const k = Math.round(o.real - o.forecast), r = document.createElement('u'), v = document.createElement('em'); i.style.setProperty('--x', x(k)); r.style.left = `${x(o.likely[0] - o.forecast) * 100}%`; r.style.right = `${100 - x(o.likely[1] - o.forecast) * 100}%`; t.textContent = `${MONTHS[new Date(Date.UTC(seas, 0, Math.round(o.real))).getUTCMonth()]} ${new Date(Date.UTC(seas, 0, Math.round(o.real))).getUTCDate()}`; i.append(r, v); e.setAttribute('aria-label', `${n.textContent}: began ${t.textContent}, ${k ? `${Math.abs(k)} days ${k > 0 ? 'later' : 'earlier'} than forecast` : 'as forecast'}`); } else { i.className = 'none'; t.textContent = b.status === 'pending' ? 'not over yet' : b.status === 'too_few' ? 'too few photos to score' : 'no early forecast'; } e.append(n, i, t); lane.append(e); }
    const cap = document.createElement('p'); cap.className = 'f'; cap.textContent = 'When each stretch of the map really began (dot) against the forecast made at least a week before (ring). Left is early, right is late. The bar is the range it called likely.'; box.append(lane, cap);
  },
  /** What the "When?" sheet says about next year. */
  row() {
    const e = document.createElement('div'), p = document.createElement('p'), l = document.createElement('div'); e.className = 'next'; p.innerHTML = '<b>2027</b> The real forecast starts March 2, new every night. Until then, try a practice season made from 2026’s weather:'; l.className = 'nights'; l.append(...this.nights.map(([, t], k) => { const b = document.createElement('button'); b.className = `act${this.on && this.night === k ? ' main' : ''}`; b.textContent = t; b.onclick = () => this.start(k); return b; })); e.append(p, l); return e;
  },
};
