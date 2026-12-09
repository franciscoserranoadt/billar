/* ===================== Física del billar =====================
   Mesa de 9 pies reglamentaria. Eje X = largo, Z = ancho, Y = arriba (metros).
   Modelo: bola deslizando / rodando con fricción del paño, efecto lateral (wy),
   bandas con restitución y fricción dependientes de la velocidad, choques entre bolas
   con "throw" (fricción bola-bola) y troneras con jaws (picos) reales.            */
const R = 0.028575;                 // radio bola (57,15 mm)
const TL = 2.54, TW = 1.27;         // superficie de juego
const HW = TL / 2, HH = TW / 2;
const CUSH_D = 0.05;                // fondo de la banda (goma)
const RAIL_W = 0.115;               // madera
const PHY = {
  g: 9.81, muS: 0.2, muR: 0.0105, muSp: 0.044, muB: 0.06, eB: 0.94, muC: 0.18,
  sinC: 0.22,
  cornerCut: 0.083, sideHalf: 0.066, kCorner: 1.25, kSide: 0.28,
  pockets: []
};
const Table = (() => {
  const c = PHY.cornerCut, s = PHY.sideHalf;
  // bandas: nariz de A a B, normal hacia dentro, pendiente de jaws en cada extremo
  const cush = [
    { a: [-HW + c, -HH], b: [-s, -HH], n: [0, 1], kA: PHY.kCorner, kB: PHY.kSide },
    { a: [s, -HH], b: [HW - c, -HH], n: [0, 1], kA: PHY.kSide, kB: PHY.kCorner },
    { a: [HW - c, HH], b: [s, HH], n: [0, -1], kA: PHY.kCorner, kB: PHY.kSide },
    { a: [-s, HH], b: [-HW + c, HH], n: [0, -1], kA: PHY.kSide, kB: PHY.kCorner },
    { a: [HW, -HH + c], b: [HW, HH - c], n: [-1, 0], kA: PHY.kCorner, kB: PHY.kCorner },
    { a: [-HW, HH - c], b: [-HW, -HH + c], n: [1, 0], kA: PHY.kCorner, kB: PHY.kCorner }
  ];
  const segs = [];
  for (const C of cush) {
    const dx = C.b[0] - C.a[0], dz = C.b[1] - C.a[1], len = Math.hypot(dx, dz), tx = dx / len, tz = dz / len;
    const out = [-C.n[0], -C.n[1]];
    C.t = [tx, tz]; C.len = len;
    C.ja = [C.a[0] + out[0] * CUSH_D - tx * CUSH_D * C.kA, C.a[1] + out[1] * CUSH_D - tz * CUSH_D * C.kA];
    C.jb = [C.b[0] + out[0] * CUSH_D + tx * CUSH_D * C.kB, C.b[1] + out[1] * CUSH_D + tz * CUSH_D * C.kB];
    segs.push({ x1: C.a[0], z1: C.a[1], x2: C.b[0], z2: C.b[1], kind: 0 });
    segs.push({ x1: C.ja[0], z1: C.ja[1], x2: C.a[0], z2: C.a[1], kind: 1 });
    segs.push({ x1: C.b[0], z1: C.b[1], x2: C.jb[0], z2: C.jb[1], kind: 1 });
  }
  for (const S of segs) { S.dx = S.x2 - S.x1; S.dz = S.z2 - S.z1; S.l2 = S.dx * S.dx + S.dz * S.dz; }
  const po = 0.024;
  const pockets = [
    { x: -HW - po, z: -HH - po, r: 0.066, corner: true }, { x: 0, z: -HH - 0.042, r: 0.061, corner: false }, { x: HW + po, z: -HH - po, r: 0.066, corner: true },
    { x: HW + po, z: HH + po, r: 0.066, corner: true }, { x: 0, z: HH + 0.042, r: 0.061, corner: false }, { x: -HW - po, z: HH + po, r: 0.066, corner: true }
  ];
  // centro visual del agujero
  for (const P of pockets) { P.hx = P.corner ? Math.sign(P.x) * (HW + 0.035) : 0; P.hz = P.corner ? Math.sign(P.z) * (HH + 0.035) : Math.sign(P.z) * (HH + 0.05); }
  PHY.pockets = pockets;
  return { cush, segs, pockets, headX: -HW / 2, footX: HW / 2 };
})();

