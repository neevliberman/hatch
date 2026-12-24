/** Winter in one place: a wood, a meadow and a pond cut open from the twigs to the deep soil, every insect where it really sleeps.
 *  The scene and the sleepers are pictures made by draw/young/section.py, beds.py and atlas.py. You move it with a finger, like the
 *  map. If the pictures cannot be had (no signal) the meadow falls back to a page of beds, as before.
 *  Everything here is in the meadow's own units; the ground line is y = 0. `at` is where the middle of the screen looks. */
const Beds = {
  k: 0, at: { x: 0, y: 0 }, v: { x: 0, y: 0 }, to: null, state: '', drop: 0,
  START: { x: -.3, y: .22 },
  /** Fetches the scene the first time winter comes up. Returns whether it is there. */
  ready() {
    if (this.state) return this.state === 'ready'; if (!this.d) { this.state = 'none'; return false; } this.state = 'coming';
    Promise.all(['section', 'section-snow', 'beds', 'beds-pen'].map((n) => Drawn.image(`beds/${n}.webp`))).then((im) => {
      [this.scene, this.snow, this.sheet] = im.map(tex); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = im[3].width; c.height = im[3].height; g.drawImage(im[3], 0, 0);
      const p = g.getImageData(0, 0, c.width, c.height), q = p.data; for (let k = 0; k < q.length; k += 4) { q[k + 3] = q[k]; q[k] = 68; q[k + 1] = 65; q[k + 2] = 70; } g.putImageData(p, 0, 0); this.pen = tex(c); this.state = 'ready'; this.back = this.wall();
    }, (e) => { console.warn(e); this.state = 'none'; }).finally(() => { if (meadow?.cold) meadow.cold = undefined; dirty = true; });
    return false;
  },
  /** Still on its way: the meadow waits a moment rather than showing the old page first. */
  get coming() { return this.state === 'coming'; },
  wall() {
    const [x0, y0, x1, y1] = this.d.box, m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uScene: { value: this.scene }, uCap: { value: this.snow }, uCold: { value: 1 }, uA: { value: 0 }, uTop: { value: new THREE.Vector2(2, 2) }, uNight: U.uNight },
      vertexShader: 'varying vec2 vU,vS;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);vS=gl_Position.xy/gl_Position.w*.5+.5;}',
      // the snow settles from the highest places down; the trunks thin out under the label
      fragmentShader: 'uniform sampler2D uScene,uCap;uniform float uCold,uA,uNight;uniform vec2 uTop;varying vec2 vU,vS;void main(){vec4 c=texture2D(uScene,vU),s=texture2D(uCap,vU)*smoothstep(0.,.5,uCold);c=s+c*(1.-s.a);c.rgb=mix(c.rgb,c.rgb*vec3(.34,.40,.62)+vec3(.02,.03,.07)*c.a,uNight);float side=smoothstep(0.,.02,vU.x)*smoothstep(0.,.02,1.-vU.x)*smoothstep(0.,.09,vU.y);gl_FragColor=c*uA*side*(1.-.9*smoothstep(uTop.y-.05,uTop.y+.04,vS.y)*(1.-smoothstep(uTop.x-.02,uTop.x+.1,vS.x)));}' }));
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.renderOrder = 8; m.visible = false; patch.add(m); return m;
  },
  /** Gives each sleeper a place of its kind: the likeliest here nearest to where you come in, so the middle is never empty. */
  settle(list) {
    const free = this.d.slots.map((s) => [...s]), near = (s) => Math.hypot(s[1] - this.START.x, (s[2] - .3) * 1.25), other = { leafmead: ['leafmead', 'leafwood', 'soil'], leafwood: ['leafwood', 'leafmead', 'soil'], bark: ['bark', 'wood'], wood: ['wood', 'bark'], twig: ['twig', 'bark'], stem: ['stem', 'twig'], soil: ['soil'], pond: ['pond'] }, out = new Map();
    for (const s of list) { const kind = this.d.of[CAST[s].i]?.[0]; let b = null; for (const k of other[kind] || ['leafwood']) { for (const f of free) if (f[0] === k && (!b || near(f) < near(b))) b = f; if (b) break; } if (b) { free.splice(free.indexOf(b), 1); out.set(s, { p: [b[1], b[2]], fly: false, bed: b[0] }); } }
    return out;
  },
  /** How much of the meadow fits between the label and the foot, in its own units, and so how far one can look. */
  view() { const u = innerHeight / 2 / (R_MEADOW / S * Math.tan(FOV * Math.PI / 360)); return { u, w: innerWidth / u, top: ($('title').getBoundingClientRect().bottom - innerHeight / 2) / u, low: (foot.y - innerHeight / 2) / u }; },
  hold(p) {
    const [x0, y0, x1, y1] = this.d.box, { w, top, low } = this.view(), half = w / 2 + .14, mid = (x0 + x1) / 2; p.x = half * 2 > x1 - x0 ? mid : clamp(p.x, x0 + half, x1 - half); p.y = clamp(p.y, y0 + .3 + low, Math.max(y1 + top - .1, y0 + .3 + low)); return p;
  },
  drag(dx, dy, dt) { const { u } = this.view(), a = this.at; this.to = null; this.drop = 0; const x = a.x - dx / u, y = a.y + dy / u; a.x = x; a.y = y; this.hold(a); const k = 1 / Math.max(.008, dt); this.v.x = lerp(this.v.x, -dx / u * k, .4); this.v.y = lerp(this.v.y, dy / u * k, .4); this.moved = true; },
  go(x, y) { this.to = this.hold({ x, y }); this.v.x = this.v.y = 0; this.drop = 0; },
  /** The corner the label is written in: nothing of the scene is drawn hard behind it. */
  edge() { const [a, b] = ['where', 'place'].map((k) => $(k).getBoundingClientRect()); return { right: innerWidth < 700 ? innerWidth : Math.max(a.right, b.right), bottom: Math.max(b.bottom, a.bottom) - 4 }; },
  /** How clearly something at this height and side of the screen shows: fading as it goes under the label or into the paper at the foot. */
  clear(x, y) { const l = this.label; return l ? (1 - .92 * (1 - ease(l.bottom - 6, l.bottom + 26, y)) * (1 - ease(l.right + 20, l.right + 60, x))) * (1 - ease(foot.y - 8, foot.y + 26, y)) : 1; },
  /** Come in among the branches, and sink to the ground. */
  enter() { const s = this.hold({ ...this.START }); this.to = null; this.v.x = this.v.y = 0; if (calm) { this.at = s; return; } this.at = { x: s.x, y: s.y + 1.05 }; this.hold(this.at); this.drop = 1e-6; this.from = this.at.y; this.end = s.y; },
  step(dt) {
    const on = meadow?.beds ? 1 : 0; this.k = calm ? on : clamp(this.k + (on ? dt : -dt) * .9); if (!this.back) return; const a = this.at, v = this.v;
    if (on) {
      if (this.drop && !hands.pts.size) { if (U.uRise.value > .9) this.drop = Math.min(1, this.drop + dt / 3); a.y = lerp(this.from, this.end, ease(0, 1, this.drop)); if (this.drop === 1) this.drop = 0; }
      else if (this.to) { const k = 1 - Math.exp(-dt * 4.5); a.x = lerp(a.x, this.to.x, k); a.y = lerp(a.y, this.to.y, k); if (Math.hypot(a.x - this.to.x, a.y - this.to.y) < .003) this.to = null; }
      else if (!hands.pts.size && Math.hypot(v.x, v.y) > .01 && !close) { a.x += v.x * dt; a.y += v.y * dt; this.hold(a); const f = Math.exp(-dt * 4.2); v.x *= f; v.y *= f; }
    }
    const m = this.back, q = m.material.uniforms; m.visible = this.k > 0 && !!meadow; q.uA.value = ease(0, 1, this.k) * ease(.15, .8, U.uRise.value); q.uCold.value = U.uSnow.value; const l = this.label = this.edge(); q.uTop.value.set(l.right / innerWidth, 1 - l.bottom / innerHeight); m.scale.y = 1; outside.air.position.x = a.x * ease(0, 1, this.k);
  },
};

