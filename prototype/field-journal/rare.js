// At-risk insects: rough areas worth a look, circled on the map as you would on paper. Like the radar evenings (nights.js) this is
// not a mode of its own: the label says which insect, the line its months, the note what the circles mean, and the arrow goes back.
// An area is about 45 km across and that is as near as it gets: no pins, and no going down into a meadow from here.
const Rare = {
  open: null, list: null, at: -1, how: false,
  /** Fetched the first time "Which insect?" is opened. */
  async ask() { if (Rare.list) return Rare.list; try { const r = await fetch('data/rare.json'); if (!r.ok) throw 0; Rare.list = (await r.json()).species.sort((a, b) => !!SEARCH[b.id] - !!SEARCH[a.id]); } catch { return []; } return Rare.list; },
  show(s) {
    arrive(); stop(); Years.set(THIS); $('sheet').hidden = true; Nights.shut(); Plan.shut(); followed = -1; if (Rto < 1) rise(); nightTo = 0; Rare.open = s; Rare.at = -1; Rare.how = false; dirty = true;
    for (const e of Rare.rings || []) e.remove();
    Rare.rings = s.areas.map(([lng, lat, year], k) => {
      const e = document.createElement('button'); e.className = 'area'; e.style.setProperty('--k', (1 - .75 * k / Math.max(9, s.areas.length)).toFixed(2)); e.style.setProperty('--turn', `${(k * 47) % 360}deg`); if (year) e.innerHTML = `<span>${year}</span>`;
      e.setAttribute('aria-label', `Area ${k + 1}, ${Rare.town(lng, lat)}`); e.onclick = () => Rare.tell(k); $('cities').after(e); return e;
    });
    const m = Rare.out(day) ? day : Rare.days().find((d) => Rare.out(d) && Rare.out(d + 14)) + 14 || 200; if (m !== day) hands.to = m;
  },
  shut() { if (!Rare.open) return false; Plan.shut(); Rare.open = null; for (const e of Rare.rings) e.remove(); Rare.rings = []; dirty = true; return true; },
  tell(k) { Rare.at = Rare.at === k ? -1 : k; Rare.how = false; Rare.rings.forEach((e, i) => e.classList.toggle('here', i === Rare.at)); tip(); },
  next() { const l = Rare.list; Rare.show(l[(l.indexOf(Rare.open) + 1) % l.length]); },
  town: (lng, lat) => placeName(X(lng), Z(lat)),
  days: () => Array.from({ length: COLD - D0 }, (_, k) => D0 + k),
  month: (d) => new Date(Date.UTC(2026, 0, d)).getUTCMonth() + 1,
  out: (d) => (Plan.can() ? Plan.can().good(d) > .5 : Rare.open.months.includes(Rare.month(d))),
  /** "Jul to Sep", or "Jun, Sep and Oct" when its months are not in a row. */
  months() { if (Plan.can()) return Plan.can().peak; const m = Rare.open.months, n = m.map((k) => MONTHS[k - 1]); return m.length === 1 ? n[0] : m.every((k, i) => !i || k === m[i - 1] + 1) ? `${n[0]} to ${n.at(-1)}` : `${n.slice(0, -1).join(', ')} and ${n.at(-1)}`; },
  note() {
    const s = Rare.open, n = s.areas.length, a = s.areas[Rare.at];
    if (Rare.how) return 'Each circle is about 30 miles wide. Darker ranks higher. When tested, about 1 in 10 already had a museum or agency record. The rest are unknown, not empty.';
    const L = a && Plan.logs(Rare.at).at(-1); if (L) return `You looked on ${dateOf(L.day)}: ${L.found ? 'signs of it. Someone else should see them too.' : 'nothing, in ' + (L.n < 50 ? 'a few' : L.n < 200 ? 'about 50' : '200') + ' plants.'}`;
    if (a) return `${Rare.town(a[0], a[1]).replace(/^n/, 'N')}. ${a[2] ? `Last on record here in ${a[2]}, but not on iNaturalist.` : 'Not on iNaturalist here yet.'}`;
    return `At risk. ${n > 1 ? `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n]} areas` : 'One area'} worth a look, ${Rare.months()}.`;
  },
  /** One frame: the circles keep to their true size on the ground. The nearest one takes a tap, so small ones are still easy to hit. */
  step(dive) {
    if (!Rare.open) return; const px = innerHeight / (2 * R * Math.tan(FOV * Math.PI / 360)), w = Math.max(20, .47 * px), on = dive < .05 && !intro;
    Rare.rings.forEach((e, k) => { const a = Rare.open.areas[k]; v3.set(X(a[0]), 0, Z(a[1])).project(camera); e.xy = [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; e.classList.toggle('on', on); { const l = Plan.logs(k).at(-1); e.classList.toggle('looked', !!l && !l.found); e.classList.toggle('seen', !!l?.found); } e.style.width = e.style.height = `${w.toFixed(1)}px`; e.style.transform = `translate(${e.xy[0].toFixed(1)}px,${e.xy[1].toFixed(1)}px) translate(-50%,-50%)`; });
  },
  nearest(x, y) { let b = 0, m = 1e9; Rare.rings.forEach((e, k) => { const d = Math.hypot((e.xy?.[0] ?? 0) - x, (e.xy?.[1] ?? 0) - y); if (d < m) { m = d; b = k; } }); return b; },
  tap(x, y) { let b = -1, m = 34; Rare.rings.forEach((e, k) => { const d = Math.hypot(e.xy[0] - x, e.xy[1] - y); if (d < m) { m = d; b = k; } }); if (b >= 0) Rare.tell(b); else if (Rare.at >= 0) Rare.tell(Rare.at); },
};
