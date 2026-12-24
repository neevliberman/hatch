// Big nights: three evenings when a weather radar saw mayflies rise off the water, drawn at their true place on the night map.
// They are the night side of the map, not a mode of their own: turn the day to night and they glow; tap one and the label, the
// line and the arrow go on meaning what they always mean (what, where, when), with the line now one evening long.
const NIGHTS = [
  { id: 'karx-2014-07-20', at: [-91.25, 43.72], near: 'La Crosse, WI', date: 'Jul 20, 2014', say: 'Mayflies rising off the Mississippi.', site: 'La Crosse', down: 'the upper Mississippi, down 52% from 2012 to 2019' },
  { id: 'kdvn-2012-06-23', at: [-90.35, 41.70], near: 'Davenport, IA', date: 'Jun 23, 2012', say: 'A cloud along the river fits mayflies. The rest may be storms.', site: 'Davenport', down: 'the upper Mississippi, down 52% from 2012 to 2019' },
  { id: 'kcle-2019-06-26', at: [-82.94, 41.51], near: 'Port Clinton, OH', date: 'Jun 26, 2019', say: 'Mayflies rising off Lake Erie.', site: 'Cleveland', down: 'western Lake Erie, down 84% from 2015 to 2019' },
];
const Nights = {
  open: null, run: true, asked: false,
  /** Fetched the first time the map turns to night, one after another: about a megabyte in all. */
  async ask() {
    if (Nights.asked) return; Nights.asked = true;
    for (const n of NIGHTS) try {
      const r = await fetch(`data/radar/${n.id}.json`); if (!r.ok) throw 0; const d = await r.json(), z = Uint8Array.from(atob(d.gz), (c) => c.charCodeAt(0));
      const b = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), per = d.rays * d.gates / 2;
      d.frames = d.min.map((_, k) => b.subarray(k * per, (k + 1) * per)); d.gz = ''; n.d = d; n.k = d.start; Nights.build(n);
    } catch { Nights.asked = false; }                                      // no signal: the night map is only darker, and asks again next time
  },
  build(n) {
    const { d } = n, km = (d.first + d.gates * d.gate) / 1000, tex = () => { const t = new THREE.DataTexture(new Uint8Array(d.gates * d.rays), d.gates, d.rays, THREE.LuminanceFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.frame = -1; return t; };
    n.a = tex(); n.b = tex();
    // The radar's own bins, one per half degree and 250 m, looked up by distance and bearing. Nothing is smoothed but the step between two sweeps.
    n.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uA: { value: n.a }, uB: { value: n.b }, uMix: { value: 0 }, uO: { value: 0 }, uKm: { value: km }, uBin: { value: new THREE.Vector3(d.first / 1000, d.gate / 1000, d.gates) } },
      vertexShader: 'varying vec2 vP;void main(){vP=vec2(position.x,-position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D uA,uB;uniform float uMix,uO,uKm;uniform vec3 uBin;varying vec2 vP;${NOISE}
void main(){vec2 p=vP*uKm;float g=(length(p)-uBin.x)/uBin.y;if(g<0.||g>=uBin.z)discard;vec2 t=vec2((floor(g)+.5)/uBin.z,(floor(fract(atan(p.x,p.y)/6.28318)*720.)+.5)/720.);
 float v=mix(texture2D(uA,t).r,texture2D(uB,t).r,uMix);if(v<.02)discard;float n=fbm(p*.9);float a=smoothstep(.0,.55,v+(n-.5)*.18);
 vec3 c=mix(vec3(.45,.56,.86),vec3(1.,.90,.62),smoothstep(.18,.62,v));c=mix(c,vec3(1.,.98,.90),smoothstep(.62,.95,v));gl_FragColor=vec4(c,a*uO*(.55+.45*v));}` }));
    const lat = 1 / 111.32, w = km * lat; n.mesh.scale.set(w * KX / Math.cos(d.lat * Math.PI / 180), 1, w); n.mesh.position.set(X(d.lng), 0, Z(d.lat)); n.mesh.renderOrder = -7; n.mesh.visible = false; world.add(n.mesh);
  },
  put(t, d, k) { if (t.frame === k) return; const f = d.frames[k], o = t.image.data; for (let i = 0; i < f.length; i++) { o[2 * i] = (f[i] >> 4) * 17; o[2 * i + 1] = (f[i] & 15) * 17; } t.frame = k; t.needsUpdate = true; },
  /** One frame: each evening runs on a loop of about twelve seconds, or stands where the line is held. */
  step(dt, dark) {
    if (dark > .05 && !meadow) Nights.ask();
    for (const n of NIGHTS) if (n.d) {
      const last = n.d.frames.length - 1, mine = Nights.open === n, on = dark * (Nights.open && !mine ? .25 : 1); n.mesh.visible = on > .02; if (!n.mesh.visible) continue;
      if (!hands.scrub && (mine ? Nights.run : !calm)) { n.k += dt * (last - n.d.start) / 12; if (n.k > last + 1.5) n.k = n.d.start; }
      const k = clamp(n.k, 0, last), i = Math.min(last - 1, Math.floor(k)), u = n.mesh.material.uniforms; Nights.put(n.a, n.d, i); Nights.put(n.b, n.d, i + 1); u.uMix.value = k - i; u.uO.value = on; still = 0;
      if (mine && (n.drawn ?? -9) !== Math.round(k * 4)) { n.drawn = Math.round(k * 4); $('date').textContent = Nights.clock(n); ribbon(); }
    }
  },
  clock(n) { const d = n.d, k = clamp(n.k, 0, d.min.length - 1), next = (t) => t.replace(/ \d+/, (q) => ` ${+q + 1}`), i = Math.min(d.min.length - 2, k | 0), a = d.min[i], b = d.min[i + 1] + (d.min[i + 1] < a ? 1440 : 0), m = Math.round(lerp(a, b, k - i) / 5) * 5 % 1440, h = Math.floor(m / 60); return `${h < 12 ? next(n.date) : n.date}, ${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; },
  show(n) { if (!n.d) return; arrive(); stop(); Years.set(THIS); if (followed >= 0) unfollow(); Nights.open = n; n.k = n.d.start; n.drawn = -9; Nights.run = !calm; Rto = Math.max(R_MIN_MAP, 5.4); $('play').classList.toggle('on', Nights.run); dirty = true; },
  shut() { if (Rare.shut()) return true; if (!Nights.open) return false; Nights.open = null; $('play').classList.remove('on'); dirty = true; return true; },
  /** The line, one evening long: how much the radar saw at each sweep. */
  line(g, w, h, base, H, inkC) {
    const n = Nights.open, d = n.d, last = d.amt.length - 1, top = Math.max(...d.amt), x = (k) => 14 + (w - 28) * k / last, xk = x(clamp(n.k, 0, last)), curve = () => { g.beginPath(); g.moveTo(x(0), base); d.amt.forEach((v, k) => g.lineTo(x(k), base - H * v / top)); g.lineTo(x(last), base); g.closePath(); };
    curve(); g.strokeStyle = 'rgba(226,232,248,.5)'; g.lineWidth = 1; g.stroke(); g.save(); g.beginPath(); g.rect(0, 0, xk, h); g.clip(); curve(); g.fillStyle = 'rgba(244,222,160,.85)'; g.fill(); g.restore();
    g.strokeStyle = inkC; g.lineWidth = 1.2; g.beginPath(); g.moveTo(8, base); g.lineTo(w - 8, base); g.stroke(); g.fillStyle = inkC; g.font = '16px Instrument Serif, Georgia, serif'; g.textAlign = 'center';
    for (let k = 1; k <= last; k++) { const a = d.min[k - 1], b = d.min[k] + (d.min[k] < a ? 1440 : 0), q = Math.ceil((a + .01) / 60) * 60; if (q <= b) g.fillText(`${(q / 60) % 12 || 12}`, x(k - 1 + (q - a) / (b - a)), h - 5); }
    return xk;
  },
};