class Ball {
  constructor(id) {
    this.id = id; this.x = 0; this.z = 0; this.vx = 0; this.vz = 0; this.wx = 0; this.wy = 0; this.wz = 0;
    this.on = true; this.pocket = -1; this.q = null;
  }
  copyFrom(b) { this.x = b.x; this.z = b.z; this.vx = b.vx; this.vz = b.vz; this.wx = b.wx; this.wy = b.wy; this.wz = b.wz; this.on = b.on; this.pocket = b.pocket; return this; }
  stop() { this.vx = this.vz = this.wx = this.wy = this.wz = 0; }
  moving() {
    if (!this.on) return false;
    const ux = this.vx + R * this.wz, uz = this.vz - R * this.wx;
    return this.vx * this.vx + this.vz * this.vz > 1e-8 || ux * ux + uz * uz > 1e-6;
  }
}

class Physics {
  constructor(track) {
    this.balls = []; for (let i = 0; i < 16; i++) this.balls.push(new Ball(i));
    this.track = !!track; this.events = []; this.time = 0;
    if (track) for (const b of this.balls) b.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6));
    this._q = this.track ? new THREE.Quaternion() : null; this._ax = this.track ? new THREE.Vector3() : null;
  }
  clone() {
    const p = new Physics(false);
    for (let i = 0; i < 16; i++) p.balls[i].copyFrom(this.balls[i]);
    return p;
  }
  anyMoving() { for (const b of this.balls) if (b.moving()) return true; return false; }
  // golpe de taco: dir (rad), velocidad (m/s), a = efecto lateral, b = alto/bajo (fracción de R)
  strike(ang, speed, a, b) {
    const cb = this.balls[0];
    ang -= a * 0.035;                   // "squirt": la blanca se desvía al dar efecto
    const dx = Math.cos(ang), dz = Math.sin(ang);
    cb.vx = dx * speed; cb.vz = dz * speed;
    const k = 2.5 * speed / R;
    cb.wx = k * b * dz; cb.wy = k * a; cb.wz = -k * b * dx;
  }
  step(dt) {
    const B = this.balls, g = PHY.g, ev = this.events;
    for (const b of B) {
      if (!b.on) continue;
      let ux = b.vx + R * b.wz, uz = b.vz - R * b.wx;
      const u = Math.hypot(ux, uz);
      if (u > 1e-4) {
        const du = 3.5 * PHY.muS * g * dt;
        if (u <= du) {
          b.vx -= ux * (2 / 7); b.vz -= uz * (2 / 7);
          b.wz = -b.vx / R; b.wx = b.vz / R;
        } else {
          ux /= u; uz /= u;
          const dv = PHY.muS * g * dt, dw = 2.5 * PHY.muS * g * dt / R;
          b.vx -= ux * dv; b.vz -= uz * dv; b.wx += uz * dw; b.wz -= ux * dw;
        }
      } else {
        const s = Math.hypot(b.vx, b.vz);
        if (s > 0) {
          const ns = s - PHY.muR * g * dt;
          if (ns <= 0) { b.vx = b.vz = 0; } else { b.vx *= ns / s; b.vz *= ns / s; }
        }
        b.wz = -b.vx / R; b.wx = b.vz / R;
      }
      if (b.wy !== 0) { const d = 2.5 * PHY.muSp * g / R * dt; b.wy = Math.abs(b.wy) <= d ? 0 : b.wy - Math.sign(b.wy) * d; }
      b.x += b.vx * dt; b.z += b.vz * dt;
      if (this.track) {
        const w = Math.hypot(b.wx, b.wy, b.wz);
        if (w > 1e-6) { this._ax.set(b.wx / w, b.wy / w, b.wz / w); this._q.setFromAxisAngle(this._ax, w * dt); b.q.premultiply(this._q); }
      }
    }
    // choques bola-bola
    for (let i = 0; i < 16; i++) {
      const A = B[i]; if (!A.on) continue;
      for (let j = i + 1; j < 16; j++) {
        const C = B[j]; if (!C.on) continue;
        let nx = C.x - A.x, nz = C.z - A.z; const d2 = nx * nx + nz * nz;
        if (d2 >= 4 * R * R) continue;
        const d = Math.sqrt(d2) || 1e-9; nx /= d; nz /= d;
        const vn = (A.vx - C.vx) * nx + (A.vz - C.vz) * nz;
        const pen = 2 * R - d;
        A.x -= nx * pen * 0.5; A.z -= nz * pen * 0.5; C.x += nx * pen * 0.5; C.z += nz * pen * 0.5;
        if (vn <= 0) continue;
        const Jn = (1 + PHY.eB) * vn / 2;
        A.vx -= Jn * nx; A.vz -= Jn * nz; C.vx += Jn * nx; C.vz += Jn * nz;
        const tx = -nz, tz = nx;
        const rel = (A.vx - C.vx) * tx + (A.vz - C.vz) * tz - R * (A.wy + C.wy);
        if (Math.abs(rel) > 1e-6) {
          const Jt = Math.min(PHY.muB * Jn, Math.abs(rel) / 7) * Math.sign(rel);
          A.vx -= Jt * tx; A.vz -= Jt * tz; C.vx += Jt * tx; C.vz += Jt * tz;
          A.wy += 2.5 * Jt / R; C.wy += 2.5 * Jt / R;
        }
        ev.push({ t: 'ball', a: i, b: j, v: vn, x: (A.x + C.x) / 2, z: (A.z + C.z) / 2 });
      }
    }
    // bandas y jaws
    const S = Table.segs, lim = R + 0.004;
    for (const b of B) {
      if (!b.on) continue;
      if (Math.abs(b.x) < HW - lim && Math.abs(b.z) < HH - lim) continue;
      for (const s of S) {
        let t = ((b.x - s.x1) * s.dx + (b.z - s.z1) * s.dz) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const cx = s.x1 + s.dx * t, cz = s.z1 + s.dz * t;
        let nx = b.x - cx, nz = b.z - cz; const d2 = nx * nx + nz * nz;
        if (d2 >= R * R) continue;
        const d = Math.sqrt(d2) || 1e-9; nx /= d; nz /= d;
        b.x += nx * (R - d); b.z += nz * (R - d);
        const vn = b.vx * nx + b.vz * nz;
        if (vn >= 0) continue;
        const sp = -vn;
        const e = clamp(0.9 - 0.045 * sp, 0.62, 0.9);
        const Jn = (1 + e) * sp;
        b.vx += Jn * nx; b.vz += Jn * nz;
        const tx = -nz, tz = nx;
        const vt = b.vx * tx + b.vz * tz + R * b.wy;
        if (Math.abs(vt) > 1e-6) {
          const Jt = Math.min(PHY.muC * Jn, Math.abs(vt) / 3.5) * Math.sign(vt);
          b.vx -= Jt * tx; b.vz -= Jt * tz; b.wy -= 2.5 * Jt / R;
        }
        // la banda toca por encima del ecuador: frena el giro de rodadura
        const k = 2.5 * Jn * PHY.sinC / R;
        b.wx += k * nz; b.wz -= k * nx;
        ev.push({ t: 'cush', a: b.id, v: sp, x: b.x, z: b.z, jaw: s.kind === 1 });
      }
    }
    // troneras
    for (const b of B) {
      if (!b.on) continue;
      if (Math.abs(b.x) < HW - 0.09 && Math.abs(b.z) < HH - 0.03) continue;
      for (let k = 0; k < 6; k++) {
        const P = Table.pockets[k];
        if ((b.x - P.x) ** 2 + (b.z - P.z) ** 2 < P.r * P.r) { this.pocketBall(b, k); break; }
      }
      if (b.on && (Math.abs(b.x) > HW + 0.06 || Math.abs(b.z) > HH + 0.06)) {
        let best = 0, bd = 1e9; for (let k = 0; k < 6; k++) { const P = Table.pockets[k], dd = (b.x - P.x) ** 2 + (b.z - P.z) ** 2; if (dd < bd) { bd = dd; best = k; } }
        this.pocketBall(b, best);
      }
    }
    this.time += dt;
  }
  pocketBall(b, k) {
    b.on = false; b.pocket = k;
    this.events.push({ t: 'pocket', a: b.id, p: k, v: Math.hypot(b.vx, b.vz), x: b.x, z: b.z, vx: b.vx, vz: b.vz });
  }
  // avanza dt real con subpasos adaptativos
  advance(dt) {
    let vmax = 0;
    for (const b of this.balls) if (b.on) { const s = b.vx * b.vx + b.vz * b.vz; if (s > vmax) vmax = s; }
    vmax = Math.sqrt(vmax);
    const n = Math.max(2, Math.ceil(dt / Math.min(1 / 500, 0.004 / Math.max(vmax, 0.01))));
    const h = dt / n;
    for (let i = 0; i < n; i++) this.step(h);
  }
  // simulación completa (para la CPU): devuelve eventos
  simulate(maxT) {
    this.events = []; let t = 0; const dt = 1 / 120;
    while (t < (maxT || 20)) { this.advance(dt); t += dt; if (!this.anyMoving()) break; }
    return this.events;
  }
  // colocación del triángulo
  rack(mode, rnd) {
    rnd = rnd || Math.random;
    const B = this.balls; for (const b of B) { b.on = false; b.stop(); b.pocket = -1; }
    const gap = () => 0.00004 + rnd() * 0.00012;
    const dxr = Math.sqrt(3) * (R + 0.00005), dzr = 2 * R + 0.00012;
    const pos = (row, k) => [Table.footX + row * dxr, (k - row / 2) * dzr];
    const place = (id, row, k) => { const p = pos(row, k), b = B[id]; b.on = true; b.x = p[0] + gap(); b.z = p[1] + (rnd() - 0.5) * 0.0002; };
    if (mode === 'bola9') {
      const others = [2, 3, 4, 5, 6, 7, 8].sort(() => rnd() - 0.5);
      const slots = [[1, 0], [1, 1], [2, 0], [2, 2], [3, 0], [3, 1], [4, 0]];
      place(1, 0, 0); place(9, 2, 1);
      slots.forEach((s, i) => place(others[i], s[0], s[1]));
    } else {
      const solids = [1, 2, 3, 4, 5, 6, 7], stripes = [9, 10, 11, 12, 13, 14, 15];
      solids.sort(() => rnd() - 0.5); stripes.sort(() => rnd() - 0.5);
      const flip = rnd() < 0.5;
      const corners = flip ? [solids.pop(), stripes.pop()] : [stripes.pop(), solids.pop()];
      const rest = solids.concat(stripes).sort(() => rnd() - 0.5);
      const slots = [];
      for (let r = 0; r < 5; r++) for (let k = 0; k <= r; k++) slots.push([r, k]);
      for (const [r, k] of slots) {
        let id;
        if (r === 2 && k === 1) id = 8;
        else if (r === 4 && k === 0) id = corners[0];
        else if (r === 4 && k === 4) id = corners[1];
        else id = rest.pop();
        place(id, r, k);
      }
    }
    const cb = B[0]; cb.on = true; cb.x = Table.headX - 0.05; cb.z = (rnd() - 0.5) * 0.3;
  }
  // ¿se puede poner la blanca aquí?
  validCue(x, z, kitchen) {
    if (Math.abs(x) > HW - R - 0.002 || Math.abs(z) > HH - R - 0.002) return false;
    if (kitchen && x > Table.headX) return false;
    for (let i = 1; i < 16; i++) { const b = this.balls[i]; if (b.on && (b.x - x) ** 2 + (b.z - z) ** 2 < 4 * R * R * 1.02) return false; }
    return true;
  }
}

