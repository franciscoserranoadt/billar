/* ===================== Render: WebGL, posprocesado (bloom HDR + ACES) y cámara ===================== */
const QUALITY = {
  ultra: { pr: 3, bloom: true, msaa: 4, shadows: 3, map: 2048 },
  alta: { pr: 2, bloom: true, msaa: 4, shadows: 3, map: 2048 },
  media: { pr: 1.5, bloom: true, msaa: 2, shadows: 1, map: 1024 },
  baja: { pr: 1, bloom: false, msaa: 0, shadows: 0, map: 512 }
};
const VS_QUAD = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const Render = {
  init() {
    const canvas = document.getElementById('gl');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    r.outputColorSpace = THREE.SRGBColorSpace;
    Tex.aniso = Math.min(16, r.capabilities.getMaxAnisotropy());
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.02, 80);
    this.pmrem = new THREE.PMREMGenerator(r);
    // posprocesado
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs.add(this.quad);
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: VS_QUAD, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.mPre = mk(`uniform sampler2D t; uniform vec2 px; uniform float th; varying vec2 vUv;
      void main(){ vec3 c = texture2D(t, vUv + vec2(-px.x,-px.y)).rgb + texture2D(t, vUv + vec2(px.x,-px.y)).rgb + texture2D(t, vUv + vec2(-px.x,px.y)).rgb + texture2D(t, vUv + px).rgb;
        c *= 0.25; float b = max(c.r, max(c.g, c.b)); float k = max(b - th, 0.0); k = k * k / (k + 0.5 + 1e-4) ; c *= k / max(b, 1e-4);
        gl_FragColor = vec4(min(c, vec3(60.0)), 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 1 } });
    this.mDown = mk(`uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 a = texture2D(t, vUv).rgb * 4.0;
        a += texture2D(t, vUv + vec2(-px.x,-px.y)).rgb + texture2D(t, vUv + vec2(px.x,-px.y)).rgb + texture2D(t, vUv + vec2(-px.x,px.y)).rgb + texture2D(t, vUv + px).rgb;
        a += 0.5 * (texture2D(t, vUv + vec2(-2.0*px.x,0.0)).rgb + texture2D(t, vUv + vec2(2.0*px.x,0.0)).rgb + texture2D(t, vUv + vec2(0.0,-2.0*px.y)).rgb + texture2D(t, vUv + vec2(0.0,2.0*px.y)).rgb);
        gl_FragColor = vec4(a / 10.0, 1.0); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.mUp = mk(`uniform sampler2D t; uniform sampler2D base; uniform vec2 px; uniform float rad; varying vec2 vUv;
      void main(){ vec2 o = px * rad; vec3 c = texture2D(t, vUv).rgb * 4.0;
        c += 2.0 * (texture2D(t, vUv + vec2(o.x,0.)).rgb + texture2D(t, vUv - vec2(o.x,0.)).rgb + texture2D(t, vUv + vec2(0.,o.y)).rgb + texture2D(t, vUv - vec2(0.,o.y)).rgb);
        c += texture2D(t, vUv + o).rgb + texture2D(t, vUv - o).rgb + texture2D(t, vUv + vec2(o.x,-o.y)).rgb + texture2D(t, vUv + vec2(-o.x,o.y)).rgb;
        gl_FragColor = vec4(c / 16.0 + texture2D(base, vUv).rgb, 1.0); }`, { t: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, rad: { value: 1 } });
    this.mFinal = mk(`uniform sampler2D t; uniform sampler2D bl; uniform float bloom; uniform float expo; uniform float vig; uniform float tm; uniform vec2 res; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + tm) * 43758.5453); }
      void main(){ vec3 c = texture2D(t, vUv).rgb; vec3 b = texture2D(bl, vUv).rgb;
        c = (c + b * bloom) * expo;
        c = aces(c);
        vec2 q = vUv - 0.5; q.x *= res.x / res.y; c *= 1.0 - vig * dot(q, q);
        c = toSRGB(c) + (h(vUv * res) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0); }`, { t: { value: null }, bl: { value: null }, bloom: { value: 0.6 }, expo: { value: 1 }, vig: { value: 0.35 }, tm: { value: 0 }, res: { value: new THREE.Vector2() } });
    this.mCopy = mk(`uniform sampler2D t; uniform float expo; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }`, { t: { value: null }, expo: { value: 1 } });
    this.bloomStrength = 0.5; this.exposure = 1; this.threshold = 1.0;
    this.applyQuality();
    window.addEventListener('resize', () => this.resize());
  },
  applyQuality() {
    const Q = this.Q = QUALITY[Settings.quality] || QUALITY.alta;
    const dpr = window.devicePixelRatio || 1;
    this.pr = Math.min(dpr, Q.pr);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.toneMapping = Q.bloom ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.exposure;
    this.resize();
  },
  resize() {
    const w = window.innerWidth, h = window.innerHeight, r = this.renderer;
    r.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const W = Math.floor(w * this.pr), H = Math.floor(h * this.pr);
    if (this.rt) { this.rt.dispose(); for (const m of this.mips) { m.d.dispose(); m.u.dispose(); } }
    this.rt = null; this.mips = [];
    if (!this.Q.bloom) return;
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: this.Q.msaa, depthBuffer: true });
    let mw = W >> 1, mh = H >> 1;
    for (let i = 0; i < 6 && mw > 4 && mh > 4; i++) {
      const o = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      this.mips.push({ d: new THREE.WebGLRenderTarget(mw, mh, o), u: new THREE.WebGLRenderTarget(mw, mh, o), w: mw, h: mh });
      mw >>= 1; mh >>= 1;
    }
    this.mFinal.uniforms.res.value.set(W, H);
  },
  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.qs, this.qc); },
  render(time) {
    const r = this.renderer;
    if (!this.Q.bloom) { r.toneMappingExposure = this.exposure; r.setRenderTarget(null); r.render(this.scene, this.camera); return; }
    r.setRenderTarget(this.rt); r.render(this.scene, this.camera);
    const M = this.mips;
    this.mPre.uniforms.t.value = this.rt.texture; this.mPre.uniforms.px.value.set(0.5 / this.rt.width, 0.5 / this.rt.height); this.mPre.uniforms.th.value = this.threshold;
    this.pass(this.mPre, M[0].d);
    for (let i = 1; i < M.length; i++) {
      this.mDown.uniforms.t.value = M[i - 1].d.texture; this.mDown.uniforms.px.value.set(1 / M[i - 1].w, 1 / M[i - 1].h);
      this.pass(this.mDown, M[i].d);
    }
    let src = M[M.length - 1].d;
    for (let i = M.length - 2; i >= 0; i--) {
      const U = this.mUp.uniforms; U.t.value = src.texture; U.base.value = M[i].d.texture; U.px.value.set(1 / M[i + 1].w, 1 / M[i + 1].h); U.rad.value = 1;
      this.pass(this.mUp, M[i].u); src = M[i].u;
    }
    const F = this.mFinal.uniforms;
    F.t.value = this.rt.texture; F.bl.value = src.texture; F.bloom.value = this.bloomStrength / M.length * 1.6; F.expo.value = this.exposure; F.tm.value = time % 100;
    this.pass(this.mFinal, null);
  },
  envFrom(envScene) {
    if (this.envRT) this.envRT.dispose();
    this.envRT = this.pmrem.fromScene(envScene, 0.035, 0.1, 60);
    return this.envRT.texture;
  }
};

