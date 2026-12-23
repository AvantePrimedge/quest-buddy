// One full-screen canvas behind her screens. A scene draws itself and hears her touches.
import { draw } from './art.js';
import * as V from './voice.js';

const cv = document.createElement('canvas'); cv.id = 'stage'; cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const g = cv.getContext('2d');
let W = 0, H = 0, D = 1, scene = null, on = false, t0 = performance.now(), last = 0;
export const look = { x: 0, y: 0 }; // where the buddy is looking
export const size = () => ({ w: W, h: H });
export const now = () => (performance.now() - t0) / 1000;

function fit() { D = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; bgCache.clear(); scene && scene.resize && scene.resize(W, H); }
const bgCache = new Map();
// Paint something expensive once and reuse it.
export function cached(key, paint) {
  if (!bgCache.has(key)) { if (bgCache.size > 6) bgCache.clear(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const q = c.getContext('2d'); q.scale(D, D); paint(q, W, H); bgCache.set(key, c); }
  g.drawImage(bgCache.get(key), 0, 0, W, H);
}
export function setScene(s) { scene = s; show(true); if (s && s.resize) s.resize(W, H); }
export function getScene() { return scene; }
export function show(v) { cv.style.display = v ? 'block' : 'none'; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(loop); } if (!v) on = false; }

// Small animated pictures inside buttons and panels.
const pics = new Set();
export function pic(kind, px = 120, opts = {}) {
  const c = document.createElement('canvas'), d = Math.min(window.devicePixelRatio || 1, 2);
  c.width = c.height = px * d; c.style.width = c.style.height = px + 'px'; c.className = 'pic'; c.setAttribute('aria-hidden', 'true');
  const p = { c, d, px, kind, opts, fresh: true }; pics.add(p); paint(p, now()); return c;
}
function paint(p, t) {
  const q = p.c.getContext('2d'); q.setTransform(p.d, 0, 0, p.d, 0, 0); q.clearRect(0, 0, p.px, p.px);
  const o = typeof p.opts === 'function' ? p.opts(t) : p.opts;
  draw(q, p.kind, p.px / 2, p.px / 2, p.px * .84, { t: t + (o.phase || 0), look, ...o });
}
function loop(ms) {
  if (!on) return; requestAnimationFrame(loop); if (document.hidden) { last = ms; return; }
  const dt = Math.min(.05, (ms - last) / 1000), t = now(); last = ms;
  g.setTransform(D, 0, 0, D, 0, 0);
  if (scene) scene.draw(g, W, H, t, dt);
  for (const p of pics) { if (p.c.isConnected) { p.fresh = false; paint(p, t); } else if (!p.fresh) pics.delete(p); }
}
const at = e => [e.clientX, e.clientY];
cv.addEventListener('pointerdown', e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} aim(e); scene && scene.down && scene.down(...at(e)); });
cv.addEventListener('pointermove', e => { aim(e); scene && scene.move && scene.move(...at(e), e.buttons > 0 || e.pointerType === 'touch'); });
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => scene && scene.up && scene.up(...at(e)));
function aim(e) { look.x = Math.max(-1, Math.min(1, (e.clientX / W - .5) * 2)); look.y = Math.max(-1, Math.min(1, (e.clientY / H - .5) * 2)); }
addEventListener('resize', fit); fit();
export const talking = () => V.isSpeaking();
