/* ===================== Texturas procedurales (alta resolución) ===================== */
const BALL_COLORS = ['#f4f1e8', '#f5b800', '#0b3fae', '#d0151b', '#4d1d86', '#f2650f', '#0b7a3c', '#7b1218', '#0c0c0e'];
const Tex = {
  aniso: 8,
  make(cv, srgb = true, rep) {
    const t = new THREE.CanvasTexture(cv);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = this.aniso;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    t.needsUpdate = true;
    return t;
  },
  ball(id) {
    const W = 2048, H = 1024, [c, g] = canvas2d(W, H);
    const col = BALL_COLORS[id > 8 ? id - 8 : id];
    const ivory = '#f6f2e6';
    if (id === 0) {
      g.fillStyle = ivory; g.fillRect(0, 0, W, H);
      // puntos rojos (permiten ver el efecto y el giro)
      const dots = [[0.0, 0.5], [0.25, 0.5], [0.5, 0.5], [0.75, 0.5], [0.0, 0.08], [0.0, 0.92]];
      g.fillStyle = '#c4161c';
      for (const [u, v] of dots) for (const off of [0, 1]) {
        const x = u * W + off * W, y = v * H;
        g.beginPath(); g.ellipse(x % W, y, 26 / Math.max(0.2, Math.sin(v * Math.PI)), 26, 0, 0, TAU); g.fill();
      }
      g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14);
    } else if (id > 8) {
      g.fillStyle = ivory; g.fillRect(0, 0, W, H);
      g.fillStyle = col; g.fillRect(0, H * 0.3, W, H * 0.4);
    } else {
      g.fillStyle = col; g.fillRect(0, 0, W, H);
    }
    if (id > 0) {
      for (const u of [0.25, 0.75]) {
        const x = u * W, y = H / 2, r = 104;
        g.fillStyle = ivory; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        g.fillStyle = '#111'; g.font = 'bold ' + (id > 9 ? 118 : 138) + 'px "Arial Black", Arial, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.save(); g.translate(x, y + 6); g.rotate(-Math.PI / 2); g.scale(id > 9 ? 0.82 : 1, 1); g.fillText(String(id), 0, 0);
        if (id === 6 || id === 9) g.fillRect(-28, 54, 56, 9);
        g.restore();
      }
    }
    // micro variaciones de la resina
    const img = g.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 3; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(img, 0, 0);
    return this.make(c);
  },
  felt(hex) {
    const S = 1024, [c, g] = canvas2d(S, S);
    g.fillStyle = hex; g.fillRect(0, 0, S, S);
    const img = g.getImageData(0, 0, S, S), d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const n = (Math.random() - 0.5) * 14 + (fbm2(x / 40, y / 40, 3) - 0.5) * 10 + (noise2(x / 3, y / 1.2) - 0.5) * 8;
      d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n, 0, 255);
    }
    g.putImageData(img, 0, 0);
    return this.make(c, true, [6, 3]);
  },
  feltBump() {
    const S = 512, [c, g] = canvas2d(S, S), img = g.createImageData(S, S), d = img.data;
    for (let i = 0; i < S * S; i++) { const v = 128 + (Math.random() - 0.5) * 120; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    return this.make(c, false, [40, 20]);
  },
  wood(base, dark, opts = {}) {
    const W = opts.w || 1024, H = opts.h || 512, [c, g] = canvas2d(W, H);
    const A = new THREE.Color(base), Bc = new THREE.Color(dark);
    const img = g.createImageData(W, H), d = img.data;
    const seed = Math.random() * 100;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const warp = fbm2(x / 220 + seed, y / 30, 4) * 6;
      let r = Math.sin((y / H * (opts.rings || 22) + warp) * Math.PI);
      r = Math.pow(Math.abs(r), 0.35);
      const fine = noise2(x / 1.5, y / 0.8) * 0.15 + fbm2(x / 60, y / 4 + seed, 2) * 0.25;
      const t = clamp(r * 0.7 + fine, 0, 1);
      const i = (y * W + x) * 4;
      d[i] = (Bc.r + (A.r - Bc.r) * t) * 255; d[i + 1] = (Bc.g + (A.g - Bc.g) * t) * 255; d[i + 2] = (Bc.b + (A.b - Bc.b) * t) * 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return this.make(c, true, opts.rep || [1, 1]);
  },
  planks(base, dark, rep) {
    const W = 1024, H = 1024, [c, g] = canvas2d(W, H);
    const pw = 128;
    for (let x = 0; x < W; x += pw) {
      for (let y = -Math.random() * 400; y < H; y += 520) {
        const t = Math.random();
        g.fillStyle = new THREE.Color(base).lerp(new THREE.Color(dark), t * 0.6).getStyle();
        g.fillRect(x, y, pw, 520);
        for (let k = 0; k < 40; k++) {
          g.strokeStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.06})`; g.lineWidth = 1 + Math.random() * 2;
          const xx = x + Math.random() * pw; g.beginPath(); g.moveTo(xx, y); g.bezierCurveTo(xx + 8, y + 150, xx - 8, y + 350, xx + 4, y + 520); g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x, y, pw, 3);
      }
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, 0, 3, H);
    }
    return this.make(c, true, rep);
  },
  tiles(c1, c2, n, opts = {}) {
    const S = 1024, [c, g] = canvas2d(S, S), s = S / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const base = opts.checker ? ((x + y) & 1 ? c1 : c2) : c1;
      const col = new THREE.Color(base).offsetHSL(0, 0, (Math.random() - 0.5) * 0.04);
      g.fillStyle = col.getStyle(); g.fillRect(x * s, y * s, s, s);
      if (opts.pattern) {
        g.save(); g.translate(x * s + s / 2, y * s + s / 2); g.strokeStyle = c2; g.fillStyle = c2; g.lineWidth = s * 0.05;
        g.beginPath(); g.arc(0, 0, s * 0.3, 0, TAU); g.stroke();
        for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -s * 0.38, s * 0.07, s * 0.12, 0, 0, TAU); g.fill(); }
        g.beginPath(); g.arc(0, 0, s * 0.08, 0, TAU); g.fill();
        g.restore();
      }
      if (opts.terrazo) for (let k = 0; k < 60; k++) {
        g.fillStyle = ['#8a7d70', '#c9b9a3', '#504840', '#e8dccb', '#a0523a'][k % 5];
        g.beginPath(); g.ellipse(x * s + Math.random() * s, y * s + Math.random() * s, 1 + Math.random() * 5, 1 + Math.random() * 4, Math.random() * 3, 0, TAU); g.fill();
      }
    }
    g.strokeStyle = opts.grout || 'rgba(40,35,30,0.7)'; g.lineWidth = 3;
    for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, S); g.stroke(); g.beginPath(); g.moveTo(0, i * s); g.lineTo(S, i * s); g.stroke(); }
    return this.make(c, true, opts.rep || [1, 1]);
  },
  bricks(rep) {
    const W = 1024, H = 1024, [c, g] = canvas2d(W, H);
    g.fillStyle = '#4a3a30'; g.fillRect(0, 0, W, H);
    const bw = 128, bh = 48;
    for (let r = 0; r * bh < H; r++) for (let x = (r & 1 ? -bw / 2 : 0); x < W; x += bw) {
      const col = new THREE.Color().setHSL(0.03 + Math.random() * 0.03, 0.45 + Math.random() * 0.2, 0.22 + Math.random() * 0.12);
      g.fillStyle = col.getStyle(); g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
      for (let k = 0; k < 25; k++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.15})`; g.fillRect(x + Math.random() * bw, r * bh + Math.random() * bh, 4, 3); }
    }
    return this.make(c, true, rep);
  },
  marble(base, vein, rep) {
    const S = 1024, [c, g] = canvas2d(S, S), img = g.createImageData(S, S), d = img.data;
    const A = new THREE.Color(base), V = new THREE.Color(vein);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const t = Math.abs(Math.sin((x / S * 3 + fbm2(x / 160, y / 160, 5) * 4) * Math.PI));
      const k = Math.pow(1 - t, 6) * 0.9;
      const i = (y * S + x) * 4;
      d[i] = (A.r + (V.r - A.r) * k) * 255; d[i + 1] = (A.g + (V.g - A.g) * k) * 255; d[i + 2] = (A.b + (V.b - A.b) * k) * 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return this.make(c, true, rep);
  },
  noiseColor(hex, amp, rep, scale = 30) {
    const S = 512, [c, g] = canvas2d(S, S), img = g.createImageData(S, S), d = img.data, A = new THREE.Color(hex);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const n = (fbm2(x / scale, y / scale, 4) - 0.5) * amp + (Math.random() - 0.5) * amp * 0.3, i = (y * S + x) * 4;
      d[i] = clamp(A.r * 255 * (1 + n), 0, 255); d[i + 1] = clamp(A.g * 255 * (1 + n), 0, 255); d[i + 2] = clamp(A.b * 255 * (1 + n), 0, 255); d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return this.make(c, true, rep);
  },
  // cartel / pizarra / póster con texto
  sign(w, h, draw) { const [c, g] = canvas2d(w, h); draw(g, w, h); return this.make(c); },
  radial(inner, outer, size = 256) {
    const [c, g] = canvas2d(size, size), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return this.make(c);
  },
  shadowBlob() {
    const S = 256, [c, g] = canvas2d(S, S), gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.22, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    return this.make(c, false);
  },
  bottles(rep) {
    const W = 1024, H = 512, [c, g] = canvas2d(W, H);
    g.fillStyle = '#1a120c'; g.fillRect(0, 0, W, H);
    for (const sy of [250, 500]) {
      g.fillStyle = '#5a3a22'; g.fillRect(0, sy - 12, W, 12);
      for (let x = 6; x < W - 30; x += 22 + Math.random() * 18) {
        const h = 120 + Math.random() * 100, w = 18 + Math.random() * 14;
        const col = ['#2f6b2a', '#7a4a12', '#c8a24a', '#1d3f6b', '#8a1d1d', '#d9d4c0', '#3a2a1a', '#b0b8b0'][Math.random() * 8 | 0];
        g.fillStyle = col; g.globalAlpha = 0.9;
        g.fillRect(x, sy - 12 - h * 0.7, w, h * 0.7);
        g.fillRect(x + w * 0.35, sy - 12 - h, w * 0.3, h * 0.32);
        g.globalAlpha = 1; g.fillStyle = 'rgba(255,255,255,0.75)'; g.fillRect(x + 2, sy - 12 - h * 0.45, w - 4, h * 0.18);
        g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 3, sy - 12 - h * 0.68, 2, h * 0.6);
      }
    }
    return this.make(c, true, rep);
  }
};
