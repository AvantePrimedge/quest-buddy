// The two girls and every rendered picture. Pictures are made in 3D ahead of time (tools/art3d) and shipped as small
// image files. Grey areas take a colour here, using a matching mask: red = her clothes, green = skin, blue = hair or scarf.
import * as S from './store.js';
import { pictures, backgrounds, sprites } from './pictures.js';

const TAU = Math.PI * 2;
export const STYLES = [{ id: 'long', name: 'Long' }, { id: 'pony', name: 'Ponytail' }, { id: 'bob', name: 'Short' }, { id: 'curls', name: 'Curls' }, { id: 'scarf', name: 'Headscarf' }];
export const HAIRS = [{ c: '#1b1412', name: 'Black' }, { c: '#3a2216', name: 'Dark brown' }, { c: '#6e4426', name: 'Brown' }, { c: '#a5542a', name: 'Red' }, { c: '#d0a15c', name: 'Blonde' }];
export const SCARVES = [{ c: '#e9c46a', name: 'Gold' }, { c: '#e7d8c4', name: 'Cream' }, { c: '#7d8fd6', name: 'Blue' }, { c: '#c86b8e', name: 'Rose' }, { c: '#3f4756', name: 'Charcoal' }];
export const SKINS = [{ c: '#f0cdb4', name: 'Light' }, { c: '#dba986', name: 'Warm' }, { c: '#bd865e', name: 'Tan' }, { c: '#8f5c3b', name: 'Brown' }, { c: '#5f3b28', name: 'Deep' }];
export const TOPS = [{ c: '#1f8f8a', name: 'Teal' }, { c: '#e2694a', name: 'Coral' }, { c: '#6a63d6', name: 'Violet' }, { c: '#e0a92e', name: 'Gold' }, { c: '#c4487a', name: 'Berry' }];
export const START = [{ name: '', style: 'long', hair: '#3a2216', skin: '#dba986', colour: '#1f8f8a' }, { name: '', style: 'curls', hair: '#1b1412', skin: '#dba986', colour: '#e2694a' }];
let draft = null; // what she is trying on, before she keeps it
export const tryOn = d => { draft = d; };
export const girls = () => draft || S.get().settings.girls || START;
const WHO = ['o', 'y'], outfitIn = w => (w === 'underwater' ? 'dive' : w === 'space' ? 'space' : 'day');

// ---------- loading ----------
const files = new Map();
function file(path) { // an <img> once it has arrived, null until then
  let f = files.get(path); if (!f) { f = { img: new Image(), ok: false, tries: 0 }; files.set(path, f); f.img.onload = () => { f.ok = true; ready.forEach(r => r()); }; f.img.onerror = () => { if (f.tries++ < 2) setTimeout(() => { f.img.src = path; }, 1500 * f.tries); }; f.img.decoding = 'async'; f.img.src = path; }
  return f.ok ? f.img : null;
}
const ready = new Set(); export const onArrive = fn => ready.add(fn);

const num = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// Shade the chosen colour by the light and folds in the grey picture. k is how bright the plain grey is.
function curve(t, k) { const c = num(t); return Array.from({ length: 256 }, (_, i) => { const L = i / 255; return c.map(v => 255 * (L < k ? v * (L / k) ** .9 : v + (1 - v) * Math.min(1, (L - k) / (1 - k)) * .6)); }); }
function dye(img, mask, { top, kTop, skin, hair, kHair }) {
  const c = document.createElement('canvas'), W = c.width = img.naturalWidth, H = c.height = img.naturalHeight, g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(mask, 0, 0, W, H); const m = g.getImageData(0, 0, W, H).data; g.clearRect(0, 0, W, H); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H), p = d.data;
  const T = top && curve(top, kTop), B = hair && curve(hair, kHair), sk = skin && num(skin).map((v, i) => v / [.80, .62, .51][i]);
  for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const r = m[i] / 255, n = m[i + 1] / 255, b = m[i + 2] / 255; if (r + n + b < .03) continue; const L = Math.round(p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11), keep = Math.max(0, 1 - r - n - b), R = p[i], G = p[i + 1], X = p[i + 2];
    for (let j = 0; j < 3; j++) { const v = j === 0 ? R : j === 1 ? G : X; p[i + j] = v * keep + (T ? T[L][j] : v) * r + (sk ? Math.min(255, v * sk[j]) : v) * n + (B ? B[L][j] : v) * b; } }
  g.putImageData(d, 0, 0); return c;
}
// Dyed pictures are kept, and at most one is made per frame so nothing stutters.
// Kept pictures are capped by size (about 120 MB), so an older iPad doesn't run out of memory.
const dyed = new Map(); let lastDye = 0, held = 0; const HOLD = 30e6;
function get(path, key, make) {
  const id = path + key; let c = dyed.get(id); if (c) { dyed.delete(id); dyed.set(id, c); return c; }
  const a = file(path + '.webp'), b = file(path + 'm.webp'); if (!a || !b) return null; const now = performance.now(); if (now - lastDye < 12) return null;
  c = dye(a, b, make()); lastDye = performance.now(); dyed.set(id, c); held += c.width * c.height; while (held > HOLD && dyed.size > 6) { const [old, x] = dyed.entries().next().value; held -= x.width * x.height; dyed.delete(old); } return c;
}

