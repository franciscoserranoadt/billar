/* ===================== Juego: turnos, apuntado, taco, tiros ===================== */
const MAX_SPEED = 8.8;
const Game = {
  state: 'menu', aim: 0, spin: { a: 0, b: 0 }, power: 0, paused: false, practicePots: 0,
  init() {
    this.anims = [];
    this.phys = new Physics(true);
    this.phys.rack('bola8');
    this.rebuildBalls();
    this.cue = TableModel.cue(0); Render.scene.add(this.cue);
    this.buildGuide();
    this.ray = new THREE.Raycaster(); this.plane = new THREE.Plane(new V3(0, 1, 0), -R);
    this.input();
    this.anims = [];
    Cam.mode = 'menu'; Cam.snap = true;
    this.syncMeshes();
  },
  rebuildBalls() {
    if (this.meshes) for (const m of this.meshes) { Render.scene.remove(m.mesh); Render.scene.remove(m.shadow); }
    this.meshes = TableModel.ballMeshes(Render.scene);
    this.syncMeshes && this.phys && this.syncMeshes();
  },
  cycleScene(d, keep) {
    const i = (SCENE_ORDER.indexOf(Settings.scene) + d + SCENE_ORDER.length) % SCENE_ORDER.length;
    Settings.scene = SCENE_ORDER[i]; saveSettings();
    World.load(Settings.scene); Sound.startAmbience(SCENES[Settings.scene].ambience);
    UI.refreshMenu();
  },
  toMenu() {
    this.state = 'menu'; this.paused = false; Cam.mode = 'menu'; UI.showMenu(true); this.cue.visible = false; this.guide.visible = false;
  },
  start() {
    const two = Settings.rival === '2p', mode = Settings.mode;
    const players = mode === 'practica' ? [{ name: Settings.name, cpu: false }] :
      [{ name: Settings.name, cpu: false }, two ? { name: 'Jugador 2', cpu: false } : { name: ['CPU Fácil', 'CPU', 'CPU Pro'][Settings.level], cpu: true, level: Settings.level }];
    this.match = new Match(mode, players);
    this.phys.rack(mode === 'practica' ? 'bola8' : mode);
    for (const b of this.phys.balls) b.stop();
    this.anims = []; this.practicePots = 0;
    if (mode !== 'practica' && !two && Math.random() < 0.5) this.match.turn = 1;
    UI.showMenu(false); UI.closeOverlay(); this.paused = false;
    Stats.played++; saveStats();
    this.syncMeshes();
    UI.toast(mode === 'practica' ? 'Práctica libre' : 'Saca ' + this.match.cur.name, 2000);
    this.beginTurn(true);
  },
  beginTurn(first) {
    const M = this.match, cb = this.phys.balls[0];
    this.spin.a = 0; this.spin.b = 0; UI.setSpin(0, 0); this.power = 0; UI.setPower(0);
    if (!cb.on) { cb.on = true; cb.stop(); this.findCueSpot(); this.meshes[0].mesh.visible = true; }
    UI.updateScore(this);
    this.aim = this.defaultAim();
    Cam.mode = 'aim'; if (first) Cam.snap = true;
    if (M.cur.cpu) { this.cpuTurn(); return; }
    UI.controls(true, false);
    if (M.ballInHand) { this.startPlacing(); return; }
    this.state = 'aim';
  },
  defaultAim() {
    const cb = this.phys.balls[0], L = this.match.legalTargets(this.phys);
    let best = null, bd = 1e9;
    for (const id of L) { const b = this.phys.balls[id], d = Math.hypot(b.x - cb.x, b.z - cb.z); if (d < bd) { bd = d; best = b; } }
    if (this.match.breakShot && this.match.mode !== 'practica') { const head = this.phys.balls.slice(1).filter(b => b.on).sort((a, b) => a.x - b.x)[0]; if (head) best = head; }
    return best ? Math.atan2(best.z - cb.z, best.x - cb.x) : 0;
  },
  findCueSpot() {
    const cb = this.phys.balls[0], k = this.match.kitchen;
    const tries = [[Table.headX, 0]]; for (let i = 0; i < 60; i++) tries.push([Table.headX - Math.random() * 0.4, (Math.random() - 0.5) * 1.0]);
    for (const [x, z] of tries) if (this.phys.validCue(x, z, k)) { cb.x = x; cb.z = z; return; }
  },
  /* ---------- bola en mano ---------- */
  startPlacing() {
    this.state = 'place'; UI.placeEl.style.display = 'flex'; UI.controls(false, false);
    Cam.mode = 'top'; this.prevCam = 'aim';
    UI.toast(this.match.kitchen ? 'Coloca la blanca detrás de la línea de salida' : 'Bola en mano: coloca la blanca', 2400);
  },
  donePlacing() {
    Sound.ui(); UI.placeEl.style.display = 'none'; UI.controls(true, false);
    this.state = 'aim'; Cam.mode = 'aim'; this.aim = this.defaultAim();
  },
  /* ---------- CPU ---------- */
  cpuTurn() {
    this.state = 'cpu'; UI.controls(false, true);
    const M = this.match, lvl = M.cur.level;
    if (M.ballInHand && !M.breakShot) {
      const spot = AI.placeCue(this.phys, M);
      if (spot) { this.phys.balls[0].x = spot.x; this.phys.balls[0].z = spot.z; }
    }
    this.cpuGen = AI.think(this.phys, M, lvl); this.cpuPlan = null; this.cpuT = 0;
  },
  cpuUpdate(dt) {
    if (!this.cpuPlan) {
      const t0 = performance.now();
      while (performance.now() - t0 < 12) { const r = this.cpuGen.next(); if (r.done) { this.cpuPlan = r.value; break; } }
      this.cpuT = 0; return;
    }
    this.cpuT += dt; const P = this.cpuPlan;
    // giro suave del apuntado
    let d = P.ang - this.aim; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.aim += d * Math.min(1, dt * 3.2);
    this.spin.a = lerp(this.spin.a, P.a, dt * 3); this.spin.b = lerp(this.spin.b, P.b, dt * 3); UI.setSpin(this.spin.a, this.spin.b);
    const pw = Math.sqrt(clamp((P.speed - 0.2) / (MAX_SPEED - 0.2), 0, 1));
    if (this.cpuT > 1.3) this.power = Math.min(pw, (this.cpuT - 1.3) * 1.1);
    if (this.cpuT > 1.3 + pw / 1.1 + 0.35) { this.aim = P.ang; this.spin.a = P.a; this.spin.b = P.b; this.shoot(P.speed); UI.controls(false, false); }
  },
  /* ---------- tiro ---------- */
  powerToSpeed(p) { return 0.2 + (MAX_SPEED - 0.2) * p * p; },
  release() {
    if (this.state !== 'power') return;
    if (this.power < 0.03) { this.state = 'aim'; this.power = 0; UI.setPower(0); return; }
    this.shoot(this.powerToSpeed(this.power));
  },
  shoot(speed) {
    this.shooterCpu = !!this.match.cur.cpu;
    this.state = 'stroke'; this.strokeT = 0; this.strokeSpeed = speed; this.strokeFrom = this.power;
    UI.controls(false, false);
  },
  doStrike() {
    const s = this.strokeSpeed;
    const miscue = Math.hypot(this.spin.a, this.spin.b) > 0.47 && Math.random() < 0.5;
    if (miscue) { this.phys.strike(this.aim + (Math.random() - 0.5) * 0.08, s * 0.4, this.spin.a * 0.3, this.spin.b * 0.3); UI.toast('¡Pifia!', 1200); }
    else this.phys.strike(this.aim, s, this.spin.a, this.spin.b);
    Sound.cue(s / MAX_SPEED); vibrate(15 + s * 3);
    this.shot = { first: -1, railAfter: false, pots: [], legal: this.match.legalTargets(this.phys) };
    this.shotAim = this.aim; this.shotSide = this.phys.balls[0].z > 0.05 ? 1 : this.phys.balls[0].z < -0.05 ? -1 : (Math.sin(this.aim) > 0 ? -1 : 1); this.state = 'roll'; this.rollT = 0; this.power = 0; UI.setPower(0);
    this.phys.events = [];
    Cam.mode = 'aim'; this.camFollow = true;
  },
  handleEvents() {
    const ev = this.phys.events; let any = false;
    for (const e of ev) {
      if (e.t === 'ball') {
        Sound.ball(e.v);
        if (this.shot.first < 0 && (e.a === 0 || e.b === 0)) this.shot.first = e.a === 0 ? e.b : e.a;
        if (e.v > 3) vibrate(8);
      } else if (e.t === 'cush') {
        Sound.cushion(e.v);
        if (this.shot.first >= 0) this.shot.railAfter = true;
      } else if (e.t === 'pocket') {
        Sound.pocket(e.v); vibrate(25);
        this.shot.pots.push(e.a);
        const P = Table.pockets[e.p];
        this.anims.push({ id: e.a, t: 0, x: e.x, z: e.z, vx: e.vx, vz: e.vz, hx: P.hx, hz: P.hz });
        any = true;
      }
    }
    this.phys.events = [];
    if (any) UI.updateScore(this);
  },
  endShot() {
    const M = this.match, res = M.evaluate(this.phys, this.shot);
    const pots = this.shot.pots.filter(i => i !== 0);
    if (!this.shooterCpu) { Stats.pots += pots.length; saveStats(); }
    if (M.mode === 'practica') this.practicePots += pots.length;
    for (const id of res.respot) respotBall(this.phys, id);
    if (M.mode === 'practica' && !this.phys.balls.slice(1).some(b => b.on)) {
      UI.toast('¡Mesa limpia! Nuevo triángulo', 2500); this.phys.rack('bola8'); this.match.ballInHand = false; for (const b of this.phys.balls) b.stop();
    }
    if (res.respot.length || this.phys.balls[0].on === false) this.syncMeshes();
    if (res.end) {
      const me = M.winner, humanWin = !M.players[me].cpu;
      if (humanWin && M.players.some(p => p.cpu)) { Stats.won++; saveStats(); }
      UI.updateScore(this);
      if (humanWin) Sound.good(); else Sound.bad();
      setTimeout(() => UI.end(res.msg, humanWin || Settings.rival === '2p'), 900);
      this.state = 'over'; Cam.mode = 'shot'; return;
    }
    if (res.foul) { Sound.bad(); vibrate(60); }
    UI.toast(res.msg || (res.keep ? '' : 'Turno de ' + M.cur.name), 2200);
    if (!res.msg && !res.keep) UI.toast('Turno de ' + M.cur.name, 1600);
    this.beginTurn();
  },
  /* ---------- guía de tiro ---------- */
  buildGuide() {
    const g = this.guide = new THREE.Group();
    const lm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false });
    const mkLine = (mat) => { const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2); geo.translate(0.5, 0, 0); const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; g.add(m); return m; };
    this.lAim = mkLine(lm);
    this.lObj = mkLine(new THREE.MeshBasicMaterial({ color: 0xfff27a, transparent: true, opacity: 0.85, depthWrite: false }));
    this.lCue = mkLine(new THREE.MeshBasicMaterial({ color: 0x8ad8ff, transparent: true, opacity: 0.6, depthWrite: false }));
    const rg = new THREE.RingGeometry(R * 0.93, R, 48); rg.rotateX(-Math.PI / 2);
    this.ghostRing = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false })); this.ghostRing.renderOrder = 3; g.add(this.ghostRing);
    const kg = new THREE.PlaneGeometry(1, 1); kg.rotateX(-Math.PI / 2);
    this.kitchen = new THREE.Mesh(kg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }));
    this.kitchen.scale.set(0.004, 1, TW); this.kitchen.position.set(Table.headX, 0.0015, 0); this.kitchen.visible = false; Render.scene.add(this.kitchen);
    this.ghost = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false })); g.add(this.ghost);
    Render.scene.add(g);
  },
  setLine(m, x1, z1, x2, z2, w) {
    const dx = x2 - x1, dz = z2 - z1, L = Math.hypot(dx, dz);
    m.visible = L > 0.002; m.position.set(x1, 0.0015, z1); m.rotation.y = -Math.atan2(dz, dx); m.scale.set(L, 1, w || 0.003);
  },
  updateGuide() {
    const show = this.state === 'aim' || this.state === 'power' || (this.state === 'cpu' && this.cpuPlan);
    this.guide.visible = show; if (!show) return;
    const cb = this.phys.balls[0], dx = Math.cos(this.aim), dz = Math.sin(this.aim);
    const hit = castCue(this.phys, cb.x, cb.z, dx, dz);
    const mode = Settings.guide, cpu = this.state === 'cpu';
    const legal = this.match.legalTargets(this.phys);
    if (mode === 'ninguna' && !cpu) {
      this.setLine(this.lAim, cb.x, cb.z, cb.x + dx * 0.35, cb.z + dz * 0.35, 0.002);
      this.lObj.visible = this.lCue.visible = this.ghost.visible = this.ghostRing.visible = false; return;
    }
    const maxL = mode === 'corta' ? 0.7 : 4;
    const L = Math.min(hit.t, maxL);
    this.setLine(this.lAim, cb.x + dx * R, cb.z + dz * R, cb.x + dx * L, cb.z + dz * L, 0.0028);
    this.ghost.visible = this.ghostRing.visible = hit.t <= maxL;
    this.ghost.position.set(hit.x, R, hit.z); this.ghostRing.position.set(hit.x, 0.0012, hit.z);
    const bad = hit.type === 'ball' && !legal.includes(hit.id);
    this.ghostRing.material.color.set(bad ? 0xff3344 : 0xffffff);
    if (hit.type === 'ball' && hit.t <= maxL) {
      const o = this.phys.balls[hit.id]; let nx = o.x - hit.x, nz = o.z - hit.z; const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
      const cosc = dx * nx + dz * nz;
      const ol = (mode === 'corta' ? 0.12 : 0.5) * (0.35 + 0.65 * cosc);
      this.setLine(this.lObj, o.x + nx * R, o.z + nz * R, o.x + nx * (R + ol), o.z + nz * (R + ol), 0.0035);
      let tx = dx - cosc * nx, tz = dz - cosc * nz; const tl = Math.hypot(tx, tz);
      if (tl > 0.02 && !bad) { tx /= tl; tz /= tl; const cl = (mode === 'corta' ? 0.08 : 0.3) * tl; this.setLine(this.lCue, hit.x, hit.z, hit.x + tx * cl, hit.z + tz * cl, 0.0025); }
      else this.lCue.visible = false;
      this.lObj.visible = !bad;
    } else if (hit.type === 'cush' && mode === 'completa') {
      // rebote en banda
      const rx = hit.nx ? -dx : dx, rz = hit.nz ? -dz : dz;
      const h2 = castCue(this.phys, hit.x + rx * 0.001, hit.z + rz * 0.001, rx, rz);
      const l2 = Math.min(h2.t, 0.6);
      this.setLine(this.lCue, hit.x, hit.z, hit.x + rx * l2, hit.z + rz * l2, 0.0025); this.lObj.visible = false;
    } else { this.lObj.visible = this.lCue.visible = false; }
  },
  /* ---------- taco ---------- */
  updateCue(dt) {
    const show = ['aim', 'power', 'stroke', 'cpu'].includes(this.state) && this.phys.balls[0].on;
    const c = this.cue; c.visible = show;
    if (!show) return;
    const cb = this.phys.balls[0], dx = Math.cos(this.aim), dz = Math.sin(this.aim);
    let pull = 0.012 + this.power * 0.28;
    if (this.state === 'stroke') {
      this.strokeT += dt; const T = 0.07 + 0.05 * (1 - this.strokeFrom);
      const k = Math.min(1, this.strokeT / T);
      pull = lerp(0.012 + this.strokeFrom * 0.28, -0.004, k * k);
      if (k >= 1 && !this.struck) { this.struck = true; this.doStrike(); }
    } else this.struck = false;
    if (this.state === 'aim' || this.state === 'cpu') pull += Math.sin(performance.now() / 420) * 0.004;
    const elev = 6 * DEG;
    const rx = -dz, rz = dx, a = this.spin.a * R * 0.95, b = this.spin.b * R * 0.95;
    const tip = new V3(cb.x - dx * (R + pull) + rx * a, R + b + Math.sin(elev) * pull, cb.z - dz * (R + pull) + rz * a);
    c.position.copy(tip);
    c.lookAt(tip.x - dx * Math.cos(elev), tip.y + Math.sin(elev), tip.z - dz * Math.cos(elev));
  },
  /* ---------- mallas ---------- */
  syncMeshes() {
    for (let i = 0; i < 16; i++) {
      const b = this.phys.balls[i], M = this.meshes[i];
      if (this.anims.some(a => a.id === i)) continue;
      M.mesh.visible = M.shadow.visible = b.on;
      if (!b.on) continue;
      M.mesh.position.set(b.x, R, b.z); M.mesh.quaternion.copy(b.q);
      M.shadow.position.set(b.x + 0.004, 0.0006, b.z);
    }
  },
  updateAnims(dt) {
    for (let i = this.anims.length - 1; i >= 0; i--) {
      const A = this.anims[i], M = this.meshes[A.id]; A.t += dt;
      const k = Math.min(1, A.t / 0.38);
      const x = lerp(A.x, A.hx, smooth(k * 1.4)), z = lerp(A.z, A.hz, smooth(k * 1.4));
      M.mesh.position.set(x, R - k * k * 0.13, z); M.shadow.visible = false;
      M.mesh.rotateX(dt * 8);
      if (k >= 1) { M.mesh.visible = false; this.anims.splice(i, 1); }
    }
  },
  /* ---------- entrada táctil ---------- */
  worldAt(cx, cy) {
    const r = Render.renderer.domElement.getBoundingClientRect();
    const v = new THREE.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(v, Render.camera); const p = new V3();
    return this.ray.ray.intersectPlane(this.plane, p) ? p : null;
  },
  canAim() { return this.state === 'aim' && !this.paused; },
  input() {
    const cv = Render.renderer.domElement, P = new Map();
    let start = null, pinch = null;
    cv.addEventListener('pointerdown', e => {
      Sound.init(); cv.setPointerCapture(e.pointerId);
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size === 1) start = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, aim: this.aim };
      if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), y: (a.y + b.y) / 2, dist: Cam.dist, h: Cam.height, z: Cam.zoomTop }; start = null; }
      if (this.state === 'place' && P.size === 1) this.placeAt(e.clientX, e.clientY);
    });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return;
      const prev = P.get(e.pointerId); const dx = e.clientX - prev.x;
      P.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (P.size === 2 && pinch) {
        const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y), y = (a.y + b.y) / 2;
        if (Cam.mode === 'top') Cam.zoomTop = clamp(pinch.z * pinch.d / d, 0.45, 1.3);
        else { Cam.dist = clamp(pinch.dist * pinch.d / d, 0.3, 2.6); Cam.height = clamp(pinch.h + (y - pinch.y) * 0.004, 0.08, 1.9); }
        return;
      }
      if (!start) return;
      start.moved += Math.abs(dx) + Math.abs(e.clientY - prev.y);
      if (this.state === 'place') { this.placeAt(e.clientX, e.clientY); return; }
      if (!this.canAim()) return;
      if (Cam.mode === 'top') { const p = this.worldAt(e.clientX, e.clientY), cb = this.phys.balls[0]; if (p && start.moved > 6) this.aim = Math.atan2(p.z - cb.z, p.x - cb.x); }
      else this.aim += dx * 0.0042 * Settings.sens * (0.35 + Cam.dist * 0.5);
    });
    const up = e => {
      if (!P.has(e.pointerId)) return; P.delete(e.pointerId);
      if (P.size < 2) pinch = null;
      if (start && start.moved < 8 && performance.now() - start.t < 350 && this.canAim()) {
        const p = this.worldAt(e.clientX, e.clientY), cb = this.phys.balls[0];
        if (p && Math.abs(p.x) < HW + 0.1 && Math.abs(p.z) < HH + 0.1) {
          // apuntar al centro de la bola tocada si hay una cerca
          let tx = p.x, tz = p.z;
          for (let i = 1; i < 16; i++) { const b = this.phys.balls[i]; if (b.on && Math.hypot(b.x - p.x, b.z - p.z) < R * 1.6) { tx = b.x; tz = b.z; } }
          this.aim = Math.atan2(tz - cb.z, tx - cb.x); Sound.ui();
        }
      }
      if (P.size === 0) start = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { if (Cam.mode === 'top') Cam.zoomTop = clamp(Cam.zoomTop * (1 + e.deltaY * 0.001), 0.45, 1.3); else Cam.dist = clamp(Cam.dist * (1 + e.deltaY * 0.001), 0.3, 2.6); }, { passive: true });
    // ajuste fino
    const fine = UI.fine; let fx = null;
    fine.addEventListener('pointerdown', e => { fine.setPointerCapture(e.pointerId); fx = e.clientX; });
    fine.addEventListener('pointermove', e => { if (fx === null || !this.canAim()) return; this.aim += (e.clientX - fx) * 0.00035 * Settings.sens; fx = e.clientX; });
    const fu = () => { fx = null; }; fine.addEventListener('pointerup', fu); fine.addEventListener('pointercancel', fu);
    // potencia
    const pw = UI.power; let py = null;
    pw.addEventListener('pointerdown', e => { Sound.init(); if (!this.canAim()) return; pw.setPointerCapture(e.pointerId); py = e.clientY; this.state = 'power'; this.power = 0; });
    pw.addEventListener('pointermove', e => {
      if (py === null || this.state !== 'power') return;
      const h = pw.querySelector('.track').getBoundingClientRect().height;
      this.power = clamp((e.clientY - py) / (h * 0.95), 0, 1); UI.setPower(this.power);
    });
    const pu = () => { if (py === null) return; py = null; this.release(); };
    pw.addEventListener('pointerup', pu); pw.addEventListener('pointercancel', pu);
    // efecto
    const sp = UI.spinEl;
    const setSpin = e => {
      const r = sp.getBoundingClientRect(); let a = (e.clientX - r.left) / r.width * 2 - 1, b = -((e.clientY - r.top) / r.height * 2 - 1);
      const l = Math.hypot(a, b); if (l > 0.85) { a *= 0.85 / l; b *= 0.85 / l; }
      this.spin.a = a / 0.85 * 0.5; this.spin.b = b / 0.85 * 0.5;
      if (Math.hypot(this.spin.a, this.spin.b) < 0.04) this.spin.a = this.spin.b = 0;
      UI.setSpin(this.spin.a, this.spin.b);
    };
    let spOn = false;
    sp.addEventListener('pointerdown', e => { if (this.state !== 'aim') return; sp.setPointerCapture(e.pointerId); spOn = true; setSpin(e); });
    sp.addEventListener('pointermove', e => { if (spOn) setSpin(e); });
    sp.addEventListener('pointerup', () => { spOn = false; }); sp.addEventListener('pointercancel', () => { spOn = false; });
    sp.addEventListener('dblclick', () => { this.spin.a = this.spin.b = 0; UI.setSpin(0, 0); });
    // teclado (PC)
    window.addEventListener('keydown', e => {
      if (!this.canAim()) return;
      if (e.key === 'ArrowLeft') this.aim -= e.shiftKey ? 0.0005 : 0.006;
      if (e.key === 'ArrowRight') this.aim += e.shiftKey ? 0.0005 : 0.006;
      if (e.key === 'c') this.toggleCam();
    });
  },
  placeAt(cx, cy) {
    const p = this.worldAt(cx, cy); if (!p) return;
    const cb = this.phys.balls[0];
    const x = clamp(p.x, -HW + R + 0.003, this.match.kitchen ? Table.headX : HW - R - 0.003), z = clamp(p.z, -HH + R + 0.003, HH - R - 0.003);
    if (this.phys.validCue(x, z, this.match.kitchen)) { cb.x = x; cb.z = z; }
  },
  toggleCam() {
    if (this.state === 'place') return;
    Cam.mode = Cam.mode === 'top' ? 'aim' : 'top';
  },
  /* ---------- bucle ---------- */
  update(dt, time) {
    World.update(time, dt);
    if (this.paused) { Cam.update(dt, this); return; }
    if (this.state === 'cpu') this.cpuUpdate(dt);
    if (this.state === 'roll') {
      this.rollT += dt;
      this.phys.advance(dt);
      this.handleEvents();
      let tot = 0; for (const b of this.phys.balls) if (b.on) tot += Math.hypot(b.vx, b.vz);
      Sound.rolling(tot);
      // la cámara se eleva para ver la jugada
      if (this.rollT > 0.45 && Cam.mode === 'aim' && this.camFollow) { Cam.mode = 'shot'; Cam.orbitX = Cam.orbitZ = 0; }
      if (Cam.mode === 'shot') { const cb = this.phys.balls[0]; Cam.lookX = lerp(Cam.lookX, cb.on ? cb.x : 0, dt); Cam.lookZ = lerp(Cam.lookZ, cb.on ? cb.z : 0, dt); }
      if (!this.phys.anyMoving() && this.anims.length === 0) { Sound.rolling(0); this.state = 'wait'; this.camFollow = false; setTimeout(() => this.endShot(), 350); }
    }
    this.updateAnims(dt);
    this.syncMeshes();
    this.updateCue(dt);
    this.updateGuide();
    if (this.state === 'place') UI.placeEl.style.display = 'flex'; else UI.placeEl.style.display = 'none';
    this.kitchen.visible = this.state === 'place' && this.match.kitchen;
    Cam.update(dt, this);
  }
};
