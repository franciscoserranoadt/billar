/* ===================== Escenarios: bar, pub, discoteca, salón y chiringuito ===================== */
const CEIL = FLOOR_Y + 3.05;
const MP = o => new THREE.MeshPhysicalMaterial(o);
const MS = o => new THREE.MeshStandardMaterial(o);
const MB = o => new THREE.MeshBasicMaterial(o);
function add(parent, geo, mat, x, y, z, opt = {}) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  if (opt.ry) m.rotation.y = opt.ry; if (opt.rx) m.rotation.x = opt.rx; if (opt.rz) m.rotation.z = opt.rz;
  if (opt.s) m.scale.setScalar(opt.s);
  m.castShadow = !!opt.cast; m.receiveShadow = opt.recv !== false;
  parent.add(m); return m;
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function room(G, W, D, H, floor, wall, ceil) {
  const f = add(G, new THREE.PlaneGeometry(W, D), floor, 0, FLOOR_Y, 0, { rx: -Math.PI / 2 });
  const walls = [];
  for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, Math.PI, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D]]) {
    walls.push(add(G, new THREE.PlaneGeometry(w, H), Array.isArray(wall) ? wall[walls.length] : wall, x, FLOOR_Y + H / 2, z, { ry }));
  }
  if (ceil) add(G, new THREE.PlaneGeometry(W, D), ceil, 0, FLOOR_Y + H, 0, { rx: Math.PI / 2 });
  return { f, walls };
}
// rótulo de neón: texto que brilla (bloom)
function neonText(text, color, w, h, font) {
  const [c, g] = canvas2d(1024, 256);
  g.font = font || 'bold 150px "Brush Script MT", "Segoe Script", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = '#ffffff'; g.lineWidth = 14; g.strokeStyle = color;
  g.strokeText(text, 512, 130); g.shadowBlur = 0; g.fillText(text, 512, 130);
  const t = Tex.make(c);
  const m = MB({ map: t, transparent: true, color: new THREE.Color(color).multiplyScalar(0.6).add(new THREE.Color(1.6, 1.6, 1.6)), depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  return mesh;
}
function signTex(w, h, draw) { return Tex.sign(w, h, draw); }
// focos sobre la mesa
function tableSpots(G, xs, y, color, intensity, angle) {
  const lights = [];
  for (const x of xs) {
    const s = new THREE.SpotLight(color, intensity, 5, angle || 62 * DEG, 0.75, 2);
    s.position.set(x, y, 0); s.target.position.set(x * 0.9, -0.5, 0);
    G.add(s); G.add(s.target); lights.push(s);
  }
  return lights;
}
function envBox(bg, panels) {
  const S = new THREE.Scene(); S.background = new THREE.Color(bg);
  const room = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 10), MB({ color: bg, side: THREE.BackSide }));
  S.add(room);
  for (const p of panels) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(p.s[0], p.s[1], p.s[2]), MB({ color: new THREE.Color(p.c).multiplyScalar(p.i || 1) }));
    m.position.set(p.p[0], p.p[1], p.p[2]); S.add(m);
  }
  return S;
}
// pantalla de lámpara clásica (cono de metal/vidrio con interior luminoso)
function shade(G, x, y, outerMat, r, h, glowCol) {
  const g = new THREE.Group(); g.position.set(x, y, 0);
  const pts = []; for (let i = 16; i >= 0; i--) { const t = i / 16; pts.push(new THREE.Vector2(0.03 + (r - 0.03) * Math.pow(t, 1.6), h * (1 - t))); }
  const lg = new THREE.LatheGeometry(pts, 48);
  const outer = new THREE.Mesh(lg, outerMat); outer.castShadow = false; g.add(outer);
  const inner = new THREE.Mesh(lg, MB({ color: new THREE.Color(glowCol || 0xfff0d8).multiplyScalar(1.4), side: THREE.BackSide })); inner.scale.setScalar(0.985); g.add(inner);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 20, 14), MB({ color: new THREE.Color(glowCol || 0xfff0d8).multiplyScalar(9) })); bulb.position.y = h * 0.35; g.add(bulb);
  G.add(g); return g;
}
function chain(G, x, y0, y1, mat) { add(G, new THREE.CylinderGeometry(0.004, 0.004, y1 - y0, 6), mat, x, (y0 + y1) / 2, 0, { recv: false }); }
function stool(G, x, z, seatMat, metal) {
  add(G, new THREE.CylinderGeometry(0.18, 0.18, 0.06, 28), seatMat, x, FLOOR_Y + 0.74, z, { cast: true });
  add(G, new THREE.CylinderGeometry(0.025, 0.025, 0.7, 10), metal, x, FLOOR_Y + 0.37, z, { cast: true });
  add(G, new THREE.TorusGeometry(0.14, 0.01, 8, 28), metal, x, FLOOR_Y + 0.28, z, { rx: Math.PI / 2 });
  add(G, new THREE.CylinderGeometry(0.2, 0.22, 0.03, 28), metal, x, FLOOR_Y + 0.015, z);
}
function frame(G, w, h, tex, x, y, z, ry, frameMat) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0;
  add(g, BOX(w + 0.1, h + 0.1, 0.04), frameMat, 0, 0, 0);
  add(g, new THREE.PlaneGeometry(w, h), MS({ map: tex, roughness: 0.6 }), 0, 0, 0.021);
  G.add(g); return g;
}
function painting(seed, mood) {
  const r = rng(seed);
  return signTex(512, 384, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, mood[0]); gr.addColorStop(0.6, mood[1]); gr.addColorStop(1, mood[2]); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = mood[3 + (i % 2)]; g.globalAlpha = 0.08 + r() * 0.2; g.beginPath(); g.ellipse(r() * w, h * 0.45 + r() * h * 0.6, 5 + r() * 40, 2 + r() * 12, r() * 3, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  });
}
function cueRack(G, x, z, ry, woodMat) {
  const g = new THREE.Group(); g.position.set(x, FLOOR_Y, z); g.rotation.y = ry;
  add(g, BOX(0.9, 0.08, 0.12), woodMat, 0, 0.35, 0.06, { cast: true });
  add(g, BOX(0.9, 0.06, 0.12), woodMat, 0, 1.45, 0.06, { cast: true });
  add(g, BOX(0.9, 1.6, 0.02), woodMat, 0, 0.95, 0.0);
  for (let i = 0; i < 6; i++) {
    const c = TableModel.cue(i % 3); c.position.set(-0.36 + i * 0.145, 1.68, 0.07); c.rotation.x = Math.PI / 2 + 0.03; g.add(c);
  }
  G.add(g);
}