// ---------- the girls ----------
const K_HAIR = { long: .72, bob: .72, pony: .72, curls: .36, scarf: .67 }, K_TOP = { day: .58, dive: .72, space: .74 };
const have = new Set(sprites);
function sprite(i, outfit, pose, wear) { const p = wear || girls()[i]; return !have.has(`${WHO[i]}-${p.style}-${outfit}-${pose}`) ? null : get(`art/girls/${WHO[i]}-${p.style}-${outfit}-${pose}`, p.hair + p.skin + p.colour, () => ({ top: p.colour, kTop: K_TOP[outfit], skin: p.skin, hair: p.hair, kHair: K_HAIR[p.style] })); }
let act = { pose: 'idle', until: 0 }; const clock = () => performance.now() / 1000;
export const react = (pose, secs = 2) => { act = { pose, until: clock() + secs }; };
export const NARROW = .79; // sprite width for a height of 1
// One girl. x is her middle, y the ground under her feet, h how tall the picture is.
export function girl(g, i, x, y, h, { t = 0, outfit = 'day', pose, float = false, still = false, wear } = {}) {
  const now = clock(), p = pose || (act.until > now && (act.pose !== 'wave' || i === 1) ? act.pose : i === 1 && !still && t % 17 > 15.4 ? 'wave' : 'idle'), frame = p === 'wave' ? (Math.sin(t * 9) > 0 ? 'wave1' : 'wave2') : p;
  const img = sprite(i, outfit, frame, wear) || (p === 'wave' && sprite(i, outfit, 'wave1', wear)) || sprite(i, outfit, 'idle', wear); if (!img) return false; const w = h * img.width / img.height, ph = i * 1.9;
  const lift = float ? Math.sin(t * .9 + ph) * h * .018 : p === 'cheer' ? -Math.abs(Math.sin(t * 6 + ph)) * h * .03 : 0, breath = 1 + (still ? 0 : .004 * Math.sin(t * 1.7 + ph)), lean = still ? 0 : (float ? .022 : .006) * Math.sin(t * .8 + ph);
  if (!float) { const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, 'rgba(0,0,0,.42)'); s.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.scale(h * .20, h * .026); g.fillStyle = s; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
  g.save(); g.translate(x, y + lift); g.transform(1, 0, -lean, breath, 0, 0); g.drawImage(img, -w / 2, -h * .967, w, h);
  if (frame === 'idle' && !still && (t + i * 1.7) % 4.6 < .15) { const b = sprite(i, outfit, 'blink', wear); if (b) g.drawImage(b, -w * .2, -h * .967 + h * .04, w * .4, h * .28); }
  g.restore(); return true;
}
// Both girls: hers a little in front, her sister beside her.
export function pair(g, x, y, h, o = {}) { const d = h * .185; girl(g, 1, x + d, y - h * .012, h * .89, o); return girl(g, 0, x - d, y, h, o); }
export function pairIn(world, g, x, y, h, o = {}) { const outfit = outfitIn(world); return pair(g, x, y, h, { outfit, float: outfit !== 'day', ...o }); }
// Head and shoulders of both, for buttons and quiet screens. The picture fades out below the chest.
let soft = null;
export function portrait(g, x, y, s, { t = 0, outfit = 'day', only = null, px = s, ...o } = {}) {
  const D = Math.min(2, window.devicePixelRatio || 1) * px / s, n = Math.round(s * D); if (!soft) soft = document.createElement('canvas'); if (soft.width !== n) soft.width = soft.height = n; const q = soft.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, n); q.setTransform(D, 0, 0, D, 0, 0);
  const suit = outfit !== 'day', H = s * (only === null ? (suit ? 1.75 : 1.95) : 4.5), feet = only === null ? (suit ? 0 : -s * .06) + H * .967 : s * .42 + H * .752; if (only === null) { girl(q, 1, s * .5 + H * .155, feet + H * .03, H * .93, { t, outfit, float: false, ...o }); girl(q, 0, s * .5 - H * .15, feet, H, { t, outfit, float: false, ...o }); } else girl(q, only, s / 2, feet, H, { t, outfit, ...o });
  q.globalCompositeOperation = 'destination-in'; const f = q.createLinearGradient(0, s * .74, 0, s); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, s, s); q.globalCompositeOperation = 'source-over'; g.drawImage(soft, 0, 0, n, n, x - s / 2, y - s / 2, s, s);
}

