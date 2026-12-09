/* ===================== Reglas: bola 8, bola 9 y práctica ===================== */
const isSolid = id => id >= 1 && id <= 7, isStripe = id => id >= 9 && id <= 15;
class Match {
  constructor(mode, players) {
    this.mode = mode; this.players = players; this.turn = 0;
    this.groups = [null, null]; this.breakShot = true; this.ballInHand = true; this.kitchen = true;
    this.over = false; this.winner = -1; this.shots = 0; this.runPots = 0; this.bestRun = 0;
  }
  get cur() { return this.players[this.turn]; }
  groupBalls(g, phys) { const out = []; for (let i = 1; i < 16; i++) if (phys.balls[i].on && (g === 'lisas' ? isSolid(i) : isStripe(i))) out.push(i); return out; }
  legalTargets(phys) {
    const on = []; for (let i = 1; i < 16; i++) if (phys.balls[i].on) on.push(i);
    if (this.mode === 'practica') return on;
    if (this.mode === 'bola9') return on.length ? [Math.min(...on)] : [];
    const g = this.groups[this.turn];
    if (this.breakShot) return on;
    if (!g) return on.filter(i => i !== 8);
    const mine = this.groupBalls(g, phys);
    return mine.length ? mine : [8];
  }
  // resultado de un tiro
  evaluate(phys, shot) {
    const R = { foul: false, reason: '', keep: false, msg: '', end: false, respot: [] };
    const pots = shot.pots, cueIn = pots.includes(0), objPots = pots.filter(i => i !== 0);
    const legal = shot.legal;
    const me = this.turn, other = 1 - me;
    if (this.mode === 'practica') {
      R.keep = true; this.ballInHand = cueIn; this.kitchen = false;
      if (cueIn) R.msg = 'Blanca dentro: colócala donde quieras';
      else if (objPots.length) R.msg = objPots.length > 1 ? '¡' + objPots.length + ' bolas!' : '¡Dentro!';
      this.breakShot = false; this.shots++;
      return R;
    }
    // faltas
    if (cueIn) { R.foul = true; R.reason = 'Blanca en la tronera'; }
    else if (shot.first < 0) { R.foul = true; R.reason = 'No has tocado ninguna bola'; }
    else if (!legal.includes(shot.first)) { R.foul = true; R.reason = 'Primera bola tocada incorrecta (' + shot.first + ')'; }
    else if (!objPots.length && !shot.railAfter && !this.breakShot) { R.foul = true; R.reason = 'Ninguna bola ha tocado banda'; }
    if (this.mode === 'bola9') {
      if (objPots.includes(9)) {
        if (R.foul) { R.respot.push(9); R.msg = 'La 9 vuelve a su sitio'; }
        else { R.end = true; this.over = true; this.winner = me; R.msg = '¡' + this.cur.name + ' mete la 9 y gana!'; this.breakShot = false; return R; }
      }
      if (R.foul) { this.turn = other; this.ballInHand = true; this.kitchen = false; R.msg = (R.msg ? R.msg + ' · ' : '') + '¡Falta! ' + R.reason; }
      else if (objPots.length) { R.keep = true; this.ballInHand = false; R.msg = objPots.length > 1 ? '¡' + objPots.length + ' bolas dentro!' : '¡Dentro!'; }
      else { this.turn = other; this.ballInHand = false; }
      this.breakShot = false;
      return R;
    }
    // ---- bola 8 ----
    const g = this.groups[me];
    const hadCleared = g && this.groupBalls(g, phys).length === 0 && !objPots.some(i => (g === 'lisas' ? isSolid(i) : isStripe(i)));
    if (objPots.includes(8)) {
      if (this.breakShot && !cueIn) { R.respot.push(8); R.msg = 'La 8 en el saque: se recoloca'; }
      else {
        R.end = true; this.over = true;
        if (!R.foul && g && hadCleared && legal.includes(8)) { this.winner = me; R.msg = '¡' + this.cur.name + ' mete la 8 y gana!'; }
        else { this.winner = other; R.msg = R.foul ? 'Bola 8 con falta: gana ' + this.players[other].name : 'Bola 8 antes de tiempo: gana ' + this.players[other].name; }
        return R;
      }
    }
    if (!R.foul && !g && !this.breakShot) {
      const first = objPots.find(i => i !== 8);
      if (first) {
        const grp = isSolid(first) ? 'lisas' : 'rayadas';
        this.groups[me] = grp; this.groups[other] = grp === 'lisas' ? 'rayadas' : 'lisas';
        R.msg = this.cur.name + ' juega con ' + grp.toUpperCase();
      }
    }
    const g2 = this.groups[me];
    const ownPot = objPots.some(i => i !== 8 && (!g2 || (g2 === 'lisas' ? isSolid(i) : isStripe(i))));
    if (R.foul) { this.turn = other; this.ballInHand = true; this.kitchen = false; R.msg = '¡Falta! ' + R.reason; }
    else if (ownPot || (this.breakShot && objPots.length)) { R.keep = true; this.ballInHand = false; if (!R.msg) R.msg = objPots.length > 1 ? '¡' + objPots.length + ' bolas dentro!' : '¡Dentro!'; }
    else { this.turn = other; this.ballInHand = false; }
    this.breakShot = false;
    return R;
  }
}
function respotBall(phys, id) {
  const b = phys.balls[id]; b.on = true; b.stop(); b.pocket = -1;
  let x = Table.footX;
  for (let k = 0; k < 40; k++) {
    let ok = true; for (let i = 0; i < 16; i++) { const o = phys.balls[i]; if (i !== id && o.on && (o.x - x) ** 2 + o.z ** 2 < 4 * R * R) ok = false; }
    if (ok) break; x += 2 * R + 0.001; if (x > HW - R) x = Table.footX - 0.3;
  }
  b.x = x; b.z = 0;
}

