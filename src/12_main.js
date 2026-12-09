/* ===================== Arranque ===================== */
const Main = {
  boot() {
    const ld = el('div', null, '<div style="font-size:26px">🎱 PIRU BILLAR</div><div class="bar"><i></i></div><div id="ldt" style="font-size:12px;opacity:.6">Preparando la mesa…</div>', document.body); ld.id = 'loading';
    el('style', null, CSS, document.head);
    setTimeout(() => {
      try {
        Render.init();
        UI.init();
        World.load(Settings.scene);
        Game.init();
        UI.showMenu(true);
        Sound.pendingScene = SCENES[Settings.scene].ambience;
      } catch (e) { document.getElementById('ldt').textContent = 'Error: ' + e.message; console.error(e); return; }
      window.onAppPause = () => { this.hidden = true; if (Sound.ctx) Sound.ctx.suspend(); };
      window.onAppResume = () => { this.hidden = false; if (Sound.ctx) Sound.ctx.resume(); };
      window.onBack = () => {
        if (UI.ov.style.display === 'flex') { UI.closeOverlay(); Game.paused = false; return; }
        if (Game.state === 'menu') { try { window.Android.exit(); } catch (e) { } return; }
        UI.pause();
      };
      window.onUpdateReady = () => { UI.upd.style.display = 'flex'; };
      document.addEventListener('pointerdown', () => { if (!Sound.ctx) { Sound.init(); Sound.startAmbience(SCENES[Settings.scene].ambience); } }, { once: true });
      // primera imagen compilada antes de quitar la pantalla de carga
      Render.render(0);
      ld.style.opacity = 0; setTimeout(() => ld.remove(), 450);
      this.last = performance.now(); this.t = 0;
      requestAnimationFrame(t => this.frame(t));
    }, 30);
  },
  frame(now) {
    requestAnimationFrame(t => this.frame(t));
    if (this.hidden) return;
    now = performance.now();
    const dt = clamp((now - this.last) / 1000, 0, 0.05); this.last = now; this.t += dt;
    Game.update(dt, this.t);
    Render.render(this.t);
    this.perf(dt);
  },
  perf(dt) {
    const P = this._pf || (this._pf = { t: 0, n: 0, acc: 0 });
    P.t += dt; P.n++; P.acc += dt;
    if (P.t > 4) {
      const fps = P.n / P.acc, r = Render;
      if (fps < 26 && r.pr > 1) { r.pr = Math.max(1, r.pr * 0.85); r.renderer.setPixelRatio(r.pr); r.resize(); }
      P.t = 0; P.n = 0; P.acc = 0;
    }
  }
};
window.PIRU_BILLAR = GAME_ID;
window.PB = { Game, Cam, Render, World, Settings, AI, Physics };
Main.boot();