/* ---------- Cámara ---------- */
const Cam = {
  mode: 'aim', pos: new V3(-3, 1.6, 0), look: new V3(), tPos: new V3(), tLook: new V3(),
  dist: 1.05, height: 0.38, orbit: 0, zoomTop: 1, free: false,
  update(dt, G) {
    const k = 1 - Math.exp(-dt * (this.fast ? 14 : 5));
    const cb = G.phys.balls[0];
    if (this.mode === 'aim') {
      const a = G.aim, dx = Math.cos(a), dz = Math.sin(a);
      const d = this.dist, h = this.height;
      this.tPos.set(cb.x - dx * d, h, cb.z - dz * d);
      this.tLook.set(cb.x + dx * 0.55 * (0.4 + d * 0.6), 0.02, cb.z + dz * 0.55 * (0.4 + d * 0.6));
    } else if (this.mode === 'top') {
      const asp = Render.camera.aspect, fov = Render.camera.fov * DEG;
      const needW = (TL + 0.5) / asp, needH = TW + 0.55;
      const hgt = Math.max(needW, needH) / 2 / Math.tan(fov / 2) * this.zoomTop;
      this.tPos.set(0, hgt, 0.001); this.tLook.set(0, 0, 0);
      if (asp < 1) { this.tPos.set(0.001, (TL + 0.5) / 2 / Math.tan(fov / 2) * this.zoomTop, 0); }
    } else if (this.mode === 'shot') {
      // vista de retransmisión: alto y detrás del tirador
      const side = G.shotSide || -1;
      this.tPos.set(this.lookX * 0.35, 1.75, side * 2.35);
      this.tLook.set(this.lookX * 0.5, -0.12, this.lookZ * 0.3);
    } else if (this.mode === 'menu') {
      const t = performance.now() / 1000 * 0.06;
      this.tPos.set(Math.cos(t) * 3.2, 1.35, Math.sin(t) * 2.4); this.tLook.set(0, -0.1, 0);
    }
    if (this.mode === 'top' && Render.camera.aspect >= 1) Render.camera.up.set(0, 0, -1);
    else if (this.mode === 'top') Render.camera.up.set(1, 0, 0);
    else Render.camera.up.set(0, 1, 0);
    this.pos.lerp(this.tPos, this.snap ? 1 : k); this.look.lerp(this.tLook, this.snap ? 1 : k); this.snap = false;
    Render.camera.position.copy(this.pos); Render.camera.lookAt(this.look);
    // vista cenital: se ocultan lámparas y todo lo que quede por encima
    const top = this.mode === 'top' && this.pos.y > 1.6, C = Render.camera;
    const near = top ? Math.max(0.02, this.pos.y - 1.15) : 0.02;
    if (Math.abs(C.near - near) > 1e-3) { C.near = near; C.updateProjectionMatrix(); }
    if (World.cur && World.cur.lamp) World.cur.lamp.visible = !top;
  },
  orbitX: 0, orbitZ: 0, lookX: 0, lookZ: 0
};
