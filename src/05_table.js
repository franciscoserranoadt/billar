/* ===================== Modelo 3D de la mesa, bolas y taco ===================== */
const TOP_Y = 0.0465;           // altura de la madera
const FLOOR_Y = -0.79;
const TexCache = new Map();
function cached(key, fn) { if (!TexCache.has(key)) TexCache.set(key, fn()); return TexCache.get(key); }

function shapeXZ(pts) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; }
// extruye una forma del plano XZ hacia abajo desde y=top
function extrudeXZ(shape, top, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: !!bevel, bevelThickness: bevel || 0, bevelSize: bevel || 0, bevelSegments: 4, curveSegments: 48 });
  g.rotateX(Math.PI / 2); g.translate(0, top - (bevel || 0), 0);
  return g;
}
function worldUV(g, scale, axis) {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (axis === 'xz') { uv[i * 2] = x * scale; uv[i * 2 + 1] = z * scale; }
    else { uv[i * 2] = (x + z) * scale; uv[i * 2 + 1] = y * scale; }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const TableModel = {
  build(style) {
    const G = new THREE.Group();
    const feltHex = style.felt;
    const feltMap = cached('felt' + feltHex, () => Tex.felt(feltHex));
    const bump = cached('feltbump', () => Tex.feltBump());
    const fcol = new THREE.Color(feltHex);
    const felt = new THREE.MeshPhysicalMaterial({
      color: 0xb8b8b8, map: feltMap, roughness: 0.93, metalness: 0, bumpMap: bump, bumpScale: 0.35,
      sheen: 0.45, sheenRoughness: 0.7, sheenColor: fcol.clone().lerp(new THREE.Color(0xffffff), 0.15), envMapIntensity: 0.2
    });
    this.feltMat = felt;
    // ---------- paño de la mesa con agujeros de las troneras ----------
    const X = HW + CUSH_D + 0.004, Z = HH + CUSH_D + 0.004, pts = [];
    const holes = Table.pockets.map(P => ({ x: P.hx, z: P.hz, r: P.corner ? 0.066 : 0.062 }));
    const per = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
    for (let e = 0; e < 4; e++) {
      const a = per[e], b = per[(e + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.002);
      for (let i = 0; i < n; i++) {
        let x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n;
        for (const h of holes) { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); if (d < h.r) { x = h.x + dx / d * h.r; z = h.z + dz / d * h.r; } }
        pts.push([x, z]);
      }
    }
    const bedG = new THREE.ShapeGeometry(shapeXZ(pts.map(p => [p[0], -p[1]])), 1);
    bedG.rotateX(-Math.PI / 2);
    worldUV(bedG, 1 / TL * 6, 'xz');
    const bed = new THREE.Mesh(bedG, felt); bed.receiveShadow = true; G.add(bed);
    // marcas: punto de pie y de salida
    const spotM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
    for (const sx of [Table.footX, Table.headX]) { const s = new THREE.Mesh(new THREE.CircleGeometry(0.006, 20), spotM); s.rotation.x = -Math.PI / 2; s.position.set(sx, 0.0004, 0); G.add(s); }
    // ---------- bandas (gomas forradas de paño) ----------
    const prof = [[0.012, 0], [0.004, 0.024], [0.0008, 0.033], [0, 0.0363], [0.0016, 0.0402], [0.0062, 0.0436], [0.016, 0.0456], [0.032, 0.0463], [CUSH_D + 0.004, TOP_Y], [CUSH_D + 0.004, 0]];
    const cg = [];
    for (const C of Table.cush) {
      const out = [-C.n[0], -C.n[1]], t = C.t;
      const P = (s, d, y) => [C.a[0] + t[0] * s + out[0] * d, y, C.a[1] + t[1] * s + out[1] * d];
      const ring = prof.map(([d, y]) => [P(-d * C.kA, d, y), P(C.len + d * C.kB, d, y)]);
      const pos = [];
      for (let i = 0; i < prof.length - 1; i++) {
        const [a0, a1] = ring[i], [b0, b1] = ring[i + 1];
        pos.push(...a0, ...b0, ...a1, ...a1, ...b0, ...b1);
      }
      // tapas (caras de los jaws)
      for (const end of [0, 1]) {
        const c0 = ring[0][end];
        for (let i = 1; i < prof.length - 1; i++) {
          const p1 = ring[i][end], p2 = ring[i + 1][end];
          if (end === 0) pos.push(...c0, ...p2, ...p1); else pos.push(...c0, ...p1, ...p2);
        }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      // orientación: comprobar que la normal de la nariz apunta a la mesa
      const nrm = g.attributes.normal; const mid = 3 * 3 * 2;
      const nx = nrm.getX(mid), nz = nrm.getZ(mid);
      if (nx * C.n[0] + nz * C.n[1] < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const tmp = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = tmp; } g.computeVertexNormals(); }
      worldUV(g, 1 / TL * 6, 'xz');
      cg.push(g);
    }
    for (const g of cg) { const m = new THREE.Mesh(g, felt); m.castShadow = false; m.receiveShadow = true; G.add(m); }
    // ---------- madera ----------
    const woodMap = cached('wood' + style.wood.join(), () => Tex.wood(style.wood[0], style.wood[1], { rings: 18, rep: [3, 1] }));
    const woodMat = style.woodMat || new THREE.MeshPhysicalMaterial({ map: woodMap, roughness: 0.38, clearcoat: style.clear != null ? style.clear : 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1 });
    const RI = CUSH_D + 0.004, RO = CUSH_D + RAIL_W;
    const railPieces = [];
    const capR = 0.118;
    // largos: 4 trozos; cortos: 2
    for (const sz of [-1, 1]) for (const sx of [-1, 1]) {
      const x0 = sx * 0.1, x1 = sx * (HW + 0.035 - 0.1);
      const zi = sz * (HH + RI), zo = sz * (HH + RO);
      railPieces.push([[x0, zi], [x1, zi], [x1, zo], [x0, zo]]);
    }
    for (const sx of [-1, 1]) {
      const z0 = -(HH + 0.035 - 0.1), z1 = HH + 0.035 - 0.1, xi = sx * (HW + RI), xo = sx * (HW + RO);
      railPieces.push([[xi, z0], [xi, z1], [xo, z1], [xo, z0]]);
    }
    for (const p of railPieces) {
      const g = extrudeXZ(shapeXZ(p), TOP_Y, 0.075, 0.006);
      const m = new THREE.Mesh(g, woodMat); m.castShadow = true; m.receiveShadow = true; G.add(m);
    }
    // ---------- troneras: casquillos + agujero ----------
    const capMat = style.cap === 'chrome' ? new THREE.MeshPhysicalMaterial({ color: 0xd8dade, metalness: 1, roughness: 0.12, envMapIntensity: 1.2 })
      : style.cap === 'brass' ? new THREE.MeshPhysicalMaterial({ color: 0xc9a04a, metalness: 1, roughness: 0.22, envMapIntensity: 1.2 })
        : style.cap === 'neon' ? new THREE.MeshPhysicalMaterial({ color: 0x111111, metalness: 0.6, roughness: 0.3, emissive: new THREE.Color(style.led || 0xff2fd0), emissiveIntensity: 0.6 })
          : new THREE.MeshPhysicalMaterial({ color: 0x2a1a10, roughness: 0.55, clearcoat: 0.3, envMapIntensity: 0.6 });
    const holeMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 1, side: THREE.BackSide });
    for (const P of Table.pockets) {
      const ri = P.corner ? 0.066 : 0.062;
      const outA = Math.atan2(Math.sign(P.hz), P.corner ? Math.sign(P.hx) : 0);
      const half = P.corner ? 135 * DEG : 92 * DEG;
      const sh = new THREE.Shape();
      const a0 = outA - half, a1 = outA + half;
      sh.absarc(P.hx, P.hz, capR, a0, a1, false);
      sh.absarc(P.hx, P.hz, ri, a1, a0, true);
      sh.closePath();
      const g = extrudeXZ(sh, TOP_Y + 0.004, 0.08, 0.005);
      const m = new THREE.Mesh(g, capMat); m.castShadow = true; m.receiveShadow = true; G.add(m);
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(ri, ri * 0.9, 0.16, 40, 1, true), holeMat);
      hole.position.set(P.hx, -0.08, P.hz); G.add(hole);
      const bottom = new THREE.Mesh(new THREE.CircleGeometry(ri, 32), new THREE.MeshBasicMaterial({ color: 0x020202 }));
      bottom.rotation.x = -Math.PI / 2; bottom.position.set(P.hx, -0.15, P.hz); G.add(bottom);
    }
    // ---------- diamantes ----------
    const dia = new THREE.MeshPhysicalMaterial({ color: 0xfaf6ee, roughness: 0.25, iridescence: 1, iridescenceIOR: 1.6, clearcoat: 1, emissive: style.diamondGlow ? new THREE.Color(style.diamondGlow) : new THREE.Color(0), emissiveIntensity: style.diamondGlow ? 1.5 : 0 });
    const dg = new THREE.CircleGeometry(1, 4); dg.rotateX(-Math.PI / 2);
    const dpos = [];
    const dl = HH + CUSH_D + RAIL_W * 0.45, ds = HW + CUSH_D + RAIL_W * 0.45;
    for (const k of [-3, -2, -1, 1, 2, 3]) for (const sz of [-1, 1]) dpos.push([k * TL / 8, sz * dl, 0]);
    for (const k of [-1, 0, 1]) for (const sx of [-1, 1]) dpos.push([sx * ds, k * TW / 4, 1]);
    for (const [x, z, r] of dpos) { const m = new THREE.Mesh(dg, dia); m.position.set(x, TOP_Y + 0.0062, z); m.scale.set(r ? 0.006 : 0.011, 1, r ? 0.011 : 0.006); G.add(m); }
    // ---------- faldón, cuerpo y patas ----------
    const bodyMat = style.body === 'black' ? new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }) : woodMat;
    const OX = HW + RO + 0.004, OZ = HH + RO + 0.004;
    const apron = extrudeXZ(shapeXZ([[-OX + 0.02, -OZ + 0.02], [OX - 0.02, -OZ + 0.02], [OX - 0.02, OZ - 0.02], [-OX + 0.02, OZ - 0.02]]), -0.02, 0.2, 0.02);
    const ap = new THREE.Mesh(apron, bodyMat); ap.castShadow = true; ap.receiveShadow = true; G.add(ap);
    if (style.led) {
      const ledM = new THREE.MeshBasicMaterial({ color: new THREE.Color(style.led).multiplyScalar(4) });
      const strip = new THREE.Mesh(new THREE.BoxGeometry(OX * 2 - 0.06, 0.012, OZ * 2 - 0.06), ledM);
      strip.position.y = -0.255; G.add(strip);
      this.ledMat = ledM;
    }
    if (style.legs === 'block') {
      for (const sx of [-1, 1]) {
        const ped = new THREE.Mesh(new THREE.BoxGeometry(0.26, -0.26 - FLOOR_Y, OZ * 1.5), bodyMat);
        ped.position.set(sx * HW * 0.62, (FLOOR_Y - 0.26) / 2, 0); ped.castShadow = true; ped.receiveShadow = true; G.add(ped);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, OZ * 1.9), bodyMat); foot.position.set(sx * HW * 0.62, FLOOR_Y + 0.03, 0); G.add(foot);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(HW * 1.24, 0.1, 0.12), bodyMat); beam.position.set(0, FLOOR_Y + 0.2, 0); G.add(beam);
    } else {
      const lp = []; const H = -0.24 - FLOOR_Y;
      const prof2 = [[0, 0], [0.085, 0], [0.085, 0.05], [0.06, 0.07], [0.055, 0.12], [0.075, 0.16], [0.05, 0.22], [0.04, 0.4], [0.05, 0.47], [0.07, 0.5], [0.07, 0.53], [0.0, 0.53]];
      for (const [r, y] of prof2) lp.push(new THREE.Vector2(r, y / 0.53 * H));
      const lg = new THREE.LatheGeometry(lp, 40);
      for (const sx of [-1, 0, 1]) for (const sz of [-1, 1]) {
        const l = new THREE.Mesh(lg, bodyMat); l.position.set(sx * (HW + 0.06), FLOOR_Y, sz * (HH + 0.06)); l.castShadow = true; G.add(l);
      }
    }
    return G;
  },
  ballMeshes(scene) {
    const geo = new THREE.SphereGeometry(R, 72, 48);
    const shadowTex = cached('blob', () => Tex.shadowBlob());
    const shM = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.9 });
    const shG = new THREE.PlaneGeometry(R * 3.4, R * 3.4); shG.rotateX(-Math.PI / 2);
    const meshes = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({
        map: cached('ball' + i, () => Tex.ball(i)), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.025, envMapIntensity: 1.15, specularIntensity: 0.9
      }));
      m.castShadow = true; m.receiveShadow = true;
      const sh = new THREE.Mesh(shG, shM); sh.renderOrder = 1; sh.position.y = 0.0006;
      scene.add(m); scene.add(sh);
      meshes.push({ mesh: m, shadow: sh });
    }
    return meshes;
  },
  cue(styleIdx) {
    // perfil del taco (radio en función de la distancia a la punta)
    const L = 1.47, N = 300, pts = [];
    const rad = s => {
      if (s < 0.0005) return 0.0001;
      if (s < 0.012) return 0.0063;          // suela
      if (s < 0.037) return 0.0064;          // virola
      if (s < 0.72) return lerp(0.0065, 0.0105, Math.pow((s - 0.037) / 0.683, 1.4));
      if (s < 0.745) return 0.0112;          // unión
      if (s < 1.08) return lerp(0.0112, 0.0128, (s - 0.745) / 0.335);
      if (s < 1.37) return 0.0134 + (s - 1.08) / 0.29 * 0.0018;
      if (s < 1.455) return 0.0152;
      return lerp(0.0152, 0.012, (s - 1.455) / 0.015);
    };
    for (let i = 0; i <= N; i++) { const s = i / N * L; pts.push(new THREE.Vector2(rad(s), s)); }
    pts.unshift(new THREE.Vector2(0, 0)); pts.push(new THREE.Vector2(0, L));
    const g = new THREE.LatheGeometry(pts, 48);
    // UV v = s / L (ya está casi uniforme)
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setY(i, pos.getY(i) / L);
    g.rotateX(Math.PI / 2);                 // la punta en z=0, el taco hacia +z
    const [c, x] = canvas2d(64, 4096), H = 4096, y = s => s / L * H;
    // arce del eje
    const gr = x.createLinearGradient(0, 0, 0, y(0.72)); gr.addColorStop(0, '#f1e2c2'); gr.addColorStop(1, '#e2cb98');
    x.fillStyle = gr; x.fillRect(0, 0, 64, y(0.72));
    for (let k = 0; k < 120; k++) { x.fillStyle = `rgba(150,110,60,${Math.random() * 0.12})`; x.fillRect(Math.random() * 64, Math.random() * y(0.72), 1, 40 + Math.random() * 120); }
    x.fillStyle = '#2b6fd6'; x.fillRect(0, 0, 64, y(0.003));            // tiza
    x.fillStyle = '#3d2a1c'; x.fillRect(0, y(0.003), 64, y(0.012) - y(0.003));   // suela
    x.fillStyle = '#f8f6f0'; x.fillRect(0, y(0.012), 64, y(0.037) - y(0.012));   // virola
    const cols = [['#2a160c', '#7a3d1a', '#e8d9b0'], ['#101014', '#7a1010', '#d6d6d6'], ['#3a1f12', '#1a4a7a', '#e9d8a6']][styleIdx || 0];
    x.fillStyle = '#c0c0c8'; x.fillRect(0, y(0.72), 64, y(0.745) - y(0.72));
    x.fillStyle = cols[0]; x.fillRect(0, y(0.745), 64, H - y(0.745));
    // puntas (inlays) del antebrazo
    for (let k = 0; k < 4; k++) {
      const cx = 8 + k * 16;
      x.fillStyle = cols[2]; x.beginPath(); x.moveTo(cx - 7, y(1.08)); x.lineTo(cx, y(0.79)); x.lineTo(cx + 7, y(1.08)); x.fill();
      x.fillStyle = cols[1]; x.beginPath(); x.moveTo(cx - 5, y(1.08)); x.lineTo(cx, y(0.82)); x.lineTo(cx + 5, y(1.08)); x.fill();
    }
    // empuñadura (lino trenzado)
    for (let yy = y(1.08); yy < y(1.37); yy += 6) { x.fillStyle = (yy / 6 | 0) % 2 ? '#141414' : '#222'; x.fillRect(0, yy, 64, 6); }
    x.fillStyle = cols[1]; x.fillRect(0, y(1.075), 64, 10); x.fillRect(0, y(1.37), 64, 10);
    x.fillStyle = '#d8c690'; x.fillRect(0, y(1.40), 64, 6);
    x.fillStyle = '#111'; x.fillRect(0, y(1.455), 64, H - y(1.455));
    const t = Tex.make(c); t.anisotropy = 8;
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 }));
    m.castShadow = true;
    const grp = new THREE.Group(); grp.add(m);
    return grp;
  }
};
