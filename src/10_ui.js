/* ===================== Interfaz: menús y marcador ===================== */
const CSS = `
*{box-sizing:border-box;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
#ui{position:fixed;inset:0;pointer-events:none;color:#fff;user-select:none;-webkit-user-select:none}
#ui .p{pointer-events:auto}
.glass{background:rgba(14,12,20,.62);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.12);border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.45)}
.btn{pointer-events:auto;border:0;border-radius:12px;padding:10px 16px;color:#fff;font-weight:700;font-size:15px;background:rgba(255,255,255,.1);cursor:pointer;transition:transform .08s,background .2s}
.btn:active{transform:scale(.95)}
.btn.main{background:linear-gradient(180deg,#ff4d8d,#d41f63);box-shadow:0 6px 18px rgba(255,40,120,.45);font-size:20px;padding:14px 34px;letter-spacing:1px}
.btn.on{background:linear-gradient(180deg,#3a8dff,#1d5fd0)}
.ibtn{pointer-events:auto;width:46px;height:46px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:21px;border:0;color:#fff;background:rgba(14,12,20,.6);border:1px solid rgba(255,255,255,.15)}
#menu{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:max(10px,env(safe-area-inset-top)) 16px 12px;background:linear-gradient(180deg,rgba(0,0,0,.55),rgba(0,0,0,0) 35%,rgba(0,0,0,0) 55%,rgba(0,0,0,.7))}
#logo{font-size:clamp(30px,7vh,56px);font-weight:900;letter-spacing:3px;text-shadow:0 0 18px rgba(255,60,140,.8),0 3px 0 #7a0c3a;display:flex;align-items:center;gap:12px}
#logo .b8{width:1.05em;height:1.05em;border-radius:50%;background:radial-gradient(circle at 35% 30%,#555,#0a0a0a 55%);display:inline-flex;align-items:center;justify-content:center;box-shadow:0 4px 10px rgba(0,0,0,.6)}
#logo .b8 i{font-style:normal;background:#f6f2e6;color:#111;border-radius:50%;width:.5em;height:.5em;font-size:.36em;display:flex;align-items:center;justify-content:center}
.sub{opacity:.75;font-size:13px;letter-spacing:4px;margin-top:-4px}
#scenesel{display:flex;align-items:center;gap:12px}
#scenecard{min-width:250px;text-align:center;padding:10px 18px}
#scenecard .n{font-size:22px;font-weight:800}#scenecard .s{font-size:13px;opacity:.75}
#scenecard .d{display:flex;gap:6px;justify-content:center;margin-top:6px}#scenecard .d b{width:8px;height:8px;border-radius:4px;background:rgba(255,255,255,.3)}#scenecard .d b.a{background:#ff4d8d;width:20px}
.row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:center}
.seg{display:flex;background:rgba(255,255,255,.08);border-radius:12px;padding:3px;gap:3px}
.seg .btn{padding:8px 12px;font-size:14px;background:transparent}.seg .btn.on{background:linear-gradient(180deg,#3a8dff,#1d5fd0)}
#mbottom{display:flex;flex-direction:column;align-items:center;gap:8px;width:100%}
.lbl{font-size:11px;opacity:.6;letter-spacing:2px;text-transform:uppercase;margin-right:2px}
#stats{font-size:12px;opacity:.6}
#hud{position:fixed;inset:0;display:none}
#score{position:absolute;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;align-items:stretch;gap:0;padding:0;overflow:hidden}
#score .pl{padding:6px 14px;min-width:150px;display:flex;flex-direction:column;gap:3px;opacity:.55;transition:opacity .3s}
#score .pl.act{opacity:1;background:linear-gradient(180deg,rgba(255,77,141,.35),rgba(255,77,141,.08))}
#score .pl:last-child{align-items:flex-end;text-align:right}
#score .nm{font-weight:800;font-size:14px;white-space:nowrap}
#score .vs{display:flex;align-items:center;padding:0 8px;font-weight:900;opacity:.6;font-size:12px}
.balls{display:flex;gap:2px;min-height:16px}
.mb{width:16px;height:16px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:8px;font-weight:900;color:#111;position:relative;overflow:hidden;box-shadow:inset -2px -2px 4px rgba(0,0,0,.4)}
.mb.gone{opacity:.22}
.mb span{background:#f6f2e6;border-radius:50%;width:9px;height:9px;display:flex;align-items:center;justify-content:center;z-index:1}
#power{position:absolute;left:max(14px,env(safe-area-inset-left));top:50%;transform:translateY(-50%);width:58px;height:min(66vh,300px);padding:8px;display:flex;flex-direction:column;align-items:center}
#power .track{position:relative;flex:1;width:20px;border-radius:10px;background:rgba(255,255,255,.1);overflow:hidden}
#power .fill{position:absolute;left:0;right:0;top:0;height:0;background:linear-gradient(180deg,#3cff8a,#ffe03a 50%,#ff3a3a)}
#power .cueic{position:absolute;left:50%;width:8px;margin-left:-4px;height:70%;top:6%;border-radius:4px;background:linear-gradient(180deg,#2b6fd6 0 3%,#f1e2c2 3% 55%,#7a3d1a 55% 75%,#151515 75%);box-shadow:0 2px 6px rgba(0,0,0,.6);transition:transform .03s}
#power .pv{font-size:12px;font-weight:800;margin-top:4px}
#power .hint{font-size:9px;opacity:.6;text-align:center;margin-top:2px}
#spin{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:14px;width:96px;height:96px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff,#e8e2d2 45%,#a8a295 100%);box-shadow:0 6px 18px rgba(0,0,0,.6);pointer-events:auto;touch-action:none}
#spin .dot{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:#e0202a;box-shadow:0 0 0 2px rgba(255,255,255,.8),0 2px 4px rgba(0,0,0,.5);left:50%;top:50%}
#spin .cross{position:absolute;inset:0;border-radius:50%;background:linear-gradient(transparent 49.5%,rgba(0,0,0,.15) 49.5% 50.5%,transparent 50.5%),linear-gradient(90deg,transparent 49.5%,rgba(0,0,0,.15) 49.5% 50.5%,transparent 50.5%)}
#spinlbl{position:absolute;right:max(14px,env(safe-area-inset-right));bottom:114px;width:96px;text-align:center;font-size:10px;opacity:.75;letter-spacing:1px}
#tbtns{position:absolute;right:max(12px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));display:flex;flex-direction:column;gap:8px}
#fine{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(46vw,380px);height:42px;border-radius:21px;pointer-events:auto;touch-action:none;
 background:repeating-linear-gradient(90deg,rgba(255,255,255,.22) 0 2px,transparent 2px 12px),rgba(14,12,20,.55);border:1px solid rgba(255,255,255,.15);display:flex;align-items:center;justify-content:center;font-size:10px;letter-spacing:2px;opacity:.85}
#toast{position:absolute;top:22%;left:50%;transform:translateX(-50%);padding:10px 22px;font-weight:800;font-size:18px;text-align:center;opacity:0;transition:opacity .3s,transform .3s;white-space:nowrap}
#toast.show{opacity:1;transform:translateX(-50%) translateY(6px)}
#place{position:absolute;bottom:64px;left:50%;transform:translateX(-50%);display:none;flex-direction:column;align-items:center;gap:6px}
#think{position:absolute;bottom:64px;left:50%;transform:translateX(-50%);padding:8px 16px;display:none;font-weight:700}
#overlay{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55);pointer-events:auto}
#overlay .box{padding:18px 22px;min-width:300px;max-width:92vw;max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:10px;align-items:stretch}
#overlay h2{margin:0 0 4px;text-align:center;font-size:24px}
.srow{display:flex;align-items:center;justify-content:space-between;gap:12px}
#loading{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:#07060b;color:#fff;font-weight:800;letter-spacing:2px;z-index:9;transition:opacity .4s}
#loading .bar{width:220px;height:4px;border-radius:2px;background:#222;overflow:hidden}#loading .bar i{display:block;height:100%;width:30%;background:#ff4d8d;animation:ld 1s infinite ease-in-out}
@keyframes ld{0%{transform:translateX(-100%)}100%{transform:translateX(340%)}}
#upd{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);padding:10px 16px;display:none;align-items:center;gap:10px;pointer-events:auto;z-index:8}
`;
function ballChip(id, gone) {
  const col = BALL_COLORS[id > 8 ? id - 8 : id];
  const bg = id > 8 ? `linear-gradient(180deg,#f6f2e6 0 28%,${col} 28% 72%,#f6f2e6 72%)` : col;
  return `<div class="mb${gone ? ' gone' : ''}" style="background:${bg}"><span>${id}</span></div>`;
}
const UI = {
  init() {
    const ui = this.root = el('div', null, null, document.body); ui.id = 'ui';
    // ----- menú -----
    const m = this.menu = el('div', null, null, ui); m.id = 'menu';
    const top = el('div', null, null, m); top.style.textAlign = 'center';
    el('div', null, '<span class="b8"><i>8</i></span>PIRU BILLAR', top).id = 'logo';
    el('div', 'sub', 'POOL REALISTA · 5 LOCALES', top);
    const mid = el('div', null, null, m); mid.id = 'scenesel';
    const prev = el('button', 'ibtn', '‹', mid); prev.style.fontSize = '30px';
    this.sceneCard = el('div', 'glass', '', mid); this.sceneCard.id = 'scenecard';
    const next = el('button', 'ibtn', '›', mid); next.style.fontSize = '30px';
    prev.onclick = () => Game.cycleScene(-1); next.onclick = () => Game.cycleScene(1);
    const bot = el('div', null, null, m); bot.id = 'mbottom';
    const r1 = el('div', 'row', null, bot);
    el('span', 'lbl', 'Modo', r1); this.segMode = this.seg(r1, [['bola8', 'Bola 8'], ['bola9', 'Bola 9'], ['practica', 'Práctica']], Settings.mode, v => { Settings.mode = v; saveSettings(); this.refreshMenu(); });
    el('span', 'lbl', 'Rival', r1); this.segRival = this.seg(r1, [['0', 'CPU fácil'], ['1', 'CPU normal'], ['2', 'CPU pro'], ['2p', '2 jugadores']], Settings.rival === '2p' ? '2p' : String(Settings.level), v => {
      if (v === '2p') Settings.rival = '2p'; else { Settings.rival = 'cpu'; Settings.level = +v; } saveSettings();
    });
    const r2 = el('div', 'row', null, bot);
    const play = el('button', 'btn main', '▶ JUGAR', r2); play.onclick = () => { Sound.init(); Sound.ui(); Game.start(); };
    const set = el('button', 'btn', '⚙ Ajustes', r2); set.onclick = () => this.settings();
    const help = el('button', 'btn', '? Cómo se juega', r2); help.onclick = () => this.help();
    this.stats = el('div', null, '', bot); this.stats.id = 'stats';
    // ----- HUD -----
    const h = this.hud = el('div', null, null, ui); h.id = 'hud';
    this.score = el('div', 'glass', '', h); this.score.id = 'score';
    const pw = this.power = el('div', 'glass p', '<div class="track"><div class="fill"></div><div class="cueic"></div></div><div class="pv">0%</div><div class="hint">TIRA<br>HACIA ABAJO</div>', h); pw.id = 'power';
    pw.style.touchAction = 'none';
    this.spinEl = el('div', null, '<div class="cross"></div><div class="dot"></div>', h); this.spinEl.id = 'spin';
    this.spinLbl = el('div', null, 'EFECTO', h); this.spinLbl.id = 'spinlbl';
    const tb = el('div', null, null, h); tb.id = 'tbtns';
    this.bMenu = el('button', 'ibtn', '☰', tb); this.bMenu.onclick = () => { Sound.ui(); this.pause(); };
    this.bCam = el('button', 'ibtn', '👁', tb); this.bCam.onclick = () => { Sound.ui(); Game.toggleCam(); };
    this.bRe = el('button', 'ibtn', '⟲', tb); this.bRe.title = 'Centrar vista'; this.bRe.onclick = () => { Sound.ui(); Cam.dist = 1.05; Cam.height = 0.38; Cam.zoomTop = 1; };
    this.fine = el('div', null, '◀ AJUSTE FINO ▶', h); this.fine.id = 'fine';
    this.toastEl = el('div', 'glass', '', h); this.toastEl.id = 'toast';
    this.placeEl = el('div', null, '<div class="glass" style="padding:6px 12px;font-weight:700">✋ Bola en mano: arrastra la blanca</div>', h); this.placeEl.id = 'place';
    const ok = el('button', 'btn main', '✓ Hecho', this.placeEl); ok.style.fontSize = '16px'; ok.style.padding = '8px 22px'; ok.onclick = () => Game.donePlacing();
    this.thinkEl = el('div', 'glass', '🤖 Pensando…', h); this.thinkEl.id = 'think';
    // ----- overlays -----
    this.ov = el('div', null, '', ui); this.ov.id = 'overlay';
    this.upd = el('div', 'glass', '✨ Nueva versión descargada <button class="btn on">Actualizar</button>', ui); this.upd.id = 'upd';
    this.upd.querySelector('button').onclick = () => { try { window.Android.reload(); } catch (e) { location.reload(); } };
    this.refreshMenu();
  },
  seg(parent, opts, val, cb) {
    const s = el('div', 'seg', null, parent); const bs = [];
    for (const [v, t] of opts) { const b = el('button', 'btn' + (v === val ? ' on' : ''), t, s); b.onclick = () => { Sound.ui(); bs.forEach(x => x.classList.remove('on')); b.classList.add('on'); cb(v); }; bs.push(b); }
    return s;
  },
  refreshMenu() {
    const S = SCENES[Settings.scene];
    this.sceneCard.innerHTML = `<div class="n">${S.icon} ${S.name}</div><div class="s">${S.sub}</div><div class="d">${SCENE_ORDER.map(k => `<b class="${k === Settings.scene ? 'a' : ''}"></b>`).join('')}</div>`;
    this.stats.textContent = `Partidas: ${Stats.played} · Victorias: ${Stats.won} · Bolas metidas: ${Stats.pots}`;
  },
  showMenu(on) { this.menu.style.display = on ? 'flex' : 'none'; this.hud.style.display = on ? 'none' : 'block'; if (on) this.refreshMenu(); },
  toast(msg, ms) {
    if (!msg) return; const t = this.toastEl; t.textContent = msg; t.classList.add('show');
    clearTimeout(this._tt); this._tt = setTimeout(() => t.classList.remove('show'), ms || 2200);
  },
  updateScore(G) {
    const M = G.match, P = G.phys;
    const side = i => {
      const pl = M.players[i];
      let balls = '';
      if (M.mode === 'bola8') {
        const g = M.groups[i];
        if (g) { const ids = g === 'lisas' ? [1, 2, 3, 4, 5, 6, 7] : [9, 10, 11, 12, 13, 14, 15]; balls = ids.map(id => ballChip(id, !P.balls[id].on)).join('') + ballChip(8, !P.balls[8].on); }
        else balls = '<span style="font-size:11px;opacity:.7">mesa abierta</span>';
      } else if (M.mode === 'bola9') {
        if (i === M.turn) { const t = M.legalTargets(P)[0]; balls = t ? '<span style="font-size:11px;opacity:.8;margin-right:4px">objetivo</span>' + ballChip(t) : ''; }
      } else balls = `<span style="font-size:11px;opacity:.8">metidas: ${G.practicePots}</span>`;
      return `<div class="pl${i === M.turn ? ' act' : ''}"><div class="nm">${pl.cpu ? '🤖 ' : '🎱 '}${pl.name}</div><div class="balls">${balls}</div></div>`;
    };
    this.score.innerHTML = M.mode === 'practica' ? side(0) : side(0) + '<div class="vs">VS</div>' + side(1);
  },
  setPower(p) {
    this.power.querySelector('.fill').style.height = (p * 100) + '%';
    this.power.querySelector('.pv').textContent = Math.round(p * 100) + '%';
    this.power.querySelector('.cueic').style.transform = `translateY(${p * 30}%)`;
  },
  setSpin(a, b) { const d = this.spinEl.querySelector('.dot'); d.style.left = (50 + a / 0.5 * 40) + '%'; d.style.top = (50 - b / 0.5 * 40) + '%'; },
  controls(on, cpu) {
    for (const e of [this.power, this.spinEl, this.spinLbl, this.fine]) e.style.display = on ? '' : 'none';
    this.thinkEl.style.display = cpu ? 'block' : 'none';
  },
  overlay(html, build) {
    this.ov.innerHTML = ''; const box = el('div', 'glass box', html, this.ov); this.ov.style.display = 'flex';
    if (build) build(box); return box;
  },
  closeOverlay() { this.ov.style.display = 'none'; this.ov.innerHTML = ''; },
  settings(fromPause) {
    this.overlay('<h2>Ajustes</h2>', box => {
      const row = (t, opts, val, cb) => { const r = el('div', 'srow', `<span>${t}</span>`, box); this.seg(r, opts, val, cb); };
      row('Calidad gráfica', [['ultra', 'Ultra'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']], Settings.quality, v => { Settings.quality = v; saveSettings(); Render.applyQuality(); World.load(Settings.scene); Game.rebuildBalls(); });
      row('Guía de tiro', [['completa', 'Completa'], ['corta', 'Corta'], ['ninguna', 'Sin guía']], Settings.guide, v => { Settings.guide = v; saveSettings(); });
      row('Sensibilidad', [['0.6', 'Baja'], ['1', 'Normal'], ['1.6', 'Alta']], String(Settings.sens), v => { Settings.sens = +v; saveSettings(); });
      row('Sonido', [['1', 'Sí'], ['0', 'No']], Settings.sound ? '1' : '0', v => Sound.setSound(v === '1'));
      row('Música y ambiente', [['1', 'Sí'], ['0', 'No']], Settings.ambience ? '1' : '0', v => Sound.setAmb(v === '1'));
      row('Vibración', [['1', 'Sí'], ['0', 'No']], Settings.vibrate ? '1' : '0', v => { Settings.vibrate = v === '1'; saveSettings(); });
      const nr = el('div', 'srow', '<span>Tu nombre</span>', box); const inp = el('input', null, null, nr);
      inp.value = Settings.name; inp.maxLength = 14; inp.style.cssText = 'pointer-events:auto;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:10px;padding:8px;font-size:15px;width:150px';
      inp.onchange = () => { Settings.name = inp.value.trim() || 'Jugador'; saveSettings(); };
      const v = el('div', null, 'Versión ' + (window.Android && window.Android.gameVersion ? window.Android.gameVersion() : 'web'), box); v.style.cssText = 'opacity:.5;font-size:11px;text-align:center';
      const c = el('button', 'btn main', 'Cerrar', box); c.onclick = () => { Sound.ui(); if (fromPause) this.pause(); else this.closeOverlay(); };
    });
  },
  help() {
    this.overlay(`<h2>Cómo se juega</h2>
      <div style="font-size:14px;line-height:1.5;max-width:560px">
      <b>Apuntar:</b> desliza el dedo por la pantalla. Toca una bola o un punto de la mesa para apuntar directo. La barra de abajo es el <b>ajuste fino</b>.<br>
      <b>Golpear:</b> arrastra la barra de la izquierda <b>hacia abajo</b> (como echar el taco atrás) y suelta. Cuanto más tires, más fuerte.<br>
      <b>Efecto:</b> toca la bola blanca de abajo a la derecha: arriba = la blanca sigue tras el choque, abajo = retroceso, a los lados = efecto lateral (cambia el rebote en banda).<br>
      <b>Cámara:</b> 👁 cambia entre vista 3D y cenital. Pellizca para acercar, dos dedos arriba/abajo para la altura.<br>
      <b>Bola 8:</b> mete tu grupo (lisas 1-7 o rayadas 9-15) y luego la 8. Falta = bola en mano para el rival.<br>
      <b>Bola 9:</b> toca siempre primero la bola más baja. Quien mete la 9 gana.</div>`, box => {
      const c = el('button', 'btn main', 'Entendido', box); c.onclick = () => { Sound.ui(); this.closeOverlay(); };
    });
  },
  pause() {
    Game.paused = true;
    this.overlay('<h2>Pausa</h2>', box => {
      const b = (t, f, cls) => { const x = el('button', 'btn ' + (cls || ''), t, box); x.onclick = () => { Sound.ui(); f(); }; };
      b('▶ Continuar', () => { Game.paused = false; this.closeOverlay(); }, 'main');
      b('⟲ Reiniciar partida', () => { this.closeOverlay(); Game.start(); });
      b('🏠 Cambiar local: ' + SCENES[Settings.scene].name, () => { Game.cycleScene(1, true); this.pause(); });
      b('⚙ Ajustes', () => this.settings(true));
      b('? Cómo se juega', () => this.help());
      b('✖ Salir al menú', () => { this.closeOverlay(); Game.toMenu(); });
    });
  },
  end(text, win) {
    this.overlay(`<h2>${win ? '🏆' : '🎱'} ${text}</h2>`, box => {
      const r = el('div', 'row', null, box);
      const a = el('button', 'btn main', '⟲ Revancha', r); a.onclick = () => { Sound.ui(); this.closeOverlay(); Game.start(); };
      const m = el('button', 'btn', '🏠 Menú', r); m.onclick = () => { Sound.ui(); this.closeOverlay(); Game.toMenu(); };
    });
  }
};