const SCENES = {
  /* ---------------- BAR DE BARRIO ---------------- */
  bar: {
    name: 'Bar Paco', sub: 'Bar de barrio', icon: '🍺', ambience: 'bar',
    table: { felt: '#0f6a3a', wood: ['#9a6434', '#4a2812'], cap: 'leather', legs: 'turned' },
    exposure: 1.0, bloom: 0.55, threshold: 1.6,
    build(G) {
      const W = 8.5, D = 7;
      const floor = MP({ map: Tex.tiles('#cdbfa6', '#beae95', 8, { terrazo: true, rep: [W / 4.8, D / 4.8], grout: 'rgba(90,80,70,0.5)' }), roughness: 0.32, clearcoat: 0.35, clearcoatRoughness: 0.2 });
      const azul = MP({ map: Tex.tiles('#f2ede1', '#1e4f9c', 8, { pattern: true, rep: [W / 1.6, 1.3 / 1.6], grout: 'rgba(200,195,185,1)' }), roughness: 0.15, clearcoat: 0.6 });
      const azulD = MP({ map: Tex.tiles('#f2ede1', '#1e4f9c', 8, { pattern: true, rep: [D / 1.6, 1.3 / 1.6], grout: 'rgba(200,195,185,1)' }), roughness: 0.15, clearcoat: 0.6 });
      const paint = MS({ map: Tex.noiseColor('#e7d6b4', 0.08, [3, 2]), roughness: 0.9 });
      const ceil = MS({ color: 0xf0e8d8, roughness: 1 });
      // paredes: arriba pintura, abajo azulejo
      add(G, new THREE.PlaneGeometry(W, D), floor, 0, FLOOR_Y, 0, { rx: -Math.PI / 2 });
      add(G, new THREE.PlaneGeometry(W, D), ceil, 0, CEIL, 0, { rx: Math.PI / 2 });
      for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, Math.PI, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D]]) {
        add(G, new THREE.PlaneGeometry(w, 1.3), w === W ? azul : azulD, x, FLOOR_Y + 0.65, z, { ry });
        add(G, new THREE.PlaneGeometry(w, 1.75), paint, x, FLOOR_Y + 1.3 + 0.875, z, { ry });
        const cx = x - Math.sin(ry) * 0.012, cz = z + Math.cos(ry) * 0.012;
        add(G, BOX(w, 0.05, 0.02), MP({ color: 0x173a78, roughness: 0.2, clearcoat: 1 }), cx, FLOOR_Y + 1.3, cz, { ry });
      }
      // barra
      const bz = -D / 2 + 0.75;
      const wood = MP({ map: Tex.wood('#7a4a24', '#3a1d0c', { rep: [2, 1] }), roughness: 0.4, clearcoat: 0.7 });
      const steel = MP({ color: 0xcfd2d6, metalness: 1, roughness: 0.18 });
      add(G, BOX(4.6, 1.05, 0.55), wood, -0.6, FLOOR_Y + 0.525, bz, { cast: true });
      add(G, BOX(4.75, 0.05, 0.72), MP({ map: Tex.marble('#e9e4da', '#6b6358', [2, 1]), roughness: 0.15, clearcoat: 0.8 }), -0.6, FLOOR_Y + 1.075, bz + 0.05, { cast: true });
      add(G, BOX(4.6, 0.04, 0.04), steel, -0.6, FLOOR_Y + 0.2, bz + 0.32);
      // grifo de cerveza
      for (const tx of [-1.6, -1.35]) {
        add(G, new THREE.CylinderGeometry(0.035, 0.04, 0.32, 20), steel, tx, FLOOR_Y + 1.26, bz - 0.05, { cast: true });
        add(G, new THREE.CylinderGeometry(0.012, 0.012, 0.14, 10), steel, tx, FLOOR_Y + 1.38, bz + 0.03, { rx: Math.PI / 2 });
        add(G, new THREE.CylinderGeometry(0.014, 0.018, 0.2, 10), MP({ color: 0x111111, roughness: 0.4 }), tx, FLOOR_Y + 1.52, bz - 0.05);
      }
      // cañas en la barra
      const glass = MP({ color: 0xffffff, transmission: 1, roughness: 0.05, thickness: 0.01, ior: 1.5 });
      const beer = MP({ color: 0xe0a020, roughness: 0.2, transmission: 0.6, thickness: 0.05, emissive: 0x3a2200, emissiveIntensity: 0.3 });
      for (const [gx, gz] of [[-2.2, bz + 0.15], [0.2, bz + 0.2], [0.35, bz + 0.12], [1.1, bz + 0.2]]) {
        add(G, new THREE.CylinderGeometry(0.032, 0.026, 0.14, 20), glass, gx, FLOOR_Y + 1.17, gz);
        add(G, new THREE.CylinderGeometry(0.03, 0.024, 0.1, 20), beer, gx, FLOOR_Y + 1.15, gz);
        add(G, new THREE.CylinderGeometry(0.031, 0.03, 0.025, 20), MS({ color: 0xfaf4e8, roughness: 1 }), gx, FLOOR_Y + 1.215, gz);
      }
      // estanterías con botellas
      add(G, new THREE.PlaneGeometry(4.4, 1.15), MS({ map: Tex.bottles([2, 1]), roughness: 0.4, emissive: 0x222222, emissiveMap: null }), -0.6, FLOOR_Y + 1.9, -D / 2 + 0.03);
      add(G, new THREE.PlaneGeometry(4.6, 0.25), MB({ color: 0xffdca0 }), -0.6, FLOOR_Y + 2.62, -D / 2 + 0.02);
      for (let i = 0; i < 8; i++) stool(G, -2.5 + i * 0.6, bz + 0.75, MP({ color: 0x8a1a14, roughness: 0.45, clearcoat: 0.5 }), steel);
      // rótulo de neón
      const neon = neonText('Bar Paco', '#ff3355', 1.6, 0.4); neon.position.set(-0.6, FLOOR_Y + 2.78, -D / 2 + 0.05); G.add(neon);
      // pizarra
      const piz = signTex(512, 640, (g, w, h) => {
        g.fillStyle = '#1b231f'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center';
        g.font = 'bold 54px "Comic Sans MS", cursive'; g.fillText('MENÚ DEL DÍA', w / 2, 80);
        g.font = '38px "Comic Sans MS", cursive'; g.fillStyle = '#ffe9a0'; g.fillText('11,50 €', w / 2, 135);
        g.fillStyle = '#fff'; g.font = '34px "Comic Sans MS", cursive';
        ['Caña ......... 1,50 €', 'Tercio ....... 2,20 €', 'Café ......... 1,30 €', 'Bocata calamares 4 €', 'Tortilla ..... 2,50 €', 'Torreznos .... 3,00 €'].forEach((s, i) => g.fillText(s, w / 2, 220 + i * 62));
        g.strokeStyle = '#7a4a24'; g.lineWidth = 26; g.strokeRect(0, 0, w, h);
      });
      add(G, new THREE.PlaneGeometry(0.75, 0.94), MS({ map: piz, roughness: 0.95 }), W / 2 - 0.02, FLOOR_Y + 1.85, -1.2, { ry: -Math.PI / 2 });
      // tele con el fútbol
      const [tc, tg] = canvas2d(512, 288); this.tv = { c: tc, g: tg, tex: Tex.make(tc), t: 0 };
      const tvm = MB({ map: this.tv.tex, color: new THREE.Color(1.3, 1.3, 1.3) });
      add(G, BOX(1.12, 0.66, 0.06), MP({ color: 0x0a0a0a, roughness: 0.3, clearcoat: 1 }), -W / 2 + 0.06, FLOOR_Y + 2.25, 1.6, { ry: Math.PI / 2 });
      add(G, new THREE.PlaneGeometry(1.06, 0.6), tvm, -W / 2 + 0.095, FLOOR_Y + 2.25, 1.6, { ry: Math.PI / 2 });
      // tragaperras
      const [sc, sg] = canvas2d(256, 512); this.slot = { c: sc, g: sg, tex: Tex.make(sc), t: 0 };
      add(G, BOX(0.62, 1.75, 0.5), MP({ color: 0x9a0d1a, roughness: 0.3, clearcoat: 1 }), W / 2 - 0.4, FLOOR_Y + 0.875, 2.3, { ry: -Math.PI / 2, cast: true });
      add(G, new THREE.PlaneGeometry(0.5, 1.0), MB({ map: this.slot.tex, color: new THREE.Color(1.6, 1.6, 1.6) }), W / 2 - 0.66, FLOOR_Y + 1.15, 2.3, { ry: -Math.PI / 2 });
      // mesas y sillas al fondo
      for (const [x, z] of [[2.6, 2.6], [-2.8, 2.6]]) {
        add(G, new THREE.CylinderGeometry(0.4, 0.4, 0.03, 32), MP({ map: Tex.marble('#ece6dc', '#857a6e', [1, 1]), roughness: 0.2, clearcoat: 0.7 }), x, FLOOR_Y + 0.75, z, { cast: true });
        add(G, new THREE.CylinderGeometry(0.03, 0.03, 0.74, 10), steel, x, FLOOR_Y + 0.37, z);
        add(G, new THREE.CylinderGeometry(0.25, 0.25, 0.02, 24), steel, x, FLOOR_Y + 0.01, z);
      }
      // lámpara de billar: campana larga verde con 3 bombillas
      const L = this.lamp = new THREE.Group(); G.add(L);
      const lampM = MP({ color: 0x0d3a22, metalness: 0.6, roughness: 0.35, clearcoat: 0.8 });
      const brass = MP({ color: 0xc9a04a, metalness: 1, roughness: 0.25 });
      add(L, BOX(1.9, 0.04, 0.05), brass, 0, 1.18, 0);
      for (const x of [-0.75, 0, 0.75]) { shade(L, x, 0.98, lampM, 0.21, 0.2, 0xfff1d6); chain(L, x, 1.18, 1.2, brass); }
      chain(L, -0.6, 1.18, CEIL, brass); chain(L, 0.6, 1.18, CEIL, brass);
      G.add(new THREE.HemisphereLight(0xfff2dc, 0x5a4a38, 0.55));
      // fluorescente de la barra
      add(G, BOX(1.4, 0.04, 0.08), MB({ color: new THREE.Color(3, 3, 2.8) }), -0.6, CEIL - 0.03, bz + 0.6);
      const fl = new THREE.PointLight(0xfff4e8, 6, 7, 2); fl.position.set(-0.6, CEIL - 0.3, bz + 0.6); G.add(fl);
      const fl2 = new THREE.PointLight(0xffe2b8, 4, 6, 2); fl2.position.set(2.5, CEIL - 0.3, 2.4); G.add(fl2);
      this.lights = tableSpots(G, [-0.75, 0, 0.75], 0.9, 0xfff0d6, 4.2);
      this.env = envBox('#6b5a44', [{ p: [0, 2.2, 0], s: [2, 0.1, 0.5], c: '#fff0d6', i: 6 }, { p: [-0.6, 2.9, -2.5], s: [1.4, 0.05, 0.1], c: '#ffffff', i: 5 }, { p: [0, 0, -4.9], s: [8, 1.3, 0.1], c: '#c8cfe0', i: 0.9 }, { p: [0, -2.5, 0], s: [8, 0.1, 8], c: '#a89a85', i: 0.8 }, { p: [-1, 1.9, -4.8], s: [3, 0.4, 0.1], c: '#ff3355', i: 2 }]);
    },
    update(t, dt) {
      const T = this.tv; T.t += dt;
      if (T.t > 0.1) {
        T.t = 0; const g = T.g, w = 512, h = 288, tt = t * 0.25;
        for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f8a3a' : '#2a7f34'; g.fillRect(i * w / 8, 0, w / 8 + 1, h); }
        g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 3; g.strokeRect(10, 20, w - 20, h - 40); g.beginPath(); g.moveTo(w / 2, 20); g.lineTo(w / 2, h - 20); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 40, 0, TAU); g.stroke();
        for (let i = 0; i < 11; i++) { g.fillStyle = '#e33'; g.beginPath(); g.arc(w / 2 + Math.sin(tt + i * 1.7) * 200, h / 2 + Math.cos(tt * 1.3 + i) * 90, 5, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w / 2 + Math.cos(tt * 1.1 + i * 2.1) * 200, h / 2 + Math.sin(tt * 0.9 + i * 1.3) * 90, 5, 0, TAU); g.fill(); }
        g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2 + Math.sin(tt * 2.3) * 180, h / 2 + Math.sin(tt * 3.1) * 80, 3, 0, TAU); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(14, 24, 120, 26); g.fillStyle = '#fff'; g.font = 'bold 18px Arial'; g.fillText('MAD 1 - 1 BAR', 20, 43);
        T.tex.needsUpdate = true;
      }
      const S = this.slot; S.t += dt;
      if (S.t > 0.25) {
        S.t = 0; const g = S.g;
        g.fillStyle = '#1a0610'; g.fillRect(0, 0, 256, 512);
        g.fillStyle = '#ffd23a'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('SUPER', 128, 60); g.fillText('FRUTAS', 128, 104);
        const sym = ['🍒', '🍋', '🔔', '7', '🍉', '⭐'];
        g.fillStyle = '#fff'; g.fillRect(20, 150, 216, 110);
        g.font = '58px Arial'; g.fillStyle = '#c00';
        for (let i = 0; i < 3; i++) g.fillText(sym[(Math.floor(t * 3) + i * 2) % 6], 56 + i * 72, 228);
        for (let i = 0; i < 14; i++) { g.fillStyle = (i + Math.floor(t * 4)) % 2 ? '#ffeb5a' : '#ff3a6a'; g.beginPath(); g.arc(18 + i * 17, 300, 7, 0, TAU); g.fill(); g.beginPath(); g.arc(18 + i * 17, 490, 7, 0, TAU); g.fill(); }
        g.fillStyle = '#39ff8a'; g.font = 'bold 30px Arial'; g.fillText('CRÉDITO 20', 128, 370); g.fillStyle = '#ffd23a'; g.fillText('PREMIO 500', 128, 420);
        S.tex.needsUpdate = true;
      }
    }
  },
  /* ---------------- PUB IRLANDÉS ---------------- */
  pub: {
    name: 'The Clover', sub: 'Pub irlandés', icon: '☘️', ambience: 'pub',
    table: { felt: '#6b1322', wood: ['#6e2c18', '#250b05'], cap: 'brass', legs: 'turned' },
    exposure: 1.05, bloom: 0.6, threshold: 1.6,
    build(G) {
      const W = 8, D = 6.8;
      const planks = MP({ map: Tex.planks('#6a4426', '#2a170b', [W / 2.2, D / 2.2]), roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 });
      const brick = MS({ map: Tex.bricks([W / 2.2, 1.9 / 2.2]), roughness: 0.92 });
      const brickD = MS({ map: Tex.bricks([D / 2.2, 1.9 / 2.2]), roughness: 0.92 });
      const panel = MP({ map: Tex.wood('#4a2412', '#1a0904', { rep: [4, 1], rings: 30 }), roughness: 0.45, clearcoat: 0.6 });
      add(G, new THREE.PlaneGeometry(W, D), planks, 0, FLOOR_Y, 0, { rx: -Math.PI / 2 });
      add(G, new THREE.PlaneGeometry(W, D), MS({ map: Tex.planks('#3a2212', '#1a0c05', [3, 3]), roughness: 0.8 }), 0, CEIL, 0, { rx: Math.PI / 2 });
      for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, Math.PI, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D]]) {
        add(G, new THREE.PlaneGeometry(w, 1.15), panel, x, FLOOR_Y + 0.575, z, { ry });
        add(G, new THREE.PlaneGeometry(w, 1.9), w === W ? brick : brickD, x, FLOOR_Y + 1.15 + 0.95, z, { ry });
        add(G, BOX(w, 0.07, 0.06), panel, x - Math.sin(ry) * 0.03, FLOOR_Y + 1.15, z + Math.cos(ry) * 0.03, { ry });
      }
      for (let i = -3; i <= 3; i++) add(G, BOX(0.16, 0.18, D), panel, i * 1.2, CEIL - 0.09, 0, { cast: true });
      // diana
      const dart = signTex(512, 512, (g, w) => {
        const c = w / 2; const ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill(); };
        ring(250, '#111'); for (let i = 0; i < 20; i++) { const a0 = (i - 0.5) / 20 * TAU, a1 = (i + 0.5) / 20 * TAU;
          for (const [r0, r1, col] of [[180, 196, i % 2 ? '#c8102e' : '#0b7a3c'], [118, 180, i % 2 ? '#111' : '#efe2c0'], [104, 118, i % 2 ? '#c8102e' : '#0b7a3c'], [20, 104, i % 2 ? '#111' : '#efe2c0']]) { g.fillStyle = col; g.beginPath(); g.arc(c, c, r1, a0, a1); g.arc(c, c, r0, a1, a0, true); g.fill(); } }
        ring(20, '#0b7a3c'); ring(9, '#c8102e');
        g.fillStyle = '#ddd'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
        [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5].forEach((n, i) => { const a = i / 20 * TAU - Math.PI / 2; g.fillText(n, c + Math.cos(a) * 222, c + Math.sin(a) * 222); });
      });
      add(G, new THREE.CylinderGeometry(0.23, 0.23, 0.04, 48), MS({ color: 0x111111 }), -W / 2 + 0.03, FLOOR_Y + 1.73, -1.4, { rz: Math.PI / 2 });
      add(G, new THREE.CircleGeometry(0.225, 48), MS({ map: dart, roughness: 0.9 }), -W / 2 + 0.052, FLOOR_Y + 1.73, -1.4, { ry: Math.PI / 2 });
      // barra con grifos de latón
      const brass = MP({ color: 0xc9a04a, metalness: 1, roughness: 0.22 });
      add(G, BOX(0.6, 1.08, 3.6), panel, W / 2 - 0.75, FLOOR_Y + 0.54, -0.6, { cast: true });
      add(G, BOX(0.75, 0.06, 3.75), MP({ map: Tex.wood('#5a2a14', '#1e0a04', { rep: [1, 3] }), roughness: 0.25, clearcoat: 1 }), W / 2 - 0.72, FLOOR_Y + 1.1, -0.6, { cast: true });
      for (let i = 0; i < 4; i++) {
        add(G, new THREE.CylinderGeometry(0.03, 0.035, 0.36, 16), brass, W / 2 - 0.85, FLOOR_Y + 1.3, -1.4 + i * 0.3, { cast: true });
        add(G, BOX(0.03, 0.12, 0.05), MP({ color: [0x111111, 0x0b5a2a, 0x7a1a10, 0xd8c070][i], roughness: 0.3, clearcoat: 1 }), W / 2 - 0.85, FLOOR_Y + 1.55, -1.4 + i * 0.3);
      }
      add(G, new THREE.PlaneGeometry(3.6, 1.1), MS({ map: Tex.bottles([2, 1]), roughness: 0.4 }), W / 2 - 0.03, FLOOR_Y + 1.85, -0.6, { ry: -Math.PI / 2 });
      // reservados de cuero
      const leather = MP({ color: 0x5a0f12, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.3 });
      for (const x of [-2.4, 0, 2.2]) {
        add(G, BOX(1.5, 0.45, 0.55), leather, x, FLOOR_Y + 0.225, D / 2 - 0.35, { cast: true });
        add(G, BOX(1.5, 0.75, 0.15), leather, x, FLOOR_Y + 0.75, D / 2 - 0.08, { cast: true });
        add(G, BOX(1.1, 0.05, 0.6), panel, x, FLOOR_Y + 0.74, D / 2 - 1.0, { cast: true });
        add(G, BOX(0.08, 0.72, 0.08), panel, x, FLOOR_Y + 0.36, D / 2 - 1.0);
      }
      // apliques de pared
      for (const [x, z, ry] of [[-2.4, D / 2 - 0.05, Math.PI], [0, D / 2 - 0.05, Math.PI], [2.2, D / 2 - 0.05, Math.PI], [-1.5, -D / 2 + 0.05, 0], [1.5, -D / 2 + 0.05, 0]]) {
        add(G, new THREE.SphereGeometry(0.07, 16, 12), MB({ color: new THREE.Color(5, 3.4, 1.6) }), x, FLOOR_Y + 1.75, z + (ry ? -0.08 : 0.08));
        if (x === 0 || x === -1.5) { const pl = new THREE.PointLight(0xffb060, 3.5, 6, 2); pl.position.set(x, FLOOR_Y + 1.75, z + (ry ? -0.25 : 0.25)); G.add(pl); }
      }
      const neon = neonText('The Clover', '#22ff77', 1.9, 0.48); neon.position.set(0, FLOOR_Y + 2.45, -D / 2 + 0.05); G.add(neon);
      frame(G, 0.7, 0.5, painting(3, ['#7a8aa0', '#4a6a3a', '#2a3a1a', '#c8b070', '#3a2a1a']), -2.2, FLOOR_Y + 2.05, -D / 2 + 0.05, 0, brass);
      frame(G, 0.7, 0.5, painting(9, ['#a0b0c0', '#5a7a5a', '#203018', '#e0d090', '#101010']), 2.2, FLOOR_Y + 2.05, -D / 2 + 0.05, 0, brass);
      // lámpara: 3 tulipas de vidrio verde con barra de latón
      const L = this.lamp = new THREE.Group(); G.add(L);
      const greenGlass = MP({ color: 0x0d6a3a, roughness: 0.15, metalness: 0.1, clearcoat: 1, transmission: 0.25, thickness: 0.004, emissive: 0x0a5a2a, emissiveIntensity: 0.35 });
      add(L, BOX(1.85, 0.035, 0.035), brass, 0, 1.15, 0);
      for (const x of [-0.72, 0, 0.72]) { shade(L, x, 0.97, greenGlass, 0.19, 0.17, 0xffe2b0); chain(L, x, 1.14, 1.16, brass); }
      chain(L, -0.5, 1.15, CEIL - 0.18, brass); chain(L, 0.5, 1.15, CEIL - 0.18, brass);
      G.add(new THREE.HemisphereLight(0xffd7a0, 0x2a1a10, 0.35));
      this.lights = tableSpots(G, [-0.72, 0, 0.72], 0.9, 0xffe6c0, 4.0);
      this.env = envBox('#2a1a10', [{ p: [0, 2.2, 0], s: [2, 0.1, 0.5], c: '#ffe2b0', i: 6 }, { p: [0, 1, -3.4], s: [8, 1.9, 0.1], c: '#5a2c1c', i: 0.8 }, { p: [0, 0.5, -3.3], s: [2, 0.5, 0.1], c: '#22ff77', i: 2 }, { p: [3.9, 1, 0], s: [0.1, 1, 3], c: '#ffb060', i: 1.5 }]);
    }
  },
  /* ---------------- DISCOTECA ---------------- */
  disco: {
    name: 'Neón Club', sub: 'Discoteca', icon: '🪩', ambience: 'disco',
    table: {
      felt: '#3a1e78', wood: ['#151518', '#050506'], cap: 'neon', legs: 'block', body: 'black', led: '#ff2bd6', diamondGlow: '#46f0ff',
      woodMat: () => MP({ color: 0x0a0a0d, roughness: 0.2, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 })
    },
    exposure: 1.0, bloom: 1.25, threshold: 0.9,
    build(G) {
      const W = 11, D = 9;
      G.userData.fog = new THREE.FogExp2(0x0a0414, 0.06);
      const floor = MP({ color: 0x07070a, roughness: 0.07, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02 });
      const wall = MS({ color: 0x0b0a12, roughness: 0.85 });
      room(G, W, D, 3.6, floor, wall, MS({ color: 0x050508, roughness: 1 }));
      // tubos de neón en las paredes
      this.neons = [];
      const cols = ['#ff2bd6', '#2bf0ff', '#8a3bff', '#ffea2b'];
      const tube = (x1, y1, z1, x2, y2, z2, col) => {
        const a = new V3(x1, y1, z1), b = new V3(x2, y2, z2), len = a.distanceTo(b);
        const m = MB({ color: new THREE.Color(col).multiplyScalar(5) });
        const t = add(G, new THREE.CylinderGeometry(0.012, 0.012, len, 8), m, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2, { recv: false });
        t.lookAt(b); t.rotateX(Math.PI / 2); this.neons.push({ m, col: new THREE.Color(col) });
      };
      for (let i = 0; i < 3; i++) { tube(-W / 2 + 0.03, FLOOR_Y + 0.6 + i * 0.12, -D / 2, -W / 2 + 0.03, FLOOR_Y + 0.6 + i * 0.12, D / 2, cols[i]); tube(W / 2 - 0.03, FLOOR_Y + 0.6 + i * 0.12, -D / 2, W / 2 - 0.03, FLOOR_Y + 0.6 + i * 0.12, D / 2, cols[i]); }
      for (let k = 0; k < 9; k++) { const x0 = -W / 2 + 0.5 + k * 1.2; tube(x0, FLOOR_Y + 1.4, D / 2 - 0.03, x0 + 0.6, FLOOR_Y + 2.4, D / 2 - 0.03, cols[k % 4]); tube(x0 + 0.6, FLOOR_Y + 2.4, D / 2 - 0.03, x0 + 1.2, FLOOR_Y + 1.4, D / 2 - 0.03, cols[(k + 1) % 4]); }
      // pantalla LED detrás de la cabina
      const [lc, lg] = canvas2d(512, 256); this.led = { c: lc, g: lg, tex: Tex.make(lc), t: 0 };
      add(G, new THREE.PlaneGeometry(5, 2.2), MB({ map: this.led.tex, color: new THREE.Color(2.2, 2.2, 2.2) }), 0, FLOOR_Y + 1.9, -D / 2 + 0.02);
      // cabina del DJ
      add(G, BOX(2.6, 1.1, 0.9), MP({ color: 0x111116, roughness: 0.25, clearcoat: 1, metalness: 0.4 }), 0, FLOOR_Y + 0.55, -D / 2 + 1.0, { cast: true });
      add(G, BOX(2.62, 0.04, 0.92), MB({ color: new THREE.Color('#2bf0ff').multiplyScalar(4) }), 0, FLOOR_Y + 0.3, -D / 2 + 1.0);
      for (const x of [-0.7, 0.7]) { add(G, new THREE.CylinderGeometry(0.17, 0.17, 0.03, 32), MP({ color: 0x222226, metalness: 0.8, roughness: 0.3 }), x, FLOOR_Y + 1.13, -D / 2 + 1.0); add(G, new THREE.CylinderGeometry(0.16, 0.16, 0.01, 32), MS({ color: 0x050505, roughness: 0.4 }), x, FLOOR_Y + 1.15, -D / 2 + 1.0); }
      const neon = neonText('PIRU CLUB', '#ff2bd6', 2.4, 0.6, 'bold 140px "Arial Black", Arial'); neon.position.set(0, FLOOR_Y + 3.25, -D / 2 + 0.06); G.add(neon);
      // bola de espejos
      const mb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 3), MP({ color: 0xffffff, metalness: 1, roughness: 0.05, flatShading: true }));
      mb.position.set(0, FLOOR_Y + 3.0, 1.8); G.add(mb); this.mirror = mb;
      // destellos
      const N = 260, pos = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) { const th = Math.random() * TAU, ph = Math.acos(Math.random() * 1.6 - 1); pos[i * 3] = Math.cos(th) * Math.sin(ph) * 4.5; pos[i * 3 + 1] = Math.cos(ph) * 1.6; pos[i * 3 + 2] = Math.sin(th) * Math.sin(ph) * 3.8; }
      const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      this.sparks = new THREE.Points(pg, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.6, 1.8), size: 0.022, map: Tex.radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)', 64), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.sparks.position.set(0, FLOOR_Y + 1.6, 0.6); G.add(this.sparks);
      // cabezas móviles (focos de color)
      this.movers = [];
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 2.2, s = new THREE.SpotLight(0xff2bd6, 30, 9, 13 * DEG, 0.5, 1.6);
        s.position.set(x, CEIL - 0.4 + 0.6, -2.5); G.add(s); G.add(s.target);
        add(G, BOX(0.18, 0.22, 0.18), MP({ color: 0x111111, metalness: 0.6, roughness: 0.4 }), x, CEIL + 0.05, -2.5);
        const beam = new THREE.Mesh(new THREE.ConeGeometry(0.28, 4, 24, 1, true), MB({ color: 0xff2bd6, transparent: true, opacity: 0.022, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        beam.geometry.translate(0, -2, 0); beam.position.copy(s.position); G.add(beam);
        this.movers.push({ s, beam, ph: i * 1.3 });
      }
      // láseres
      this.lasers = [];
      for (let i = 0; i < 6; i++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 9, 6), MB({ color: new THREE.Color(0.2, 4, 0.6), transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
        l.geometry.translate(0, 4.5, 0); l.position.set(0, FLOOR_Y + 1.15, -D / 2 + 1.0); G.add(l); this.lasers.push(l);
      }
      // sofás
      const vinyl = MP({ color: 0x2a0a3a, roughness: 0.3, clearcoat: 0.8 });
      for (const z of [-1.6, 1.6]) { add(G, BOX(0.7, 0.42, 2.2), vinyl, W / 2 - 0.45, FLOOR_Y + 0.21, z, { cast: true }); add(G, BOX(0.2, 0.8, 2.2), vinyl, W / 2 - 0.12, FLOOR_Y + 0.6, z); }
      // lámpara LED moderna
      const L = this.lamp = new THREE.Group(); G.add(L);
      const frameM = MP({ color: 0x111114, metalness: 0.8, roughness: 0.3 });
      add(L, BOX(2.2, 0.05, 0.42), frameM, 0, 1.0, 0, { cast: false });
      add(L, BOX(2.12, 0.005, 0.36), MB({ color: new THREE.Color(5, 5.3, 6) }), 0, 0.973, 0);
      add(L, BOX(2.24, 0.012, 0.46), MB({ color: new THREE.Color('#ff2bd6').multiplyScalar(4) }), 0, 1.03, 0);
      chain(L, -0.9, 1.0, CEIL + 0.5, frameM); chain(L, 0.9, 1.0, CEIL + 0.5, frameM);
      G.add(new THREE.HemisphereLight(0x5a2a8a, 0x100818, 0.35));
      this.lights = tableSpots(G, [-0.7, 0, 0.7], 0.95, 0xeef2ff, 4.2, 58 * DEG);
      this.env = envBox('#07040c', [{ p: [0, 2.2, 0], s: [2.2, 0.05, 0.4], c: '#eef2ff', i: 8 }, { p: [-5.4, 0, 0], s: [0.1, 0.4, 9], c: '#ff2bd6', i: 4 }, { p: [5.4, 0, 0], s: [0.1, 0.4, 9], c: '#2bf0ff', i: 4 }, { p: [0, 1.5, -4.4], s: [5, 2.2, 0.1], c: '#8a3bff', i: 1.6 }, { p: [0, 1, 4.4], s: [9, 1, 0.1], c: '#ff2bd6', i: 1.5 }]);
    },
    update(t, dt) {
      const beat = (t * 124 / 60) % 1, pulse = Math.exp(-beat * 6);
      this.mirror.rotation.y = t * 0.4; this.sparks.rotation.y = -t * 0.4;
      this.movers.forEach((m, i) => {
        const a = t * 0.6 + m.ph, tx = Math.sin(a) * 3.5, tz = Math.cos(a * 0.8) * 2.5;
        m.s.target.position.set(tx, FLOOR_Y, tz);
        const col = new THREE.Color().setHSL(((t * 0.05 + i * 0.25) % 1), 1, 0.55);
        m.s.color.copy(col); m.beam.material.color.copy(col);
        m.beam.lookAt(tx, FLOOR_Y, tz); m.beam.rotateX(-Math.PI / 2);
        m.s.intensity = 18 + pulse * 20;
      });
      this.lasers.forEach((l, i) => { l.rotation.set(1.15 + Math.sin(t * 0.9 + i) * 0.3, 0, (i - 2.5) * 0.18 + Math.sin(t * 1.3 + i * 0.7) * 0.3); l.visible = Math.floor(t * 2) % 4 !== 0; });
      for (const n of this.neons) n.m.color.copy(n.col).multiplyScalar(3.5 + pulse * 2.5);
      const L = this.led; L.t += dt;
      if (L.t > 0.06) {
        L.t = 0; const g = L.g, w = 512, h = 256;
        g.fillStyle = '#05010a'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 32; i++) {
          const v = (0.25 + 0.75 * Math.abs(Math.sin(t * 2.1 + i * 0.6) * Math.sin(t * 0.7 + i * 0.23))) * (0.6 + pulse * 0.4);
          const bh = v * h * 0.85;
          for (let y = 0; y < bh; y += 8) { g.fillStyle = `hsl(${(i * 9 + t * 40 + y * 0.5) % 360},100%,60%)`; g.fillRect(i * 16 + 2, h - y - 8, 12, 6); }
        }
        L.tex.needsUpdate = true;
      }
    }
  },
  /* ---------------- SALÓN CLÁSICO ---------------- */
  salon: {
    name: 'Salón Imperial', sub: 'Club de billar clásico', icon: '🎩', ambience: 'salon',
    table: { felt: '#1b5aa6', wood: ['#5e2617', '#1e0804'], cap: 'chrome', legs: 'turned' },
    exposure: 1.0, bloom: 0.5, threshold: 1.6,
    build(G) {
      const W = 9, D = 7.5;
      const parquet = MP({ map: Tex.planks('#a8743c', '#6a4220', [W / 1.6, D / 1.6]), roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.12 });
      add(G, new THREE.PlaneGeometry(W, D), parquet, 0, FLOOR_Y, 0, { rx: -Math.PI / 2 });
      // alfombra persa
      const rug = signTex(1024, 640, (g, w, h) => {
        g.fillStyle = '#5a0f14'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#d8b46a'; g.lineWidth = 14; g.strokeRect(30, 30, w - 60, h - 60); g.strokeStyle = '#0e2440'; g.lineWidth = 36; g.strokeRect(70, 70, w - 140, h - 140);
        for (let y = 120; y < h - 100; y += 60) for (let x = 120; x < w - 100; x += 60) { g.fillStyle = (x + y) % 120 ? '#8a1a1e' : '#c89a50'; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 18, y); g.lineTo(x, y + 18); g.lineTo(x - 18, y); g.fill(); }
        g.fillStyle = '#c89a50'; g.beginPath(); g.ellipse(w / 2, h / 2, 160, 100, 0, 0, TAU); g.fill(); g.fillStyle = '#0e2440'; g.beginPath(); g.ellipse(w / 2, h / 2, 120, 70, 0, 0, TAU); g.fill();
        const img = g.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 30; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(img, 0, 0);
      });
      add(G, new THREE.PlaneGeometry(5.2, 3.6), MP({ map: rug, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x804040) }), 0, FLOOR_Y + 0.004, 0, { rx: -Math.PI / 2 });
      const damask = MS({ map: Tex.tiles('#123a2a', '#1c4a36', 6, { pattern: true, rep: [W / 1.4, 2 / 1.4], grout: 'rgba(0,0,0,0)' }), roughness: 0.75 });
      const damaskD = MS({ map: Tex.tiles('#123a2a', '#1c4a36', 6, { pattern: true, rep: [D / 1.4, 2 / 1.4], grout: 'rgba(0,0,0,0)' }), roughness: 0.75 });
      const pan = MP({ map: Tex.wood('#6a2e18', '#2a0c05', { rep: [5, 1], rings: 26 }), roughness: 0.35, clearcoat: 0.9 });
      const gold = MP({ color: 0xd4a84a, metalness: 1, roughness: 0.25 });
      add(G, new THREE.PlaneGeometry(W, D), MS({ color: 0xe8e0cc, roughness: 1 }), 0, CEIL, 0, { rx: Math.PI / 2 });
      for (const [x, z, ry, w] of [[0, -D / 2, 0, W], [0, D / 2, Math.PI, W], [-W / 2, 0, Math.PI / 2, D], [W / 2, 0, -Math.PI / 2, D]]) {
        add(G, new THREE.PlaneGeometry(w, 1.05), pan, x, FLOOR_Y + 0.525, z, { ry });
        add(G, new THREE.PlaneGeometry(w, 2.0), w === W ? damask : damaskD, x, FLOOR_Y + 1.05 + 1.0, z, { ry });
        add(G, BOX(w, 0.08, 0.06), pan, x - Math.sin(ry) * 0.03, FLOOR_Y + 1.05, z + Math.cos(ry) * 0.03, { ry });
        add(G, BOX(w, 0.14, 0.1), MS({ color: 0xe8e0cc, roughness: 0.6 }), x - Math.sin(ry) * 0.05, CEIL - 0.07, z + Math.cos(ry) * 0.05, { ry });
      }
      frame(G, 1.2, 0.85, painting(21, ['#e8c890', '#a06a3a', '#3a2010', '#fff0c0', '#5a3a20']), -1.6, FLOOR_Y + 1.95, -D / 2 + 0.05, 0, gold);
      frame(G, 1.2, 0.85, painting(42, ['#8ab0d0', '#3a5a7a', '#101a2a', '#f0e8d0', '#203040']), 1.6, FLOOR_Y + 1.95, -D / 2 + 0.05, 0, gold);
      frame(G, 0.9, 1.2, painting(7, ['#d0a070', '#6a3a1a', '#1a0a04', '#ffe0a0', '#4a2a10']), W / 2 - 0.05, FLOOR_Y + 1.95, 1.2, -Math.PI / 2, gold);
      cueRack(G, -W / 2 + 0.03, 0.6, Math.PI / 2, pan);
      cueRack(G, -W / 2 + 0.03, -1.0, Math.PI / 2, pan);
      // sofá chester
      const chester = MP({ color: 0x4a1a0e, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.35 });
      add(G, BOX(2.0, 0.42, 0.8), chester, 0, FLOOR_Y + 0.21, D / 2 - 0.55, { cast: true });
      add(G, BOX(2.0, 0.5, 0.2), chester, 0, FLOOR_Y + 0.65, D / 2 - 0.2, { cast: true });
      for (const sx of [-1, 1]) add(G, new THREE.CylinderGeometry(0.16, 0.16, 0.8, 24), chester, sx * 1.0, FLOOR_Y + 0.52, D / 2 - 0.55, { rx: Math.PI / 2, cast: true });
      for (let i = 0; i < 12; i++) add(G, new THREE.SphereGeometry(0.012, 8, 6), gold, -0.9 + i * 0.165, FLOOR_Y + 0.75, D / 2 - 0.095);
      // mesita con whisky
      add(G, new THREE.CylinderGeometry(0.3, 0.3, 0.03, 32), pan, 1.7, FLOOR_Y + 0.55, D / 2 - 0.6, { cast: true });
      add(G, new THREE.CylinderGeometry(0.03, 0.05, 0.54, 12), gold, 1.7, FLOOR_Y + 0.27, D / 2 - 0.6);
      add(G, new THREE.CylinderGeometry(0.04, 0.035, 0.09, 24), MP({ color: 0xffffff, transmission: 1, roughness: 0.02, thickness: 0.01 }), 1.65, FLOOR_Y + 0.61, D / 2 - 0.6);
      add(G, new THREE.CylinderGeometry(0.036, 0.032, 0.035, 24), MP({ color: 0xb06010, transmission: 0.6, roughness: 0.05, thickness: 0.03 }), 1.65, FLOOR_Y + 0.585, D / 2 - 0.6);
      // lámpara de latón con 4 campanas de vidrio
      const L = this.lamp = new THREE.Group(); G.add(L);
      const glassBell = MP({ color: 0xf4ead0, roughness: 0.3, transmission: 0.3, thickness: 0.003, emissive: 0xffe2b0, emissiveIntensity: 0.25 });
      add(L, BOX(2.3, 0.04, 0.05), gold, 0, 1.12, 0, { cast: false });
      for (const x of [-0.9, -0.3, 0.3, 0.9]) { shade(L, x, 0.95, glassBell, 0.16, 0.16, 0xfff0d0); chain(L, x, 1.1, 1.13, gold); }
      chain(L, -0.8, 1.12, CEIL, gold); chain(L, 0.8, 1.12, CEIL, gold);
      add(L, new THREE.SphereGeometry(0.05, 16, 12), gold, 0, 1.12, 0);
      // apliques
      for (const x of [-3, 0, 3]) {
        add(G, new THREE.SphereGeometry(0.06, 16, 12), MB({ color: new THREE.Color(4, 3, 1.8) }), x, FLOOR_Y + 2.0, D / 2 - 0.1);
        const pl = new THREE.PointLight(0xffc880, 3, 5, 2); pl.position.set(x, FLOOR_Y + 2.0, D / 2 - 0.3); G.add(pl);
      }
      G.add(new THREE.HemisphereLight(0xfff0d8, 0x30200f, 0.75));
      this.lights = tableSpots(G, [-0.9, -0.3, 0.3, 0.9], 0.88, 0xfff2dc, 3.2);
      this.env = envBox('#1e2a20', [{ p: [0, 2.2, 0], s: [2.3, 0.1, 0.4], c: '#fff0d0', i: 6 }, { p: [0, 0.5, -3.7], s: [9, 2, 0.1], c: '#284a38', i: 0.9 }, { p: [0, -1.4, 0], s: [5, 0.05, 3.6], c: '#5a0f14', i: 0.7 }, { p: [0, 1.3, 3.7], s: [7, 0.1, 0.1], c: '#ffc880', i: 3 }]);
    }
  },
  /* ---------------- CHIRINGUITO AL ATARDECER ---------------- */
  playa: {
    name: 'Chiringuito', sub: 'Bar de playa al atardecer', icon: '🌴', ambience: 'playa',
    table: { felt: '#0e6d70', wood: ['#d2b088', '#8a6a44'], cap: 'chrome', legs: 'block' },
    exposure: 0.95, bloom: 0.8, threshold: 1.3,
    build(G) {
      G.userData.fog = new THREE.Fog(0xe0905a, 18, 120);
      // cielo
      const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 48, 24), new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { sun: { value: new V3(-0.2, 0.06, -1).normalize() } },
        vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
        fragmentShader: `uniform vec3 sun; varying vec3 vD;
          void main(){ float h = vD.y; vec3 top = vec3(0.10,0.12,0.35); vec3 mid = vec3(0.85,0.38,0.42); vec3 hor = vec3(2.4,1.0,0.35);
            vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.7, h));
            float s = max(dot(vD, sun), 0.0); c += vec3(6.0,3.2,1.2) * pow(s, 900.0) * 6.0 + vec3(1.6,0.7,0.25) * pow(s, 18.0) * 0.8;
            if (h < 0.0) c = mix(vec3(0.6,0.3,0.25), vec3(0.05,0.08,0.15), smoothstep(0.0,-0.3,h));
            gl_FragColor = vec4(c, 1.0); }`
      }));
      sky.frustumCulled = false; G.add(sky);
      // mar
      const wave = Tex.feltBump(); wave.repeat.set(60, 60);
      this.waveTex = wave;
      const sea = MP({ color: 0x0b2a44, roughness: 0.12, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, bumpMap: wave, bumpScale: 0.6, envMapIntensity: 1.4 });
      add(G, new THREE.PlaneGeometry(400, 300), sea, 0, FLOOR_Y - 0.85, -160, { rx: -Math.PI / 2 });
      const sand = MS({ color: 0x9a8a7a, map: Tex.noiseColor('#d9c7a8', 0.25, [20, 4], 8), roughness: 1 });
      add(G, new THREE.PlaneGeometry(400, 22), sand, 0, FLOOR_Y - 0.62, 1, { rx: -Math.PI / 2 - 0.02 });
      // tarima de madera
      const deck = MP({ map: Tex.planks('#a07a52', '#5a3e22', [4, 4]), roughness: 0.75 });
      add(G, BOX(9, 0.12, 8), deck, 0, FLOOR_Y - 0.06, 0.5, { cast: false });
      const post = MS({ map: Tex.wood('#8a6a44', '#4a3018', { rep: [1, 2] }), roughness: 0.8 });
      // techo de paja (sombrilla grande)
      const straw = MS({ map: Tex.noiseColor('#c49a5a', 0.6, [8, 2], 3), roughness: 1, side: THREE.DoubleSide });
      add(G, new THREE.ConeGeometry(3.4, 1.3, 40, 1, true), straw, 0, CEIL + 0.45, 0, { cast: true });
      for (const [x, z] of [[-2.6, -1.8], [2.6, -1.8], [-2.6, 1.8], [2.6, 1.8]]) add(G, new THREE.CylinderGeometry(0.07, 0.08, CEIL - FLOOR_Y + 0.1, 12), post, x, (CEIL + FLOOR_Y) / 2, z, { cast: true });
      // barra del chiringuito
      add(G, BOX(3.2, 1.05, 0.6), MS({ map: Tex.planks('#c49a6a', '#7a5a3a', [2, 1]), roughness: 0.8 }), 0.8, FLOOR_Y + 0.525, 3.6, { cast: true });
      add(G, BOX(3.3, 0.06, 0.75), post, 0.8, FLOOR_Y + 1.08, 3.55, { cast: true });
      for (let i = 0; i < 5; i++) stool(G, -0.6 + i * 0.7, 2.85, MS({ map: Tex.noiseColor('#c49a5a', 0.5, [2, 2], 3), roughness: 1 }), MS({ color: 0x8a6a44, roughness: 0.8 }));
      const neon = neonText('Chiringuito', '#ffb03a', 1.6, 0.4); neon.position.set(0.8, FLOOR_Y + 1.6, 3.92); neon.rotation.y = Math.PI; G.add(neon);
      // palmeras
      const trunkM = MS({ map: Tex.tiles('#8a6a44', '#6a4a2a', 4, { rep: [1, 6], grout: 'rgba(60,40,20,0.8)' }), roughness: 1 });
      const leafTex = signTex(256, 64, (g, w, h) => {
        g.fillStyle = '#2f6a22'; g.beginPath(); g.moveTo(0, h / 2); g.quadraticCurveTo(w / 2, -6, w, h / 2); g.quadraticCurveTo(w / 2, h + 6, 0, h / 2); g.fill();
        g.strokeStyle = '#1a4012'; g.lineWidth = 2; for (let x = 10; x < w; x += 7) { g.beginPath(); g.moveTo(x, h / 2); g.lineTo(x + 6, x % 14 ? 2 : h - 2); g.stroke(); }
        g.clearRect(0, 0, 0, 0);
      });
      const leafM = MS({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
      const palm = (x, z, hgt, lean) => {
        const curve = new THREE.CatmullRomCurve3([new V3(x, FLOOR_Y - 0.6, z), new V3(x + lean * 0.3, FLOOR_Y + hgt * 0.4, z), new V3(x + lean, FLOOR_Y + hgt, z + lean * 0.2)]);
        const tm = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.16, 12), trunkM); tm.castShadow = true; G.add(tm);
        const top = curve.getPoint(1);
        for (let i = 0; i < 9; i++) {
          const a = i / 9 * TAU + Math.random() * 0.3, lg = new THREE.PlaneGeometry(2.6, 0.55, 10, 1);
          lg.rotateX(-Math.PI / 2);
          const p = lg.attributes.position; for (let k = 0; k < p.count; k++) { const u = (p.getX(k) + 1.3) / 2.6; p.setY(k, p.getY(k) - u * u * 1.1 + u * 0.35); }
          lg.translate(1.3, 0, 0); lg.computeVertexNormals();
          const l = new THREE.Mesh(lg, leafM); l.position.copy(top); l.rotation.set(0, a, 0); l.castShadow = true; G.add(l);
        }
      };
      palm(-6, -5, 6, 1.2); palm(6.5, -4, 7, -1.5); palm(-8, 3, 5.5, 0.8); palm(9, 2, 6.2, -0.6); palm(-3, -12, 7, 0.5);
      // guirnalda de bombillas
      this.bulbs = [];
      const bulbM = MB({ color: new THREE.Color(5, 3.2, 1.2) });
      for (const [a, b] of [[[-4.4, -3.5], [4.4, -3.5]], [[-4.4, 4.4], [4.4, 4.4]], [[-4.4, -3.5], [-4.4, 4.4]], [[4.4, -3.5], [4.4, 4.4]]]) {
        const n = 16;
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = CEIL - 0.1 - Math.sin(t * Math.PI) * 0.35;
          add(G, new THREE.SphereGeometry(0.03, 10, 8), bulbM, x, y, z, { recv: false });
        }
      }
      for (const [x, z] of [[-4.4, -3.5], [4.4, -3.5], [-4.4, 4.4], [4.4, 4.4]]) add(G, new THREE.CylinderGeometry(0.05, 0.05, CEIL - FLOOR_Y, 8), post, x, (CEIL + FLOOR_Y) / 2, z);
      // lámparas de mimbre
      const L = this.lamp = new THREE.Group(); G.add(L);
      const rattan = MS({ map: Tex.tiles('#c8a060', '#8a6030', 16, { rep: [2, 2], grout: 'rgba(60,30,10,0.9)' }), roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.95 });
      for (const x of [-0.65, 0.65]) {
        add(L, new THREE.SphereGeometry(0.22, 28, 18, 0, TAU, 0, Math.PI * 0.62), rattan, x, 1.05, 0);
        add(L, new THREE.SphereGeometry(0.05, 16, 12), MB({ color: new THREE.Color(8, 6, 3.5) }), x, 1.0, 0);
        chain(L, x, 1.25, CEIL + 0.2, MS({ color: 0x3a2a1a }));
      }
      const sun = new THREE.DirectionalLight(0xffa860, 2.2); sun.position.set(-2, 1.8, -9); sun.target.position.set(0, -0.5, 0);
      sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 5; sc.bottom = -5; sc.near = 1; sc.far = 25; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
      G.add(sun); G.add(sun.target); this.sun = sun;
      G.add(new THREE.HemisphereLight(0xffb48a, 0x4a3a50, 0.6));
      this.lights = tableSpots(G, [-0.65, 0.65], 0.95, 0xffd8a0, 5.5, 66 * DEG);
      this.env = envBox('#6a4a60', [{ p: [0, 2.2, 0], s: [1.6, 0.1, 0.4], c: '#ffd8a0', i: 6 }, { p: [-1, 0.2, -5.9], s: [12, 0.8, 0.1], c: '#ff8a40', i: 4 }, { p: [0, 2.9, 0], s: [12, 0.1, 10], c: '#5a4a8a', i: 0.8 }, { p: [0, -2.9, 0], s: [12, 0.1, 10], c: '#8a6a44', i: 0.6 }, { p: [-1, 0.6, -5.9], s: [0.6, 0.6, 0.1], c: '#fff0c0', i: 14 }]);
    },
    update(t) { this.waveTex.offset.set(t * 0.004, t * 0.006); }
  }
};
const SCENE_ORDER = ['bar', 'pub', 'disco', 'salon', 'playa'];