/* ===================== CPU ===================== */
const AI = {
  levels: [{ ang: 0.022, pw: 0.14, sims: 14, pos: false }, { ang: 0.008, pw: 0.06, sims: 40, pos: true }, { ang: 0.0022, pw: 0.025, sims: 80, pos: true }],
  pocketAims() {
    return Table.pockets.map(P => P.corner ? { x: Math.sign(P.x) * (HW - 0.012), z: Math.sign(P.z) * (HH - 0.012) } : { x: 0, z: Math.sign(P.z) * (HH + 0.012) });
  },
  pathClear(phys, x1, z1, x2, z2, ignore, rr) {
    const dx = x2 - x1, dz = z2 - z1, L2 = dx * dx + dz * dz; if (L2 < 1e-9) return true;
    for (let i = 0; i < 16; i++) {
      if (ignore.includes(i)) continue; const b = phys.balls[i]; if (!b.on) continue;
      let t = ((b.x - x1) * dx + (b.z - z1) * dz) / L2; if (t < 0 || t > 1) continue;
      const cx = x1 + dx * t, cz = z1 + dz * t;
      if ((b.x - cx) ** 2 + (b.z - cz) ** 2 < (rr || 4 * R * R) * 0.98) return false;
    }
    return true;
  },
  candidates(phys, match) {
    const cb = phys.balls[0], legal = match.legalTargets(phys), out = [];
    for (const id of legal) {
      const o = phys.balls[id];
      this.pocketAims().forEach((P, k) => {
        let dx = P.x - o.x, dz = P.z - o.z; const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
        const gx = o.x - dx * 2 * R, gz = o.z - dz * 2 * R;
        const cx = gx - cb.x, cz = gz - cb.z, cl = Math.hypot(cx, cz);
        if (cl < 1e-4) return;
        const cut = Math.acos(clamp((cx * dx + cz * dz) / cl, -1, 1));
        if (cut > 78 * DEG) return;
        if (!this.pathClear(phys, cb.x, cb.z, gx, gz, [0, id])) return;
        if (!this.pathClear(phys, o.x, o.z, P.x, P.z, [0, id])) return;
        const diff = cut / (80 * DEG) + dl * 0.25 + cl * 0.15;
        out.push({ id, k, ang: Math.atan2(cz, cx), dist: cl + dl, cut, diff });
      });
    }
    out.sort((a, b) => a.diff - b.diff);
    return out;
  },
  // simula un tiro y puntúa el resultado
  score(phys, match, shot) {
    const p = phys.clone(); p.strike(shot.ang, shot.speed, shot.a, shot.b);
    const ev = p.simulate(20);
    let first = -1, rail = false; const pots = [];
    for (const e of ev) {
      if (e.t === 'ball' && first < 0 && (e.a === 0 || e.b === 0)) first = e.a === 0 ? e.b : e.a;
      else if (e.t === 'cush' && first >= 0) rail = true;
      else if (e.t === 'pocket') pots.push(e.a);
    }
    const legal = match.legalTargets(phys);
    const M = Object.assign(Object.create(Match.prototype), JSON.parse(JSON.stringify(match)));
    const res = M.evaluate(p, { first, railAfter: rail, pots, legal });
    let s = 0;
    if (res.end) s = M.winner === match.turn ? 10000 : -10000;
    else if (res.foul) s = -500;
    else if (res.keep) {
      s = 300 + pots.length * 20;
      // posición: tiros fáciles para la siguiente bola
      const nx = this.candidates(p, M); s += nx.length ? 120 - nx[0].diff * 60 + Math.min(nx.length, 4) * 8 : -60;
    } else {
      // sin meter: jugar seguro (blanca lejos de las bolas del rival)
      s = 0; const cb = p.balls[0]; const opp = M.legalTargets(p);
      let md = 9; for (const id of opp) { const b = p.balls[id]; md = Math.min(md, Math.hypot(b.x - cb.x, b.z - cb.z)); }
      s += md * 20;
    }
    return s;
  },
  *think(phys, match, lvlIdx) {
    const L = this.levels[lvlIdx], cb = phys.balls[0];
    if (match.breakShot && match.mode !== 'practica') {
      const head = match.mode === 'bola9' ? phys.balls[1] : phys.balls.slice(1).filter(b => b.on).sort((a, b) => a.x - b.x)[0];
      return { ang: Math.atan2(head.z - cb.z, head.x - cb.x) + (Math.random() - 0.5) * 0.004, speed: 8.2 + Math.random() * 0.6, a: 0, b: -0.05 };
    }
    const cand = this.candidates(phys, match).slice(0, Math.max(3, L.sims / 6 | 0));
    let best = null, bs = -1e9, n = 0;
    const spins = L.pos ? [[0, 0], [0, 0.32], [0, -0.3], [0.25, 0.1], [-0.25, 0.1]] : [[0, 0.1]];
    for (const c of cand) {
      for (const sp of [0.55, 0.75, 1].map(f => clamp((1.2 + c.dist * 1.6) * f, 0.8, 6.5))) {
        for (const [a, b] of spins) {
          const shot = { ang: c.ang, speed: sp, a, b };
          const s = this.score(phys, match, shot) - c.diff * 30;
          if (s > bs) { bs = s; best = shot; }
          if (++n % 3 === 0) yield null;
          if (n > L.sims * 3) break;
        }
      }
    }
    if (!best || bs < 0) {
      // tiro de seguridad: buscar contacto legal simulando ángulos
      const legal = match.legalTargets(phys);
      for (const id of legal) {
        const o = phys.balls[id], base = Math.atan2(o.z - cb.z, o.x - cb.x);
        for (const off of [0, 0.02, -0.02, 0.04, -0.04]) for (const sp of [1.4, 2.4, 3.5]) {
          const shot = { ang: base + off, speed: sp, a: 0, b: 0 };
          const s = this.score(phys, match, shot);
          if (s > bs) { bs = s; best = shot; }
          if (++n % 4 === 0) yield null;
        }
      }
    }
    if (!best) best = { ang: Math.random() * TAU, speed: 2, a: 0, b: 0 };
    const g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
    best = Object.assign({}, best);
    best.ang += g() * L.ang; best.speed *= 1 + g() * L.pw;
    return best;
  },
  placeCue(phys, match) {
    // bola en mano: dejar un tiro recto y cómodo
    const legal = match.legalTargets(phys); let best = null, bd = 1e9;
    for (const id of legal) {
      const o = phys.balls[id];
      this.pocketAims().forEach(P => {
        let dx = P.x - o.x, dz = P.z - o.z; const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
        for (const back of [0.25, 0.4, 0.6]) for (const off of [0, 0.15, -0.15]) {
          const x = o.x - dx * (2 * R + back) - dz * off, z = o.z - dz * (2 * R + back) + dx * off;
          if (!phys.validCue(x, z, match.kitchen)) continue;
          if (!this.pathClear(phys, x, z, o.x, o.z, [0, id]) || !this.pathClear(phys, o.x, o.z, P.x, P.z, [0, id])) continue;
          const d = dl + Math.abs(off) * 2 + back * 0.3;
          if (d < bd) { bd = d; best = { x, z }; }
        }
      });
    }
    return best;
  }
};
