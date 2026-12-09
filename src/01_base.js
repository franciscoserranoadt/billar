'use strict';
/* ===================== PIRU BILLAR — base ===================== */
const GAME_ID = 'PiruBillar';
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const V3 = THREE.Vector3;
const isTouch = 'ontouchstart' in window;

function rng(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, y) { let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm2(x, y, o) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 4); i++) { s += a * noise2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }

const Store = {
  get(k, def) {
    try {
      const v = window.Android ? window.Android.load(k) : localStorage.getItem('pb_' + k);
      return v ? JSON.parse(v) : def;
    } catch (e) { return def; }
  },
  set(k, v) {
    const s = JSON.stringify(v);
    try { if (window.Android) window.Android.save(k, s); else localStorage.setItem('pb_' + k, s); } catch (e) { }
  }
};
function vibrate(ms) { if (!Settings.vibrate) return; try { window.Android && window.Android.vibrate(ms | 0); } catch (e) { } }

const Settings = Object.assign({
  quality: 'alta', sound: true, ambience: true, vibrate: true,
  guide: 'completa', scene: 'bar', mode: 'bola8', rival: 'cpu', level: 1, sens: 1, name: 'Jugador'
}, Store.get('settings', {}));
function saveSettings() { Store.set('settings', Settings); }
const Stats = Object.assign({ played: 0, won: 0, best9: 0, pots: 0 }, Store.get('stats', {}));
function saveStats() { Store.set('stats', Stats); }

function el(tag, cls, html, parent) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
}
function canvas2d(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