const World = {
  group: null, cur: null,
  load(id) {
    const S = SCENES[id] || SCENES.bar; this.cur = S; this.id = id;
    const sc = Render.scene;
    if (this.group) { sc.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    const G = this.group = new THREE.Group();
    S.build(G);
    const style = Object.assign({}, S.table); if (typeof style.woodMat === 'function') style.woodMat = style.woodMat();
    this.table = TableModel.build(style); G.add(this.table);
    sc.add(G);
    sc.fog = G.userData.fog || null;
    sc.background = new THREE.Color(0x000000);
    sc.environment = Render.envFrom(S.env);
    Render.exposure = S.exposure; Render.bloomStrength = S.bloom; Render.threshold = S.threshold;
    const Q = Render.Q;
    S.lights.forEach((l, i) => {
      l.castShadow = i < Q.shadows || (Q.shadows > 0 && S.lights.length <= Q.shadows);
      if (Q.shadows === 1) l.castShadow = i === Math.floor(S.lights.length / 2);
      l.shadow.mapSize.set(Q.map, Q.map); l.shadow.bias = -0.00025; l.shadow.normalBias = 0.006; l.shadow.radius = 5; l.shadow.blurSamples = 16;
      l.shadow.camera.near = 0.3; l.shadow.camera.far = 3.5;
    });
    if (S.sun) S.sun.castShadow = Q.shadows > 0;
  },
  update(t, dt) { if (this.cur && this.cur.update) this.cur.update(t, dt); }
};