// ---------- pictures for the games ----------
// Living things move: slices of the picture slide past each other. [axis, how much, how fast, waves, which end moves most]
const SWAY = { fish: ['x', 5, 5, 2.2, -1], whale: ['y', 5, 1.6, 1.6, -1], angler: ['x', 2.5, 3, 2, -1], squid: ['y', 4, 2.4, 2, 1], octopus: ['row', 5, 1.8, 2.4, 1], jelly: ['row', 6, 1.5, 2.4, 1], seahorse: ['row', 3, 1.6, 1.6, 1], manta: ['y', 5, 1.7, 1.1, -1], flag: ['y', 3, 3.2, 1.8, 1] };
export const has = k => k in pictures;
export function picture(g, kind, o = {}) { // drawn in the -100..100 box used by art.js. False until the file arrives.
  const p = pictures[kind], c = o.color || p.c, img = p.m ? get('art/pics/' + kind, c, () => ({ top: c, kTop: p.k || .66 })) : file('art/pics/' + kind + '.webp'); if (!img) return false;
  const W = img.width || img.naturalWidth, s = SWAY[kind], t = o.t || 0; if (!s) { const spin = p.bob === undefined ? 0 : Math.sin(t * 1.1) * p.bob; if (spin) g.rotate(spin); g.drawImage(img, -121, -121, 242, 242); return true; }
  const N = 22, [axis, amp, sp, wv, end] = s, H = img.height || img.naturalHeight;
  if (kind === 'jelly') g.scale(1 + .035 * Math.sin(t * 2.2), 1 - .035 * Math.sin(t * 2.2));
  for (let i = 0; i < N; i++) { const u = i / (N - 1), far = end < 0 ? 1 - u : u, d = Math.sin(t * sp - far * wv * 2.2) * amp * far * far; if (axis === 'row') g.drawImage(img, 0, i * H / N, W, H / N + 1, -121 + d, -121 + i * 242 / N, 242, 242 / N + 1.2); else if (axis === 'y') g.drawImage(img, i * W / N, 0, W / N + 1, H, -121 + i * 242 / N, -121 + d, 242 / N + 1.2, 242); else { const k = 1 + d * .012; g.drawImage(img, i * W / N, 0, W / N + 1, H, -121 + i * 242 / N, -121 * k + d * .5, 242 / N + 1.2, 242 * k); } }
  return true;
}

// ---------- backgrounds ----------
// Each world has three stages: her pearls make it richer. A tall screen has its own picture.
export function scene(world, growth, W, H) { const b = backgrounds[world]; if (!b) return null; const tall = H > W * 1.05 && b.tall, path = `art/worlds/${world}-${tall ? 'p' : Math.min(b.stages - 1, Math.floor(growth / 3))}.webp`; return { path, img: file(path), sky: b.sky }; }
export function paintScene(q, W, H, img) { const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * k, h = img.naturalHeight * k; q.imageSmoothingQuality = 'high'; q.drawImage(img, (W - w) / 2, (H - h) * .62, w, h); }

// A world seen from outside, on the map: its own scene inside the ball.
export function globe(g, id, t) { if (!backgrounds[id]) return false; const im = file(`art/worlds/${id}-s.webp`); if (!im) return false; g.drawImage(im, -118 + Math.sin(t * .22) * 14, -112, 236, 236); return true; }

// Fetch what a world needs before she gets there, then everything else quietly for offline use.
export function warm(world) { const o = outfitIn(world); for (const p of ['idle', 'blink', 'wave1', 'wave2', 'cheer']) for (const i of [0, 1]) { const w = girls()[i]; if (have.has(`${WHO[i]}-${w.style}-${o}-${p}`)) for (const m of ['', 'm']) file(`art/girls/${WHO[i]}-${w.style}-${o}-${p}${m}.webp`); } scene(world, 0, innerWidth, innerHeight); }
export async function keepOffline() {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:') return; await navigator.serviceWorker.ready; const L = [];
  for (const k in pictures) { L.push(`art/pics/${k}.webp`); if (pictures[k].m) L.push(`art/pics/${k}m.webp`); }
  for (const w in backgrounds) { for (let i = 0; i < backgrounds[w].stages; i++) L.push(`art/worlds/${w}-${i}.webp`); L.push(`art/worlds/${w}-s.webp`); if (backgrounds[w].tall) L.push(`art/worlds/${w}-p.webp`); }
  const mine = girls().map((x, i) => `${WHO[i]}-${x.style}-`), first = k => (mine.some(m => k.startsWith(m)) ? 0 : 1); // the girls she made come before the other styles
  for (const k of sprites.slice().sort((a, b) => first(a) - first(b))) L.push(`art/girls/${k}.webp`, `art/girls/${k}m.webp`);
  for (const f of L) { try { await fetch(f); } catch (e) { return; } }
}