// rayo blanca → primera bola / banda (para la guía de tiro)
function castCue(phys, x, z, dx, dz, ignore) {
  let best = { t: 1e9, type: 'none' };
  for (let i = 1; i < 16; i++) {
    const b = phys.balls[i]; if (!b.on || i === ignore) continue;
    const ox = b.x - x, oz = b.z - z, proj = ox * dx + oz * dz;
    if (proj <= 0) continue;
    const perp2 = ox * ox + oz * oz - proj * proj, rr = 4 * R * R;
    if (perp2 > rr) continue;
    const t = proj - Math.sqrt(rr - perp2);
    if (t < best.t) best = { t, type: 'ball', id: i };
  }
  // bandas (planos de la línea de nariz desplazados R)
  const lx = HW - R, lz = HH - R;
  const tx = dx > 0 ? (lx - x) / dx : dx < 0 ? (-lx - x) / dx : 1e9;
  const tz = dz > 0 ? (lz - z) / dz : dz < 0 ? (-lz - z) / dz : 1e9;
  const tc = Math.min(tx, tz);
  if (tc < best.t) best = { t: Math.max(0, tc), type: 'cush', nx: tx < tz ? -Math.sign(dx) : 0, nz: tx < tz ? 0 : -Math.sign(dz) };
  best.x = x + dx * best.t; best.z = z + dz * best.t;
  return best;
}