/** A sleeper in its place in the scene: small from the sheet, and sharp once you open it. */
class Bed extends Hide {
  make() {
    this.root = new THREE.Group(); this.mats = []; const [, x, y, w, h, bx, by, bw, bh, , stem] = Beds.d.of[this.sp.i], n = Beds.d.sheet, long = Math.max(bw, bh), kind = this.slot.bed;
    this.len = (kind === 'stem' ? .46 : kind === 'bark' ? .31 : /^wood|soil/.test(kind) ? .34 : kind === 'twig' ? .32 : lerp(.24, .32, clamp(this.sp.mm / 70))) / long; this.reach = this.len * long * .6; this.low = kind === 'stem' ? .23 : this.len * bh / 2;
    this.box = { x: -bw * (stem ?? .5), y: -bh / 2, w: bw, h: bh }; if (kind === 'twig') this.hang = this.len * bh * (bh > bw ? .42 : .1);
    const g = quad(this.box), uv = g.attributes.uv; for (let k = 0; k < 4; k++) uv.setXY(k, (x + uv.getX(k) * w) / n, 1 - (y + (1 - uv.getY(k)) * h) / n);
    const m = new THREE.Mesh(g, inkMat(Beds.sheet, Beds.pen, this.seed)); m.renderOrder = 20 + this.s * 4; this.mats = [m.material]; if (/soil|bark|pond|leaf/.test(kind)) this.chalk = m.material.uniforms.uChalk.value = kind === 'bark' ? .55 : .9; this.root.add(m);
  }
  fill() {}
  free() { this.blur(true); super.free(); }
  /** The full picture, laid over the small one while it is open. */
  sharpen(dt, open) {
    const id = `${this.sp.i}-bed`; if (open && !this.sharp && !this.asked) { this.asked = true; Drawn.image(`beds/${id}.webp`).then((im) => { if (!this.root.parent) return; const [a] = Drawn.split(im, [Beds.d.of[this.sp.i][9], [[0, 0, im.width, Beds.d.of[this.sp.i][9], 0, 0, 1, 1]]]), m = new THREE.Mesh(quad(this.box), inkMat(a.ink, a.pen, this.seed)); m.renderOrder = 21 + this.s * 4; m.material.uniforms.uChalk.value = this.chalk || 0; this.sharp = { m, a, k: 0 }; this.root.add(m); dirty = true; }, () => {}); }
    const q = this.sharp; if (!q) return; q.k = clamp(q.k + (open ? dt : -dt) * 4); if (!open && !q.k) return this.blur(); const u = q.m.material.uniforms, v = this.mats[0].uniforms; u.uInk.value = v.uInk.value; u.uA.value = v.uA.value * q.k;
  }
  blur() { const q = this.sharp; this.asked = false; if (!q) return; this.root.remove(q.m); q.m.geometry.dispose(); q.m.material.dispose(); q.a.ink.dispose(); q.a.pen.dispose(); this.sharp = null; }
  step(dt, t, on, open) {
    const near = 1 - Math.exp(-dt * 4); for (const k of [0, 1]) this.at[k] += (this.slot.p[k] - this.at[k]) * near;
    this.life = clamp(this.life + (this.gone ? -dt * 1.6 : dt * 1.1)); this.ink += (on - this.ink) * (1 - Math.exp(-dt * 2.2));
    this.p.set(this.at[0], this.at[1] - (this.hang || 0), 0); this.root.position.copy(this.p); this.root.scale.setScalar(this.len);
    this.mats[0].uniforms.uInk.value = this.ink; this.mats[0].uniforms.uA.value = ease(0, 1, this.life) * ease(.3, .95, U.uRise.value) * ease(.2, 1, Beds.k); if (!open) { v3.copy(this.p).multiplyScalar(S).add(patch.position).project(camera); this.xy = [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; this.mats[0].uniforms.uA.value *= close ? 1 : Beds.clear(...this.xy); this.root.visible = Math.abs(v3.x) < 1.4 && Math.abs(v3.y) < 1.4; } else this.root.visible = true; this.sharpen(dt, open);
  }
}
