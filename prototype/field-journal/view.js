/** The view behind the insects: an oak savanna with a stream, engraved once for each season (draw/burin/land.py). It lies in the
 *  meadow as one picture, 26 units back. While it loads, or without a signal, the painted ground and sky are there as before.
 *  To go back to the painted background for good, set `on` to false; to compare the two, open the page with ?background=old. */
const View = {
  on: !/[?&]background=old/.test(location.search),
  W: 3300, H: 1700, HY: 900, X: 1650, BACK: 26, a: 0, veil: .34, tex: {}, busy: {}, lost: {}, cut: 0, last: 0,
  /** What the year looks like: from each day on, the picture named, reached over the days given. */
  YEAR: [[60, 'bare', 16], [108, 'spring', 32], [146, 'summer', 26], [262, 'autumn', 32], [300, 'bare', 24], [338, 'winter', 16], [404, 'bare', 20]],
  /** The two pictures of a day, and how far the second has come. Snow never quite goes in February: it stays in patches. */
  at(d) {
    let k = 0; while (k < this.YEAR.length - 1 && d >= this.YEAR[k + 1][0]) k++;
    const [from, name, days] = this.YEAR[k], was = k ? this.YEAR[k - 1][1] : 'winter', m = clamp((d - from) / days);
    return [was, name, k === this.YEAR.length - 1 ? m * .65 : k ? m : .65 + .35 * m];
  },
  /** Fetches a season's picture; phones keep only the strip they can show, a third of the memory. */
  want(n) {
    if (this.tex[n]) { this.tex[n].used = performance.now(); return this.tex[n]; } if (this.busy[n] || this.lost[n]) return null; const cut = this.cut; this.busy[n] = true;
    Drawn.image(`view/${n}.webp`).then((im) => {
      if (cut !== this.cut) return; let src = im;
      if (cut < this.W) { src = document.createElement('canvas'); src.width = cut; src.height = this.H; src.getContext('2d').drawImage(im, -(this.X - cut / 2), 0); }
      const t = new THREE.Texture(src); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.used = performance.now(); renderer.initTexture(t); this.tex[n] = t;
      const old = Object.keys(this.tex).sort((a, b) => this.tex[a].used - this.tex[b].used); while (old.length > 3) { const o = old.shift(); this.tex[o].dispose(); delete this.tex[o]; }
    }, () => { this.lost[n] = true; }).finally(() => { this.busy[n] = false; dirty = true; });
    return null;
  },
  make() {
    // the upper edge reaches far up: above the drawing the sky is bare paper
    const g = new THREE.PlaneGeometry(1, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) if (p.getY(i) > 0) { p.setY(i, 1.5); u.setY(i, 2); }
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { ...U, uP: { value: null }, uQ: { value: null }, uMix: { value: 0 }, uSoft: { value: .5 }, uVeil: { value: .34 }, uA: { value: 0 }, uFlip: { value: 0 } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D uP,uQ;uniform float uMix,uSoft,uNight,uA,uVeil,uFlip;varying vec2 vU;${NOISE}
void main(){vec2 v=vec2(mix(vU.x,1.-vU.x,uFlip),min(vU.y,1.));vec3 c;
 if(uMix<=0.)c=texture2D(uP,v).rgb;else if(uMix>=1.)c=texture2D(uQ,v).rgb;
 else{float n=.6*vn(v*vec2(60.,46.))+.4*vn(v*vec2(300.,230.));c=mix(texture2D(uP,v).rgb,texture2D(uQ,v).rgb,smoothstep(-uSoft,uSoft,uMix*(1.+2.*uSoft)-uSoft-n));}
 float up=vU.y-${(1 - 900 / 1700).toFixed(4)};c=mix(c,vec3(.972,.950,.902),clamp(uVeil*(.35+smoothstep(-.1,.42,vU.y)),0.,1.));
 if(uNight>0.){vec3 d=c*vec3(.20,.25,.42)+vec3(.02,.03,.07);d+=vec3(.05,.07,.12)*smoothstep(.30,.0,up)*step(0.,up);
  vec2 q=vU*vec2(150.,78.),i=floor(q),f=fract(q)-.5;float h=fract(sin(dot(i,vec2(12.9898,78.233)))*43758.5453);f-=vec2(fract(h*91.7)-.5,fract(h*47.3)-.5)*.7;
  d+=vec3(.75,.80,.92)*step(.90,h)*(1.-smoothstep(.03,.09+.05*fract(h*13.),length(f)))*smoothstep(.10,.34,up);
  c=mix(c,d,uNight);c+=vec3(.30,.13,-.06)*uNight*(1.-uNight)*2.4*exp(-abs(up)*7.);}
 gl_FragColor=vec4(c,uA);}` }));
    this.m.renderOrder = -5; this.m.frustumCulled = false; patch.add(this.m); this.fit(); addEventListener('resize', () => this.fit());
  },
  fit() {
    const w = innerWidth, h = innerHeight, d = this.BACK + R_MEADOW / S, px = 2 * d * Math.tan(FOV * Math.PI / 360) / h, s = Math.max(1 / 3, w / this.W * 1.1, (h / 2 - (w > h ? 130 : 150)) / (this.H - this.HY - 10));
    const cut = Math.min(this.W, Math.ceil((w / s + 300) / 100) * 100); if (cut !== this.cut) { for (const t of Object.values(this.tex)) t.dispose(); this.tex = {}; this.busy = {}; this.cut = cut; this.shown = null; }
    this.m.scale.set(cut * s * px, this.H * s * px, 1); this.m.position.set(0, (this.HY - this.H / 2) * s * px + .02, -this.BACK);
  },
  /** Every frame, after the camera is placed. Returns nothing; hides the painted ground and sky once they are fully covered. */
  step() {
    if (!this.on || !patch.visible) { if (this.m) world.ground.visible = true; return; } if (!this.m) this.make();
    const u = this.m.material.uniforms, now = performance.now(), dt = Math.min(.1, (now - this.last) / 1000), [p, q, k] = this.at(day), P = k < 1 ? this.want(p) : null, Q = k > 0 ? this.want(q) : null; this.last = now;
    if ((P || k >= 1) && (Q || k <= 0)) { u.uP.value = P || Q; u.uQ.value = Q || P; u.uMix.value = k; u.uSoft.value = p === 'winter' || q === 'winter' ? .16 : .5; this.shown = true; }
    else if (P || Q) { u.uP.value = u.uQ.value = P || Q; u.uMix.value = 0; this.shown = true; }                     // one of the two is still coming; and if both are, what is there stays
    const list = !close, to = night > .5 ? (list ? .14 : .08) : list ? .34 : .10, go = (a, b, t) => (Math.abs(b - a) < .004 ? b : a + (b - a) * Math.min(1, dt / t));
    const a = go(this.a, this.shown ? 1 : 0, .25), veil = go(this.veil, to, .3); if (a !== this.a || veil !== this.veil) dirty = true; this.a = a; this.veil = veil; u.uVeil.value = veil;
    const A = a * ease(.5, .92, U.uRise.value); u.uA.value = A; u.uFlip.value = U.uSeed.value > 3 ? 1 : 0; this.m.visible = A > .002; this.m.position.x = .92 * (camera.position.x - patch.position.x) / S;       // it moves along with whoever looks around in winter, a little slower outside.trees.visible = A < .98;
    const all = A > .995; world.ground.visible = !all; if (all) world.sky.visible = false;
    if (this.shown && !this.next) this.next = setTimeout(() => { this.want(this.YEAR[(this.YEAR.findIndex((y) => y[0] > day) + this.YEAR.length) % this.YEAR.length][1]); }, 4000);      // the season to come, for the first scrub
  },
};
