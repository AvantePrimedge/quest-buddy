// Draws every picture. Rendered pictures (girls.js) come first; the outline versions below are used for printing,
// for small icons, and while a picture is still arriving.
// Style: deep ocean. Dark bodies, lit edges and living light on a dark background, which is also the
// clearest combination for low vision. No smiling faces; a creature shows it is speaking by pulsing its lights.
const TAU = Math.PI * 2;
const ICE = '#dffaff', CYAN = '#7ff0ff', DEEP = '#031626';

import { make, land as paintLand } from './art-worlds.js';
import * as Girls from './girls.js';

export const COLOURS = [
  { id: 'cyan', c: '#3fdcff', name: 'Ice' }, { id: 'violet', c: '#9d8bff', name: 'Violet' }, { id: 'rose', c: '#ff78c4', name: 'Rose' },
  { id: 'ember', c: '#ff9a4d', name: 'Ember' }, { id: 'gold', c: '#ffd75e', name: 'Gold' }, { id: 'jade', c: '#3ff0b0', name: 'Jade' },
];

const cache = new Map();
function rgb(hex) { if (!cache.has(hex)) { const n = parseInt(hex.slice(1), 16); cache.set(hex, [n >> 16, (n >> 8) & 255, n & 255]); } return cache.get(hex); }
const rgba = (hex, a) => { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; };
const mix = (a, b, k, al = 1) => { const p = rgb(a), q = rgb(b); return `rgba(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',')},${al})`; };
const dark = (c, k = .8) => mix(c, '#02101d', k), lit = (c, k = .55) => mix(c, '#ffffff', k);

// Fill a dark body, then a soft glow and a bright edge. Glow is layered strokes: canvas blur is slow and missing on iPad.
let ink = false; // for printing: black outlines on white, no glow
let small = false; // in buttons, edges are thicker and bodies brighter so shapes still read at a glance
function skin(g, path, c, { glow = 1, edge = 2.6, k = .76, fill } = {}) {
  if (small) { edge *= 1.7; k -= .24; }
  if (ink) { path(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = Math.max(4.5, edge * 1.5); g.strokeStyle = '#000'; g.stroke(); return; }
  g.lineJoin = g.lineCap = 'round';
  if (glow) for (const [w, a] of [[30, .05], [20, .08], [11, .14]]) { path(); g.lineWidth = w; g.strokeStyle = rgba(c, a * glow); g.stroke(); }
  path(); if (!fill) { fill = g.createLinearGradient(0, -80, 0, 80); fill.addColorStop(0, dark(c, k - .2)); fill.addColorStop(.55, dark(c, k + .06)); fill.addColorStop(1, dark(c, k)); }
  g.fillStyle = fill; g.fill(); g.lineWidth = edge; g.strokeStyle = lit(c, .5); g.stroke();
}
// A row of living lights. They ripple slowly, and quickly while the creature speaks.
function lights(g, c, o, pts) {
  if (ink) { for (const [x, y, r] of pts) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#000'; g.fill(); } return; }
  pts.forEach(([x, y, r], i) => { const b = o.talk ? .45 + .55 * Math.sin(o.t * 11 - i * .55) ** 2 : .6 + .4 * Math.sin(o.t * 1.6 - i * .35) ** 2;
    for (const [k, a] of [[3.4, .1], [2.1, .22], [1.25, .5]]) { g.beginPath(); g.arc(x, y, r * k, 0, TAU); g.fillStyle = rgba(c, a * b); g.fill(); }
    g.beginPath(); g.arc(x, y, r * .75, 0, TAU); g.fillStyle = `rgba(255,255,255,${.35 + .65 * b})`; g.fill(); });
}
function eye(g, x, y, r, c, slit) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = lit(c, .72); g.fill(); g.beginPath(); if (slit) g.ellipse(x, y, r * .78, r * .28, 0, 0, TAU); else g.arc(x, y, r * .55, 0, TAU); g.fillStyle = '#010a12'; g.fill(); g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .2, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
// Tapered limb through points.
function limb(g, pts, w0, w1) { const L = [], R = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2, nx = -(b[1] - a[1]) / n * w, ny = (b[0] - a[0]) / n * w; L.push([p[0] + nx, p[1] + ny]); R.unshift([p[0] - nx, p[1] - ny]); }); return () => { g.beginPath(); [...L, ...R].forEach(q => g.lineTo(q[0], q[1])); g.closePath(); }; }

// Each creature lives in a -100..100 box. Side views face right.
const CREATURES = {
  manta(g, c, o) {
    const f = Math.sin(o.t * 1.7) * 12, s = .84; g.save(); g.scale(s, s); g.translate(0, 8); g.rotate(.12);
    const tipY = -34 + f, tipX = 122 - Math.abs(f) * .5;
    const path = () => { g.beginPath(); g.moveTo(-9, -47); g.bezierCurveTo(-13, -58, -20, -68, -15, -76); g.bezierCurveTo(-26, -72, -29, -56, -25, -43); g.bezierCurveTo(-48, -34, -78, -22 + f * .3, -tipX, tipY); g.bezierCurveTo(-104, -10 + f * .6, -72, 12, -42, 24); g.bezierCurveTo(-26, 32, -14, 44, 0, 60); g.bezierCurveTo(14, 44, 26, 32, 42, 24); g.bezierCurveTo(72, 12, 104, -10 + f * .6, tipX, tipY); g.bezierCurveTo(78, -22 + f * .3, 48, -34, 25, -43); g.bezierCurveTo(29, -56, 26, -72, 15, -76); g.bezierCurveTo(20, -68, 13, -58, 9, -47); g.quadraticCurveTo(0, -51, -9, -47); g.closePath(); };
    g.beginPath(); g.moveTo(0, 56); g.bezierCurveTo(4 + f * .3, 78, -6 - f * .3, 92, 5, 116); g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = lit(c, .3); g.stroke();
    skin(g, path, c); g.save(); path(); g.clip(); const q = g.createRadialGradient(0, -16, 3, 0, -10, 62); q.addColorStop(0, rgba(c, .5)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-126, -80, 252, 150);
    g.fillStyle = 'rgba(232,250,255,.92)'; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 12, -36); g.bezierCurveTo(k * 30, -36, k * 50, -25, k * 62, -17 + f * .2); g.bezierCurveTo(k * 44, -14, k * 24, -14, k * 14, -22); g.closePath(); g.fill(); } g.restore();
    const L = []; for (const k of [-1, 1]) for (let i = 0; i < 9; i++) { const u = i / 8; L.push([k * (24 + u * 82), 8 - u * 32 + Math.sin(u * 3.1) * 10 + f * u * u * .8, 3 - u * 1.4]); } lights(g, c, o, L);
    for (const k of [-1, 1]) { g.beginPath(); g.ellipse(k * 24.6, -45, 3, 1.7, k * .7, 0, TAU); g.fillStyle = ICE; g.fill(); } g.restore();
  },
  octopus(g, c, o) {
    const arm = i => { const a = 1.15 - i * .33, base = [-14 + i * 6.2, 22 + (i % 2) * 5], P = []; for (let k = 0; k <= 9; k++) { const u = k / 9, r = u * 86, w = Math.sin(o.t * 1.6 + i * .9 - u * 4) * 13 * u, th = 1.57 + a * (1 - u * .25) + Math.sin(i * 2.1) * u * u * .9; P.push([base[0] + Math.cos(th) * r * .95 + w, base[1] + Math.sin(th) * r * .74]); } return P; };
    for (const i of [0, 7, 1, 6, 2, 5, 3, 4]) { const P = arm(i); skin(g, limb(g, P, 17, 2), c, { glow: .5, edge: 2, k: i % 2 ? .7 : .8 }); P.slice(2, 8).forEach((p, k) => { g.beginPath(); g.arc(p[0], p[1], 2.7 - k * .3, 0, TAU); g.fillStyle = rgba(c, .75); g.fill(); }); }
    const b = Math.sin(o.t * 1.4) * 2; const path = () => { g.beginPath(); g.moveTo(-30, 30); g.bezierCurveTo(-40, 12, -34, 2, -40, -14); g.bezierCurveTo(-60, -62 - b, -22, -100 - b, 8, -92 - b); g.bezierCurveTo(46, -86, 50, -40, 34, -10); g.bezierCurveTo(30, 4, 38, 14, 32, 30); g.quadraticCurveTo(2, 44, -30, 30); g.closePath(); };
    skin(g, path, c); g.save(); path(); g.clip(); for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse(-30 + (i * 37 % 66), -78 + (i * 23 % 62), 4 + i % 4, 3 + i % 3, i, 0, TAU); g.fillStyle = rgba(c, .16); g.fill(); } g.restore();
    lights(g, c, o, [[-18, -66, 3], [-4, -74, 2.6], [12, -72, 2.6], [24, -58, 2.4], [-24, -46, 2.6]]); eye(g, -16, 6, 8.5, c, true); eye(g, 19, 6, 8.5, c, true);
  },
  turtle(g, c, o) {
    const f = Math.sin(o.t * 1.6) * .32;
    const fin = (x, y, r, l, w) => { g.save(); g.translate(x, y); g.rotate(r); skin(g, () => { g.beginPath(); g.moveTo(0, -w * .5); g.bezierCurveTo(l * .4, -w, l * .85, -w * .5, l, w * .5); g.bezierCurveTo(l * .7, w * .55, l * .3, w * .8, 0, w * .55); g.closePath(); }, c, { glow: .5, edge: 2, k: .66 }); g.restore(); };
    fin(24, -20, -1.9 - f, 54, 17); fin(-58, 10, 2.7 + f * .5, 32, 14); fin(-52, 22, 2.1 - f * .5, 32, 14);
    skin(g, () => { g.beginPath(); g.moveTo(50, -14); g.bezierCurveTo(60, -30, 84, -34, 94, -20); g.bezierCurveTo(99, -12, 97, -6, 92, -4); g.bezierCurveTo(80, 6, 64, 10, 48, 8); g.closePath(); }, c, { glow: .6, k: .62 });
    const shell = () => { g.beginPath(); g.moveTo(60, 0); g.bezierCurveTo(44, -48, -28, -54, -72, 14); g.bezierCurveTo(-40, 38, 36, 38, 60, 0); g.closePath(); }; skin(g, shell, c);
    g.save(); shell(); g.clip(); g.lineWidth = 2.2; g.strokeStyle = rgba(c, .75); g.beginPath(); for (const [x0, x1, x2] of [[34, 16, 26], [4, -8, 2], [-28, -34, -26]]) { g.moveTo(x0, -40); g.lineTo(x1, -14); g.lineTo(x2, 12); g.lineTo(x1 - 6, 36); } g.moveTo(62, -10); g.lineTo(16, -14); g.lineTo(-8, -14); g.lineTo(-34, -14); g.lineTo(-70, 0); g.moveTo(56, 10); g.lineTo(26, 12); g.lineTo(2, 12); g.lineTo(-26, 12); g.lineTo(-66, 18); g.stroke(); g.restore();
    fin(28, 16, 1.25 + f, 66, 20); lights(g, c, o, [[38, 0, 2.6], [10, -1, 3], [-18, -1, 3], [-44, 2, 2.4]]); eye(g, 80, -18, 4.6, c); g.beginPath(); g.moveTo(94, -9); g.quadraticCurveTo(84, -6, 76, -7); g.lineWidth = 1.8; g.strokeStyle = lit(c); g.stroke();
  },
  jelly(g, c, o) {
    const p = Math.sin(o.t * 1.9), s = 1 + p * .05; const q = g.createRadialGradient(0, -34, 6, 0, -30, 96); q.addColorStop(0, rgba(c, .34)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-100, -126, 200, 200);
    g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 11; i++) { const x = -40 + i * 8; g.beginPath(); g.moveTo(x, -12); for (let k = 1; k <= 8; k++) g.lineTo(x + Math.sin(o.t * 1.5 - k * .6 + i) * k * 1.7, -12 + k * (10 + (i * 7 % 5))); g.lineWidth = 1.8; g.strokeStyle = rgba(c, .7); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = -15 + i * 10; g.beginPath(); g.moveTo(x, -12); for (let k = 1; k <= 14; k++) g.lineTo(x + Math.sin(o.t * 1.8 - k * .75 + i) * (3 + k * .3), -12 + k * 5.6); g.lineWidth = 6.5 - i * .5; g.strokeStyle = mix(c, '#ffffff', .6, .7); g.stroke(); }
    const path = () => { const w = 50 * s, h = 92 / s; g.beginPath(); g.moveTo(-w, -12); g.bezierCurveTo(-w - 5, -12 - h, w + 5, -12 - h, w, -12); for (let i = 0; i < 8; i++) { const a = w - i * w / 4; g.quadraticCurveTo(a - w / 8, -3, a - w / 4, -12); } g.closePath(); };
    const f = g.createRadialGradient(-12, -52, 4, 0, -36, 64); f.addColorStop(0, 'rgba(255,255,255,.85)'); f.addColorStop(.4, rgba(c, .62)); f.addColorStop(1, mix(c, '#04203a', .6, .7)); skin(g, path, c, { fill: f });
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 5, -72); g.quadraticCurveTo(i * 14, -48, i * 14.5 * s, -14); g.lineWidth = 1.6; g.strokeStyle = 'rgba(255,255,255,.45)'; g.stroke(); }
    lights(g, c, o, Array.from({ length: 7 }, (_, i) => [-42 + i * 14, -12, 2.4]));
  },
  whale(g, c, o) {
    g.save(); g.scale(.55, .55); g.translate(18, 0); g.rotate(Math.sin(o.t * .9) * .035); const f = Math.sin(o.t * 1.3) * 12;
    const path = () => { g.beginPath(); g.moveTo(150, 2); g.bezierCurveTo(140, -30, 96, -46, 48, -44); g.bezierCurveTo(20, -43, 0, -40, -20, -36); g.lineTo(-34, -50); g.lineTo(-42, -31); g.bezierCurveTo(-80, -20, -112, -9 + f * .3, -140, -10 + f); g.bezierCurveTo(-156, -30 + f, -172, -38 + f * 1.5, -192, -36 + f * 1.8); g.bezierCurveTo(-182, -20 + f * 1.4, -176, -10 + f, -166, -4 + f); g.bezierCurveTo(-178, 6 + f, -186, 16 + f * 1.4, -192, 32 + f * 1.8); g.bezierCurveTo(-170, 26 + f * 1.4, -152, 14 + f, -138, 4 + f); g.bezierCurveTo(-100, 17, -60, 34, -10, 42); g.bezierCurveTo(60, 52, 134, 40, 150, 2); g.closePath(); };
    skin(g, path, c, { edge: 4.4 }); g.save(); path(); g.clip(); g.lineWidth = 2.6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(150, 10 + i * 5); g.quadraticCurveTo(80, 18 + i * 6, -4, 16 + i * 5); g.strokeStyle = i ? rgba(c, .5) : lit(c, .6); g.stroke(); } g.restore();
    skin(g, () => { g.beginPath(); g.moveTo(66, 22); g.bezierCurveTo(56, 56, 26, 88 + f * .6, -16, 102 + f); g.bezierCurveTo(-6, 72, 8, 44, 32, 26); g.closePath(); }, c, { edge: 3.6, glow: .5, k: .68 });
    lights(g, c, o, Array.from({ length: 9 }, (_, i) => [88 - i * 22, -24 + i * i * .28, 4.6 - i * .25])); eye(g, 100, 4, 6.4, c); g.restore();
  },
  angler(g, c, o) { // jaw opens with o.open, belly glows brighter with o.puff
    const op = o.open ? 1 : 0, p = o.puff || 0; g.save(); g.translate(-6, 6); g.scale(1 + p * .16, 1 + p * .16);
    skin(g, () => { g.beginPath(); g.moveTo(-54, -4); const w = Math.sin(o.t * 3) * 7; g.lineTo(-92, -28 + w); g.lineTo(-82, w); g.lineTo(-92, 28 + w); g.lineTo(-54, 14); g.closePath(); }, c, { glow: .5, k: .68 });
    const path = () => { g.beginPath(); g.moveTo(68, -14 - op * 10); g.bezierCurveTo(54, -52, 6, -68, -28, -46); g.bezierCurveTo(-52, -30, -62, -10, -58, 6); g.bezierCurveTo(-48, 46, 10, 66, 44, 48 + op * 12); g.lineTo(74, 22 + op * 26); g.quadraticCurveTo(44, 20 + op * 14, 26, 8); g.quadraticCurveTo(44, -4 - op * 6, 68, -14 - op * 10); g.closePath(); };
    skin(g, path, c); g.fillStyle = '#01060c'; g.beginPath(); g.moveTo(68, -14 - op * 10); g.quadraticCurveTo(44, -4 - op * 6, 26, 8); g.quadraticCurveTo(44, 20 + op * 14, 74, 22 + op * 26); g.quadraticCurveTo(66, 4, 68, -14 - op * 10); g.fill();
    g.fillStyle = '#f2fdff'; for (let i = 0; i < 5; i++) { const x = 64 - i * 8, yu = -11 - op * 9 + i * (3.2 + op * 1.2), yd = 21 + op * 24 - i * (2.2 + op * 3.4); g.beginPath(); g.moveTo(x - 3, yu); g.lineTo(x + 3, yu - 1.4); g.lineTo(x + 1, yu + 13 - i); g.fill(); g.beginPath(); g.moveTo(x - 1, yd); g.lineTo(x + 5, yd + 1); g.lineTo(x + 1, yd - 13 + i); g.fill(); }
    skin(g, () => { g.beginPath(); g.moveTo(-10, 18); g.quadraticCurveTo(-34, 14, -42, 34 + Math.sin(o.t * 4) * 5); g.quadraticCurveTo(-22, 40, -6, 32); g.closePath(); }, c, { glow: 0, edge: 2, k: .6 });
    const lx = 74 + Math.sin(o.t * 1.4) * 5, ly = -66 + Math.cos(o.t * 1.4) * 4; g.beginPath(); g.moveTo(8, -54); g.bezierCurveTo(14, -96, 62, -100, lx, ly); g.lineWidth = 3; g.strokeStyle = lit(c, .3); g.stroke(); lights(g, '#ffe58a', o, [[lx, ly, 8 + p * 3]]);
    lights(g, c, o, Array.from({ length: 6 }, (_, i) => [-34 + i * 12, 24 + Math.sin(i / 5 * 3.1) * 14, 2.4 + p * 1.6])); eye(g, 30, -24, 8, c); g.restore();
  },
  crab(g, c, o) {
    const w = Math.sin(o.t * 2.4); for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) { const y = 14 + i * 7, k = Math.sin(o.t * 4 + i * 1.6) * 3; skin(g, limb(g, [[s * 38, y], [s * (68 - i * 3), y - 12 + i * 7 + k], [s * (90 - i * 9), y + 22 + i * 7]], 9, 2), c, { glow: .3, edge: 1.8, k: .64 }); }
      skin(g, limb(g, [[s * 36, 0], [s * 64, -8], [s * 66, -30]], 13, 11), c, { glow: .4, edge: 2, k: .66 });
      g.save(); g.translate(s * 64, -34); g.scale(s, 1); g.rotate(-.2 + w * .1); skin(g, () => { g.beginPath(); g.moveTo(-8, 8); g.bezierCurveTo(-24, -14, -18, -42, 2, -54); g.quadraticCurveTo(-4, -34, 3, -24); g.lineTo(7, -20); g.quadraticCurveTo(12, -34, 25, -40); g.bezierCurveTo(30, -20, 24, 2, 8, 10); g.closePath(); }, c, { glow: .6 }); g.restore();
      g.beginPath(); g.moveTo(s * 13, -8); g.lineTo(s * 15, -22); g.lineWidth = 4; g.strokeStyle = lit(c, .2); g.stroke(); eye(g, s * 15, -25, 5, c); }
    skin(g, () => { g.beginPath(); g.moveTo(-52, 2); g.lineTo(-34, -14); g.quadraticCurveTo(0, -22, 34, -14); g.lineTo(52, 2); g.quadraticCurveTo(44, 38, 18, 42); g.lineTo(-18, 42); g.quadraticCurveTo(-44, 38, -52, 2); g.closePath(); }, c); lights(g, c, o, [[-28, 6, 2.8], [-14, 14, 2.8], [0, 17, 3], [14, 14, 2.8], [28, 6, 2.8]]);
  },
  fish(g, c, o) {
    const w = Math.sin(o.t * 5) * 9; skin(g, () => { g.beginPath(); g.moveTo(-52, 0); g.quadraticCurveTo(-72, -12, -92, -38 + w); g.quadraticCurveTo(-78, w * .6, -92, 38 + w); g.quadraticCurveTo(-72, 12, -52, 0); g.closePath(); }, c, { glow: .5, k: .6 });
    const path = () => { g.beginPath(); g.moveTo(92, 4); g.bezierCurveTo(70, -26, 40, -40, 8, -42); g.bezierCurveTo(-8, -58, -26, -50, -30, -34); g.bezierCurveTo(-44, -18, -52, -8, -60, 0); g.bezierCurveTo(-46, 14, -30, 30, -10, 34); g.lineTo(-14, 50); g.lineTo(14, 36); g.bezierCurveTo(50, 34, 78, 22, 92, 4); g.closePath(); }; skin(g, path, c);
    g.save(); path(); g.clip(); for (const x of [38, 4, -28]) { g.beginPath(); g.moveTo(x, -60); g.quadraticCurveTo(x + 14, 0, x - 2, 60); g.lineWidth = 9; g.strokeStyle = rgba(c, .55); g.stroke(); } g.restore(); lights(g, c, o, Array.from({ length: 7 }, (_, i) => [54 - i * 16, 2 + i * .2, 2])); eye(g, 64, -8, 6.4, c);
  },
  squid(g, c, o) {
    g.save(); g.rotate(-.5); for (let i = 0; i < 8; i++) { const y = -15 + i * 4.4, P = Array.from({ length: 7 }, (_, k) => [28 + k * (i === 2 || i === 5 ? 12 : 8.4), y + Math.sin(o.t * 2.4 + i - k * .7) * k * 1.5 + (i - 3.5) * k * .9]); skin(g, limb(g, P, 7, 1.6), c, { glow: .25, edge: 1.6, k: .62 }); }
    skin(g, () => { g.beginPath(); g.moveTo(-94, 0); g.bezierCurveTo(-74, -20, -66, -44, -50, -44); g.quadraticCurveTo(-48, -28, -34, -21); g.bezierCurveTo(-8, -24, 14, -22, 34, -17); g.lineTo(34, 17); g.bezierCurveTo(14, 22, -8, 24, -34, 21); g.quadraticCurveTo(-48, 28, -50, 44); g.bezierCurveTo(-66, 44, -74, 20, -94, 0); g.closePath(); }, c); lights(g, c, o, Array.from({ length: 6 }, (_, i) => [-60 + i * 13, 0, 2.6])); eye(g, 25, 2, 6.6, c); g.restore();
  },
  seahorse(g, c, o) {
    const s = Math.sin(o.t * 1.5) * 3; g.save(); g.translate(0, 2); const P = []; for (let k = 0; k <= 22; k++) { const u = k / 22; P.push(u < .62 ? [8 - Math.sin(u * 5.1) * 24 + s * u, -52 + u * 152] : [(() => { const a = (u - .62) * 15.5; return -2 + s + Math.sin(a + .2) * 17 * (1 - (u - .62) * 1.6); })(), 42 + (1 - Math.cos((u - .62) * 15.5)) * 19 * (1 - (u - .62) * 1.2) + 0]); }
    skin(g, () => { g.beginPath(); g.moveTo(-30, -20); const w = Math.sin(o.t * 9) * 4; g.quadraticCurveTo(-58, -14 + w, -50, 14 + w); g.quadraticCurveTo(-38, 16, -26, 10); g.closePath(); }, c, { glow: .4, k: .5, edge: 2 });
    skin(g, limb(g, P, 34, 4), c); g.lineWidth = 1.8; g.strokeStyle = rgba(c, .7); for (let k = 3; k < 14; k++) { const p = P[k], w = 14 - k * .7; g.beginPath(); g.moveTo(p[0] - w, p[1] - 2); g.quadraticCurveTo(p[0], p[1] + 5, p[0] + w, p[1] - 2); g.stroke(); }
    skin(g, () => { g.beginPath(); g.moveTo(-14, -48); g.bezierCurveTo(-18, -74, -6, -84, -4, -98); g.lineTo(3, -86); g.lineTo(12, -96); g.lineTo(14, -82); g.bezierCurveTo(28, -80, 32, -72, 34, -66); g.lineTo(66, -54); g.lineTo(69, -44); g.lineTo(36, -48); g.bezierCurveTo(28, -36, 0, -30, -14, -48); g.closePath(); }, c); lights(g, c, o, [4, 7, 10].map(k => [P[k][0] + 8, P[k][1], 2.4])); eye(g, 16, -63, 5.6, c); g.restore();
  },
  // ---- space. Side views face right or up. ----
  rocket(g, c, o) {
    const fire = .35 + .65 * (o.puff || (o.talk ? .7 : .25)), fl = 1 + Math.sin(o.t * 23) * .1; g.save(); g.translate(0, -12); g.rotate(Math.sin(o.t * 1.1) * .03);
    if (!ink) for (const [w, a, col] of [[1.5, .22, '#ff7a3c'], [1, .75, '#ff9a4d'], [.5, 1, '#fff3c4']]) { g.beginPath(); g.moveTo(-17 * w, 64); g.quadraticCurveTo(-14 * w, 64 + 46 * fire * fl, 0, 64 + 62 * fire * fl * Math.min(1, w + .2)); g.quadraticCurveTo(14 * w, 64 + 46 * fire * fl, 17 * w, 64); g.closePath(); g.fillStyle = rgba(col, a); g.fill(); }
    for (const k of [-1, 1]) skin(g, () => { g.beginPath(); g.moveTo(k * 26, 14); g.quadraticCurveTo(k * 58, 30, k * 56, 74); g.quadraticCurveTo(k * 42, 56, k * 24, 54); g.closePath(); }, c, { glow: .5, k: .35 });
    skin(g, () => { g.beginPath(); g.moveTo(0, -88); g.bezierCurveTo(38, -54, 38, 10, 22, 60); g.lineTo(-22, 60); g.bezierCurveTo(-38, 10, -38, -54, 0, -88); g.closePath(); }, '#cfe4f5', { k: .5 });
    g.beginPath(); g.moveTo(-22, -54); g.quadraticCurveTo(0, -46, 22, -54); g.moveTo(-29, 26); g.quadraticCurveTo(0, 34, 29, 26); g.lineWidth = 3; g.strokeStyle = ink ? '#000' : lit(c, .2); g.stroke(); skin(g, () => { g.beginPath(); g.arc(0, -20, 14, 0, TAU); }, c, { glow: .6, k: .1 }); if (!ink) lights(g, c, o, [[0, 6, 3], [0, 16, 2.6]]); g.restore();
  },
  astronaut(g, c, o) {
    const s = Math.sin(o.t * 1.2); g.save(); g.scale(.95, .95); g.rotate(s * .06); const suit = '#dfeaf4', part = (pts, a, b) => skin(g, limb(g, pts, a, b), suit, { glow: .4, k: .42, edge: 2.4 });
    skin(g, () => rr(g, -40, -26, 80, 60, 12), suit, { glow: .5, k: .6 }); part([[-24, -14], [-54, 2 + s * 5], [-66, 30 + s * 9]], 27, 19); part([[24, -14], [54, -10 - s * 6], [72, -34 - s * 9]], 27, 19); part([[-13, 36], [-20, 64], [-24, 92 + s * 3]], 31, 23); part([[13, 36], [22, 62], [32, 88 - s * 3]], 31, 23);
    skin(g, () => rr(g, -29, -24, 58, 70, 16), suit, { k: .34 }); skin(g, () => { g.beginPath(); g.arc(0, -56, 36, 0, TAU); }, suit, { k: .3 }); skin(g, () => { g.beginPath(); g.ellipse(3, -55, 25, 21, 0, 0, TAU); }, c, { glow: .7, k: .55 });
    if (!ink) { g.beginPath(); g.ellipse(-5, -63, 9, 5, -.5, 0, TAU); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); } skin(g, () => rr(g, -15, 0, 30, 17, 4), c, { glow: 0, k: .4, edge: 2 }); lights(g, c, o, [[-7, 8, 2.4], [7, 8, 2.4]]); g.restore();
  },
  planet(g, c, o) { const ring = (a, b) => { for (const [r, w, al] of [[92, 8, .85], [77, 4, .5]]) { g.beginPath(); g.ellipse(0, 0, r, r * .25, -.3, a, b); g.lineWidth = ink ? 4 : w; g.strokeStyle = ink ? '#000' : lit(c, .55).replace(',1)', `,${al})`); g.stroke(); } }; ring(Math.PI, TAU); ball(g, c, 52, () => bands(g, c, 52, 6)); ring(0, Math.PI); },
  jupiter(g, c, o) { ball(g, c, 80, () => { bands(g, c, 80, 9); g.beginPath(); g.ellipse(28, 26, 17, 10, -.1, 0, TAU); g.fillStyle = 'rgba(214,82,46,.9)'; g.fill(); }); },
  mars(g, c, o) { ball(g, c, 74, () => { spots(g, 74, 'rgba(70,16,10,.5)', 11, 4, 19); g.beginPath(); g.ellipse(6, -70, 30, 11, .1, 0, TAU); g.fillStyle = 'rgba(255,244,236,.9)'; g.fill(); }); },
  luna(g, c, o) { ball(g, c, 76, () => spots(g, 76, 'rgba(40,58,84,.5)', 17, 4, 16)); },
  earth(g, c, o) { ball(g, c, 76, () => { g.fillStyle = '#3f9c62'; for (const [x, y, a, b, r] of [[-30, -30, 27, 19, .5], [-14, 20, 13, 29, .2], [34, -20, 24, 28, -.3], [46, 34, 17, 12, .2]]) { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); g.fill(); } g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 6; g.lineCap = 'round'; for (const [x, y, l] of [[-50, -4, 40], [4, 46, 46], [2, -52, 38]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 8, x + l, y); g.stroke(); } }); },
  sun(g, c, o) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + o.t * .05, r = 80 + (i % 2) * 14 + Math.sin(o.t * 1.4 + i) * 3; g.beginPath(); g.moveTo(Math.cos(a) * 64, Math.sin(a) * 64); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = ink ? '#000' : rgba(c, .8); g.stroke(); } skin(g, () => { g.beginPath(); g.arc(0, 0, 52, 0, TAU); }, c, { glow: 1.6, k: 0, edge: 3 }); },
  comet(g, c, o) { if (!ink) for (const [w, a] of [[34, .16], [22, .3], [11, .6]]) { const q = g.createLinearGradient(50, 0, -96, 0); q.addColorStop(0, rgba(c, a)); q.addColorStop(1, rgba(c, 0)); g.beginPath(); g.moveTo(50, -w); g.quadraticCurveTo(-20, -w * .7 + Math.sin(o.t * 2) * 5, -98, -w * .2); g.quadraticCurveTo(-20, w * .9 + Math.sin(o.t * 2) * 5, 50, w); g.closePath(); g.fillStyle = q; g.fill(); } else { g.lineWidth = 5; g.strokeStyle = '#000'; g.lineCap = 'round'; for (const y of [-20, 0, 20]) { g.beginPath(); g.moveTo(16, y); g.lineTo(-88 + Math.abs(y), y * 1.3); g.stroke(); } } g.save(); g.translate(52, 0); ball(g, c, 32, () => spots(g, 32, 'rgba(20,50,80,.45)', 6, 3, 7)); g.restore(); },
  station(g, c, o) { g.save(); g.rotate(-.18 + Math.sin(o.t * .5) * .05); for (const k of [-1, 1]) for (const y of [-34, 34]) { skin(g, () => rr(g, k * 66 - 27, y - 28, 54, 56, 3), '#5b8cff', { glow: .4, k: .5, edge: 2.4 }); g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(k * 66 - 27, y + i * 14); g.lineTo(k * 66 + 27, y + i * 14); } g.moveTo(k * 66, y - 28); g.lineTo(k * 66, y + 28); g.lineWidth = 1.6; g.strokeStyle = ink ? '#000' : 'rgba(190,215,255,.6)'; g.stroke(); } skin(g, () => rr(g, -92, -6, 184, 12, 4), '#cfe4f5', { glow: .3, k: .45, edge: 2 }); skin(g, () => rr(g, -19, -52, 38, 104, 15), '#cfe4f5', { k: .4 }); lights(g, c, o, [[0, -32, 4], [0, -12, 4], [0, 12, 4], [0, 32, 4]]); g.restore(); },
  telescope(g, c, o) { g.lineCap = 'round'; for (const x of [-34, 0, 34]) { g.beginPath(); g.moveTo(0, 14); g.lineTo(x, 88); g.lineWidth = 7; g.strokeStyle = ink ? '#000' : '#a9c3d6'; g.stroke(); } g.save(); g.rotate(-.5); skin(g, () => rr(g, -62, -25, 90, 38, 7), c, { k: .4 }); skin(g, () => rr(g, 24, -33, 46, 54, 7), c, { k: .25 }); skin(g, () => rr(g, -84, -16, 24, 20, 4), c, { glow: .4, k: .5 }); g.restore(); },
  flag(g, c, o) { const w = Math.sin(o.t * 2) * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-52, -84); g.lineTo(-52, 90); g.lineWidth = 8; g.strokeStyle = ink ? '#000' : '#dceaf5'; g.stroke(); skin(g, () => { g.beginPath(); g.moveTo(-48, -80); g.bezierCurveTo(-10, -96 + w, 26, -64 - w, 76, -78); g.lineTo(76, 0); g.bezierCurveTo(26, 14 - w, -10, -18 + w, -48, -2); g.closePath(); }, c, { k: .3 }); },
  tank(g, c, o) { for (const x of [-30, 30]) { skin(g, () => rr(g, x - 26, -52, 52, 132, 24), c, { k: .4 }); skin(g, () => rr(g, x - 9, -74, 18, 24, 4), '#cfe4f5', { glow: .3, k: .4 }); } g.beginPath(); g.moveTo(-30, -74); g.quadraticCurveTo(0, -98, 30, -74); g.lineWidth = 7; g.strokeStyle = ink ? '#000' : '#cfe4f5'; g.stroke(); skin(g, () => rr(g, -58, 0, 116, 18, 4), '#cfe4f5', { glow: .2, k: .5 }); },
  rover(g, c, o) { for (const x of [-58, 0, 58]) { skin(g, () => { g.beginPath(); g.arc(x, 58, 23, 0, TAU); }, '#9db4c6', { glow: .3, k: .62 }); g.beginPath(); g.arc(x, 58, 8, 0, TAU); g.fillStyle = ink ? '#000' : '#dceaf5'; g.fill(); } skin(g, () => rr(g, -76, -8, 152, 44, 9), c, { k: .4 }); g.beginPath(); g.moveTo(38, -8); g.lineTo(38, -56); g.lineWidth = 8; g.strokeStyle = ink ? '#000' : '#cfe4f5'; g.stroke(); skin(g, () => rr(g, 14, -86, 54, 32, 7), '#cfe4f5', { k: .4 }); lights(g, c, o, [[30, -70, 5], [51, -70, 5]]); skin(g, () => rr(g, -72, -28, 70, 16, 3), '#5b8cff', { glow: .3, k: .4 }); },
  star(g, c, o) {
    g.save(); g.rotate(Math.sin(o.t * .7) * .1); const path = () => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU, b = a + TAU / 10, m = Math.sin(o.t * 1.2 + i) * .1; const tx = Math.cos(a + m) * 94, ty = Math.sin(a + m) * 94; if (!i) g.moveTo(Math.cos(a - TAU / 10) * 28, Math.sin(a - TAU / 10) * 28); g.quadraticCurveTo(Math.cos(a - .24) * 58, Math.sin(a - .24) * 58, tx - Math.sin(-a) * 0 + Math.cos(a - 1.57) * 5, ty + Math.sin(a - 1.57) * 5); g.lineTo(tx + Math.cos(a + 1.57) * 5, ty + Math.sin(a + 1.57) * 5); g.quadraticCurveTo(Math.cos(a + .24) * 58, Math.sin(a + .24) * 58, Math.cos(b) * 28, Math.sin(b) * 28); } g.closePath(); }; skin(g, path, c);
    const L = [[0, 0, 4]]; for (let k = 1; k < 5; k++) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i / 5 * TAU; L.push([Math.cos(a) * k * 18, Math.sin(a) * k * 18, 3 - k * .35]); } lights(g, c, o, L); g.restore();
  },
};
CREATURES.ray = CREATURES.manta;
// A round world, lit from the upper left. detail() paints inside it.
function ball(g, c, r, detail) {
  const path = () => { g.beginPath(); g.arc(0, 0, r, 0, TAU); }; const q = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.1); q.addColorStop(0, lit(c, .5)); q.addColorStop(.5, c); q.addColorStop(1, dark(c, .72)); skin(g, path, c, { fill: q });
  if (ink) { for (const [x, y, k] of [[-.35, -.2, .2], [.3, .25, .26], [.15, -.5, .12], [-.2, .5, .13]]) { g.beginPath(); g.arc(x * r, y * r, k * r, 0, TAU); g.lineWidth = 4; g.stroke(); } return; }
  g.save(); path(); g.clip(); detail(); const s = g.createRadialGradient(-r * .4, -r * .45, r * .3, 0, 0, r * 1.15); s.addColorStop(0, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(1,4,20,.7)'); g.fillStyle = s; g.fillRect(-r, -r, r * 2, r * 2); g.restore();
}
function bands(g, c, r, n) { for (let i = 0; i < n; i += 2) { const y = -r + (i + .5) * 2 * r / n; g.beginPath(); g.moveTo(-r, y); g.bezierCurveTo(-r * .3, y + 5, r * .3, y - 3, r, y + 2); g.lineWidth = 2 * r / n * .8; g.strokeStyle = dark(c, .34); g.stroke(); } }
function spots(g, r, col, n, a, b) { for (let i = 0; i < n; i++) { const an = i * 2.4, d = r * Math.sqrt((i + .4) / n) * .92, k = a + (i * 7 % (b - a)); g.beginPath(); g.arc(Math.cos(an) * d, Math.sin(an) * d, k, 0, TAU); g.fillStyle = col; g.fill(); g.beginPath(); g.arc(Math.cos(an) * d + k * .12, Math.sin(an) * d + k * .16, k, .3, 2.2); g.lineWidth = 1.8; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke(); } }

// ---------- line icons, drawn on a 48-unit grid ----------
const I = {
  listen: 'M4 20v8M12 13v22M20 6v36M28 14v20M36 9v30M44 19v10', create: 'M24 5a19 19 0 1 0 .01 0M24 5c10 9 10 29 0 38M24 5c-10 9-10 29 0 38M5 24c9-10 29-10 38 0M5 24c9 10 29 10 38 0', story: 'M24 12c-5-4-12-5-19-4v29c7-1 14 0 19 4 5-4 12-5 19-4V8c-7-1-14 0-19 4zM24 12v29', feed: 'M5 24c7-11 21-13 31-3l8-7v20l-8-7C26 37 12 35 5 24zM22 17c3 4 3 10 0 14M14.5 21.5v.5',
  sunrise: 'M4 36h40M12 36a12 12 0 0 1 24 0M24 8v8M8 17l5 5M40 17l-5 5M3 29h4M41 29h4', moon: 'M38 29A17 17 0 1 1 20 8a14 14 0 0 0 18 21zM36 8v8M32 12h8', broom: 'M8 24l10 10L41 9M6 40h36', more: 'M24 5l5.5 12.5L43 19 33 28l3 14-12-7-12 7 3-14L5 19l13.500-1.500z', lock: 'M11 22h26v20H11zM16 22v-7a8 8 0 0 1 16 0v7M24 30v5', chest: 'M5 22h38v18H5zM5 22v-4a10 10 0 0 1 10-10h18a10 10 0 0 1 10 10v4M20 20h8v9h-8z',
  tick: 'M7 25l12 12L41 11', full: 'M3 14h36v20H3zM44 20v8M10 20v8M17 20v8M24 20v8M31 20v8', half: 'M3 14h36v20H3zM44 20v8M10 20v8M17 20v8', low: 'M3 14h36v20H3zM44 20v8M10 20v8',
  wave: 'M3 15q5.250-8 10.500 0t10.500 0 10.500 0 10.500 0M3 26q5.250-8 10.500 0t10.500 0 10.500 0 10.500 0M3 37q5.250-8 10.500 0t10.500 0 10.500 0 10.500 0', storm: 'M13 28a9 9 0 0 1 1-18 12 12 0 0 1 22 3 8 8 0 0 1 0 15M26 20l-8 12h9l-6 12', rain: 'M13 26a9 9 0 0 1 1-18 12 12 0 0 1 22 3 8 8 0 0 1 0 15zM14 33l-3 9M25 33l-3 9M36 33l-3 9', bubbles: 'M17 19a11 11 0 1 0 .01 0M35 6a7 7 0 1 0 .01 0M38 30a5 5 0 1 0 .01 0M11 28a6 6 0 0 1 5-4', bell: 'M24 5v4M8 36h32c-4-4-5-8-5-15a11 11 0 0 0-22 0c0 7-1 11-5 15zM20 42h8',
  boat: 'M4 29h40l-6 12H11zM12 29V18h20v11M19 18V8h7v10M18 23.500v.5M26 23.500v.5', tap: 'M4 14h22a10 10 0 0 1 10 10v2h-9v-2H4zM15 14V6M9 6h12M31.500 33v3M31.500 41v2', crunch: 'M24 14C15 7 5 14 8 27c2 9 9 17 16 13 7 4 14-4 16-13 1-4 0-8-2-10-2 3-7 2-7-2-2-2-5-2-7-1zM24 14c0-4 2-7 5-9',
  hands: 'M17 44c-7-5-10-12-13-18-1.500-3 2-5 4.500-2.500L13 28V11c0-4 5-4 5 0v11V7c0-4 5.500-4 5.500 0v15V9c0-4 5.500-4 5.500 0v14-9c0-4 5-4 5 0v16c0 7-3 11-6 14zM41 6c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8z', cloth: 'M6 16l28-8 8 24-28 8zM14 14l8 23M24 11l8 23', anchor: 'M24 14v28M24 14a4.500 4.500 0 1 0-.01 0M15 21h18M7 29c1 8 8 13 17 13s16-5 17-13M4 33l3-5 5 3M44 33l-3-5-5 3', speak: 'M7 18v12h8l11 9V9l-11 9zM33 17c4 4 4 10 0 14M38 11c8 8 8 18 0 26', mic: 'M24 4a6 6 0 0 1 6 6v13a6 6 0 0 1-12 0V10a6 6 0 0 1 6-6zM10 22a14 14 0 0 0 28 0M24 36v8',
  shirt: 'M16 6L4 14l5 9 5-3v22h20V20l5 3 5-9-12-8c-2 5-14 5-16 0z', shoe: 'M5 14v22h38c1-7-5-9-11-10-5-1-8-5-10-10-5 4-12 3-17-2zM5 30h37M22 22l4-3M27 26l3-4', brush: 'M4 30h40v6H4zM6 30V19M11 30V19M16 30V19M21 30V19', bowl: 'M4 22h40c0 11-7 18-20 18S4 33 4 22zM16 14c-3-3 3-4 0-8M25 14c-3-3 3-4 0-8M34 14c-3-3 3-4 0-8',
  bag: 'M10 42V20a14 14 0 0 1 28 0v22zM18 7V4h12v3M16 28h16v14M16 20h16', idea: 'M18 34c0-5-7-8-7-17a13 13 0 0 1 26 0c0 9-7 12-7 17zM18 39h12M21 44h6', pour: 'M8 8h18l5 5-4 2v11H11zM11 14H5v7h6M35 20c5 6 6 9 6 12a6 6 0 0 1-12 0c0-3 1-6 6-12z', egg: 'M24 5c8 0 15 13 15 22a15 15 0 0 1-30 0C9 18 16 5 24 5zM9 26l7-4 5 6 6-6 5 6 7-4', note: 'M3 12h42v24H3zM24 18a6 6 0 1 0 .01 0M9 18v.5M39 30v.5', coin: 'M24 5a19 19 0 1 0 .01 0M24 12a12 12 0 1 0 .01 0M24 19v10', cart: 'M3 7h7l5 23h22l5-16H12M18 38a3 3 0 1 0 .01 0M34 38a3 3 0 1 0 .01 0', list: 'M10 5h28v38H10zM16 14h16M16 23h16M16 32h10', card: 'M4 10h40v28H4zM4 18h40M10 30h10', pan: 'M18 14a13 13 0 1 0 .01 0M31 27h15M18 21a6 6 0 1 0 .01 0',
  cloud: 'M14 38a10 10 0 0 1 0-20 14 14 0 0 1 26 3 9 9 0 0 1-2 17z', wind: 'M4 18h26a6 6 0 1 0-6-6M4 27h36a6 6 0 1 1-6 6M4 36h18a5 5 0 1 1-5 5', snow: 'M24 4v40M7 14l34 20M41 14L7 34M19 7l5 5 5-5M19 41l5-5 5 5', eye: 'M3 24c10-16 32-16 42 0-10 16-32 16-42 0zM24 16a8 8 0 1 0 .01 0', hat: 'M12 30c0-24 24-24 24 0M3 31c12 9 30 9 42 0-3-3-6-4-9-4M12 27c-3 0-6 1-9 4', drink: 'M17 4h14v7H17zM18 11c-6 4-6 7-6 11v18h24V22c0-4 0-7-6-11M12 25h24', umbrella: 'M4 25a20 20 0 0 1 40 0zM24 5V2M24 25v14a5 5 0 0 1-10 0',
  amazed: 'M24 4a20 20 0 1 0 .01 0M16 19v3M32 19v3M24 29a4 4.500 0 1 0 .01 0', happy: 'M24 4a20 20 0 1 0 .01 0M16 18v3M32 18v3M14 28c5 8 15 8 20 0', calm: 'M24 4a20 20 0 1 0 .01 0M13 20c2 2 5 2 7 0M28 20c2 2 5 2 7 0M17 31h14', sad: 'M24 4a20 20 0 1 0 .01 0M16 19v3M32 19v3M15 35c5-6 13-6 18 0', scared: 'M24 4a20 20 0 1 0 .01 0M15 17v4M33 17v4M13 33l4-4 4 4 4-4 4 4 4-4 3 3',
};
const P2 = {}; const pathOf = k => P2[k] || (P2[k] = new Path2D(I[k]));
function icon(g, k, c) { g.save(); g.scale(3.7, 3.7); g.translate(-24, -24); g.lineCap = g.lineJoin = 'round'; const p = pathOf(k); if (!ink) for (const [w, a] of [[9, .1], [6, .16]]) { g.lineWidth = w; g.strokeStyle = rgba(c, a); g.stroke(p); } g.lineWidth = 3.2; g.strokeStyle = c; g.stroke(p); g.restore(); }

// ---------- objects ----------
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const lin = (g, y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach(([o, c]) => q.addColorStop(o, c)); return q; };
function solid(g, path, fill, edge = 'rgba(255,250,235,.9)', w = 2.6) { path(); g.fillStyle = fill; g.fill(); g.lineWidth = w; g.lineJoin = 'round'; g.strokeStyle = edge; g.stroke(); }
const loaf = (g, k) => () => { g.beginPath(); g.moveTo(-58 * k, 64 * k); g.lineTo(-58 * k, -10 * k); g.bezierCurveTo(-88 * k, -34 * k, -72 * k, -72 * k, -36 * k, -70 * k); g.quadraticCurveTo(0, -78 * k, 36 * k, -70 * k); g.bezierCurveTo(72 * k, -72 * k, 88 * k, -34 * k, 58 * k, -10 * k); g.lineTo(58 * k, 64 * k); g.quadraticCurveTo(0, 70 * k, -58 * k, 64 * k); g.closePath(); };
const THINGS = {
  bread(g) { solid(g, loaf(g, 1), lin(g, -76, 68, [0, '#c47a34'], [1, '#8f4f1d'])); loaf(g, .88)(); g.fillStyle = lin(g, -60, 60, [0, '#fbe6bf'], [1, '#efcf9c']); g.fill(); for (let i = 0; i < 46; i++) { const x = (i * 47 % 96) - 48, y = (i * 71 % 104) - 50; g.beginPath(); g.ellipse(x, y, 1.4 + i % 3, 1 + i % 2, i, 0, TAU); g.fillStyle = 'rgba(170,110,50,.28)'; g.fill(); } },
  cheese(g) { solid(g, () => rr(g, -58, -56, 116, 112, 7), lin(g, -56, 56, [0, '#ffd964'], [1, '#f2ac2b']), 'rgba(255,246,205,.95)'); for (const [x, y, r] of [[-28, -24, 11], [22, 2, 14], [-18, 28, 8], [34, -34, 6], [30, 36, 5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#c97f12'; g.fill(); g.beginPath(); g.arc(x + 1.5, y + 2, r * .82, 0, TAU); g.fillStyle = '#e59b1e'; g.fill(); } },
  spread(g) { solid(g, () => { g.beginPath(); g.moveTo(-60, -14); g.lineTo(60, -14); g.lineTo(48, 56); g.quadraticCurveTo(0, 64, -48, 56); g.closePath(); }, lin(g, -14, 60, [0, '#e9f3f7'], [1, '#a9c3d1'])); g.fillStyle = '#1b6d9b'; g.beginPath(); g.moveTo(-55, 8); g.lineTo(55, 8); g.lineTo(50, 38); g.lineTo(-50, 38); g.fill(); solid(g, () => { g.beginPath(); g.ellipse(0, -16, 62, 15, 0, 0, TAU); }, '#fff0b4'); g.beginPath(); g.moveTo(-34, -18); g.bezierCurveTo(-10, -28, 6, -8, 34, -19); g.lineWidth = 3; g.strokeStyle = '#dcbf66'; g.stroke(); },
  knife(g) { g.save(); g.rotate(-.7); solid(g, () => rr(g, -96, -9, 82, 18, 9), lin(g, -9, 9, [0, '#3c4c5e'], [1, '#141d29'])); solid(g, () => { g.beginPath(); g.moveTo(-14, -8); g.lineTo(66, -13); g.quadraticCurveTo(94, -10, 92, 4); g.quadraticCurveTo(84, 16, 62, 13); g.lineTo(-14, 8); g.closePath(); }, lin(g, -14, 14, [0, '#ffffff'], [.5, '#b7cbd6'], [1, '#e6f1f6'])); g.restore(); },
  sandwich(g) { const slice = y => { solid(g, () => rr(g, -88, y, 176, 34, 10), lin(g, y, y + 34, [0, '#c47a34'], [1, '#8f4f1d'])); rr(g, -79, y + 7, 158, 21, 6); g.fillStyle = '#f7ddb0'; g.fill(); for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(-72 + i * 8.5, y + 11 + (i * 7 % 13), 1.5, 0, TAU); g.fillStyle = 'rgba(150,95,40,.4)'; g.fill(); } }; slice(24); solid(g, () => { g.beginPath(); g.moveTo(-92, 4); g.lineTo(92, 4); g.lineTo(92, 18); g.lineTo(60, 22); g.quadraticCurveTo(42, 52, 28, 22); g.lineTo(-34, 22); g.quadraticCurveTo(-50, 42, -66, 22); g.lineTo(-92, 18); g.closePath(); }, lin(g, 0, 46, [0, '#ffd964'], [1, '#f0a522'])); g.fillStyle = '#fff3c4'; g.fillRect(-84, -5, 168, 9); slice(-39); },
  table(g) { solid(g, () => { g.beginPath(); g.ellipse(0, 26, 94, 34, 0, 0, TAU); }, lin(g, -8, 60, [0, '#f4fafc'], [1, '#9db8c6'])); g.beginPath(); g.ellipse(0, 22, 66, 21, 0, 0, TAU); g.fillStyle = '#d6e5ec'; g.fill(); g.save(); g.translate(0, -8); g.scale(.62, .62); THINGS.sandwich(g); g.restore(); },
  gather(g) { for (const [k, x, y] of [['bread', -50, -30], ['cheese', 50, -32], ['spread', 0, 50]]) { g.save(); g.translate(x, y); g.scale(.54, .54); THINGS[k](g); g.restore(); } },
  pearl(g) { const q = g.createRadialGradient(-20, -24, 4, 0, 0, 62); q.addColorStop(0, '#fff'); q.addColorStop(.5, '#d9ecfb'); q.addColorStop(1, '#7f9fd0'); solid(g, () => { g.beginPath(); g.arc(0, 0, 60, 0, TAU); }, q, '#fff'); },
  treasure(g, c, o) { const k = o.open || 0, wood = lin(g, -60, 72, [0, '#5b3a22'], [1, '#2a180d']), gold = '#ffd75e'; if (k > .1) { const q = g.createRadialGradient(0, -6, 4, 0, -16, 120); q.addColorStop(0, `rgba(255,236,160,${.9 * k})`); q.addColorStop(1, 'rgba(255,215,94,0)'); g.fillStyle = q; g.fillRect(-120, -140, 240, 200); }
    g.save(); g.translate(0, -2 - k * 26); g.scale(1, 1 - k * .5); solid(g, () => { g.beginPath(); g.moveTo(-82, 0); g.bezierCurveTo(-82, -66, 82, -66, 82, 0); g.closePath(); }, wood, gold, 3.4); g.strokeStyle = gold; g.lineWidth = 5; for (const x of [-46, 46]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x * .94, -44); g.stroke(); } g.restore();
    if (k > .1) { g.beginPath(); g.ellipse(0, 0, 76, 13 * k, 0, 0, TAU); g.fillStyle = '#fff2b8'; g.fill(); } solid(g, () => rr(g, -82, 0, 164, 72, 5), wood, gold, 3.4); g.strokeStyle = 'rgba(255,215,94,.35)'; g.lineWidth = 2; for (const y of [24, 48]) { g.beginPath(); g.moveTo(-80, y); g.lineTo(80, y); g.stroke(); } g.strokeStyle = gold; g.lineWidth = 5; for (const x of [-46, 46]) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x, 70); g.stroke(); } solid(g, () => rr(g, -14, -6, 28, 32, 5), gold, '#fff6cf', 2); g.beginPath(); g.arc(0, 8, 4.5, 0, TAU); g.fillStyle = '#2a180d'; g.fill(); },
  ship(g) { const c = '#8fb4c9'; g.save(); g.rotate(-.13); skin(g, () => { g.beginPath(); g.moveTo(-92, 8); g.lineTo(-74, -6); g.lineTo(70, 4); g.lineTo(98, -18); g.quadraticCurveTo(90, 40, 52, 56); g.lineTo(-64, 56); g.quadraticCurveTo(-88, 40, -92, 8); g.closePath(); }, c); g.strokeStyle = rgba(c, .5); g.lineWidth = 2; for (const y of [20, 34, 46]) { g.beginPath(); g.moveTo(-84 + y * .3, y); g.lineTo(82 - y * .5, y); g.stroke(); } g.beginPath(); g.ellipse(-20, 32, 17, 12, .3, 0, TAU); g.fillStyle = '#01060c'; g.fill(); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = lit(c, .3); g.beginPath(); g.moveTo(-40, -4); g.lineTo(-34, -88); g.moveTo(26, 0); g.lineTo(38, -58); g.moveTo(-62, -58); g.lineTo(-10, -66); g.stroke(); skin(g, () => { g.beginPath(); g.moveTo(-58, -56); g.lineTo(-14, -62); g.quadraticCurveTo(-26, -38, -12, -16); g.lineTo(-30, -24); g.lineTo(-40, -12); g.lineTo(-54, -22); g.closePath(); }, c, { glow: 0, edge: 2, k: .55 }); g.restore(); },
  helmet(g) { const c = '#ffb861'; skin(g, () => { g.beginPath(); g.moveTo(-68, 72); g.quadraticCurveTo(-70, 44, -46, 38); g.bezierCurveTo(-84, -20, -50, -84, 0, -84); g.bezierCurveTo(50, -84, 84, -20, 46, 38); g.quadraticCurveTo(70, 44, 68, 72); g.closePath(); }, c); for (const [x, y, r] of [[0, -14, 34], [-58, -14, 11], [58, -14, 11]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = r > 20 ? 'rgba(90,210,240,.35)' : '#5a3510'; g.fill(); g.lineWidth = 6; g.strokeStyle = lit(c, .3); g.stroke(); } g.lineWidth = 3; g.beginPath(); for (const d of [-14, 0, 14]) { g.moveTo(d, -46); g.lineTo(d, 18); } g.stroke(); g.beginPath(); g.moveTo(-16, -30); g.quadraticCurveTo(-24, -20, -20, -4); g.strokeStyle = '#fff'; g.stroke(); g.beginPath(); g.moveTo(-46, 40); g.lineTo(46, 40); g.lineWidth = 6; g.strokeStyle = lit(c, .3); g.stroke(); },
  bottle(g) { g.save(); g.rotate(.5); skin(g, () => { g.beginPath(); g.moveTo(-13, -84); g.lineTo(13, -84); g.lineTo(13, -46); g.bezierCurveTo(34, -34, 36, -20, 36, -4); g.lineTo(36, 76); g.quadraticCurveTo(0, 86, -36, 76); g.lineTo(-36, -4); g.bezierCurveTo(-36, -20, -34, -34, -13, -46); g.closePath(); }, '#6fe0c0', { fill: 'rgba(60,190,160,.28)' }); solid(g, () => rr(g, -11, -98, 22, 22, 4), '#b98550'); g.save(); g.rotate(.12); solid(g, () => rr(g, -20, -16, 38, 78, 8), '#f4e3b8'); g.strokeStyle = '#9a7a44'; g.lineWidth = 3; for (const y of [2, 14, 26, 38]) { g.beginPath(); g.moveTo(-11, y); g.lineTo(10, y); g.stroke(); } g.restore(); g.restore(); },
};
for (const k of ['chest']) THINGS[k] = THINGS.treasure;

const DEFAULT = { octopus: '#ff8a5c', turtle: '#3ff0b0', angler: '#8f9dff', jelly: '#ff78c4', crab: '#ff7a5c', whale: '#5cb8ff', fish: '#ffd75e', seahorse: '#ffd75e', star: '#ff9a4d', ray: '#3fdcff', manta: '#3fdcff', squid: '#ff78c4',
  rocket: '#ff7a5c', astronaut: '#ffb84d', planet: '#f0c68a', jupiter: '#e2a878', mars: '#e8693f', luna: '#c4d2e2', earth: '#3f8fe0', sun: '#ffd75e', comet: '#8fe6ff', station: '#ffd75e', telescope: '#9d8bff', flag: '#ff78c4', tank: '#3ff0b0', rover: '#ff9a4d' };
// Older names used by saved or parent-made quests.
const ALIAS = { ear: 'listen', art: 'create', reel: 'story', apple: 'crunch', sleepy: 'low',
  '🌅': 'sunrise', '👕': 'shirt', '👟': 'shoe', '🪥': 'brush', '🥣': 'bowl', '🎒': 'bag', '🥄': 'spread', '🧼': 'hands', '🤔': 'idea', '🫗': 'pour', '🫧': 'bubbles', '🍞': 'bread', '🧺': 'cloth', '🥚': 'egg', '👐': 'hands',
  '🪙': 'coin', '💵': 'note', '🧾': 'list', '🐷': 'coin', '🛒': 'cart', '📝': 'list', '💳': 'card', '🍳': 'pan', '🧹': 'broom', '📖': 'story' };
// The five land worlds keep their pictures and backdrops in art-worlds.js.
const extra = make({ skin, eye, lights, lit, dark, rgba }); Object.assign(THINGS, extra.things); Object.assign(DEFAULT, extra.colours);
export const isCreature = k => k in CREATURES;
// Draw any figure centred on x,y. size = height of the box it fits in.
export function draw(g, kind, x, y, size, o = {}) {
  o = { t: 0, ...o }; kind = ALIAS[kind] || kind; ink = !!o.ink; if (ink) o.color = '#000000';
  small = size < 130; g.save(); g.translate(x, y); g.scale((o.flip ? -1 : 1) * size / 200, size / 200); if (o.rot) g.rotate(o.rot);
  if (!ink && (kind === 'girls' || kind === 'girl')) Girls.portrait(g, 0, 0, 200, { ...o, px: size });
  else if (!ink && kind === 'gather' && Girls.has('spread')) { for (const [k, x, y] of [['bread', -50, -32], ['cheese', 50, -32], ['spread', 0, 46]]) { g.save(); g.translate(x, y); g.scale(.52, .52); Girls.picture(g, k, { t: 0 }); g.restore(); } }
  else if (!ink && Girls.has(kind) && Girls.picture(g, kind, o)) { /* drawn */ }
  else if (CREATURES[kind]) CREATURES[kind](g, o.color || DEFAULT[kind], o); else if (THINGS[kind]) THINGS[kind](g, extra.things[kind] ? o.color || DEFAULT[kind] : null, o); else if (I[kind]) icon(g, kind, o.color || CYAN);
  else { g.font = '130px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind || '•', 0, 8); } // quests written by a parent may carry an emoji
  g.restore();
}

// ---------- the ocean ----------
let S = 7; const R = (a, b) => { S = (S * 16807) % 2147483647; return a + S / 2147483647 * (b - a); };
function layerCanvas(W, H, k = 1) { const c = document.createElement('canvas'); c.width = Math.max(1, W * k); c.height = Math.max(1, H * k); const q = c.getContext('2d'); q.scale(k, k); return [c, q]; }
// Light shafts on their own half-size layer, so they can sway cheaply.
export function rays(W, H) {
  const [c, q] = layerCanvas(W, H, .5); S = 11; q.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 12; i++) { const w = R(26, 90); q.save(); q.translate(W * .56, -H * .16); q.rotate((i - 5.5) * .115 + R(-.03, .03)); const g = q.createLinearGradient(-w, 0, w, 0), a = R(.1, .26); g.addColorStop(0, 'rgba(130,225,255,0)'); g.addColorStop(.5, `rgba(150,235,255,${a})`); g.addColorStop(1, 'rgba(130,225,255,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(-w * .25, 0); q.lineTo(w * .25, 0); q.lineTo(w, H * 1.2); q.lineTo(-w, H * 1.2); q.fill(); q.restore(); }
  q.globalCompositeOperation = 'destination-in'; const f = q.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#000'); f.addColorStop(.85, 'rgba(0,0,0,0)'); q.fillStyle = f; q.fillRect(0, 0, W, H); return c;
}
// Everything that stands still: water, distance, sea floor and the corals her pearls have grown.
export function ocean(q, W, H, growth) {
  S = 7; q.fillStyle = lin(q, 0, H, [0, '#0a5f7c'], [.3, '#053a55'], [.65, '#021a2f'], [1, '#010812']); q.fillRect(0, 0, W, H);
  const sun = q.createRadialGradient(W * .56, -H * .1, 20, W * .56, -H * .1, Math.max(W, H) * .6); sun.addColorStop(0, 'rgba(170,245,255,.7)'); sun.addColorStop(.35, 'rgba(60,170,200,.26)'); sun.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = sun; q.fillRect(0, 0, W, H);
  const floor = (y, col, amp, rim) => { const p = []; for (let x = -10; x <= W + 14; x += 14) { const e = Math.pow(Math.abs(x / W - .5) * 2, 1.7); p.push([x, y - e * amp + Math.sin(x * .021) * 9 + Math.sin(x * .057) * 6 + R(-4, 4)]); } q.beginPath(); q.moveTo(-10, H); p.forEach(k => q.lineTo(k[0], k[1])); q.lineTo(W + 10, H); q.fillStyle = col; q.fill(); if (rim) { q.beginPath(); p.forEach(k => q.lineTo(k[0], k[1])); q.strokeStyle = rim; q.lineWidth = 1.6; q.stroke(); } };
  const tips = [], fan = (x, y, l, a, w, d, c) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; q.beginPath(); q.moveTo(x, y); q.lineTo(x2, y2); q.strokeStyle = c; q.lineWidth = w; q.lineCap = 'round'; q.stroke(); if (d) for (const k of [-.42, .08, .46]) fan(x2, y2, l * R(.62, .8), a + k + R(-.12, .12), w * .68, d - 1, c); else tips.push([x2, y2]); };
  floor(H * .79, 'rgba(3,38,58,.9)', H * .18); floor(H * .85, '#021c2f', H * .21, 'rgba(110,220,240,.28)');
  const spots = [[.065, .79, 1], [.935, .755, 1.05], [.16, .83, .6], [.885, .82, .62], [.02, .7, .7], [.985, .67, .7], [.235, .86, .5], [.8, .865, .55], [.11, .72, .5], [.905, .7, .5], [.29, .885, .4], [.73, .89, .42]], hues = [['#0b5a63', '#78ffeb'], ['#5a2350', '#ff9adb'], ['#26366f', '#a9b4ff'], ['#5c3a1c', '#ffc98a']];
  for (let i = 0; i < Math.min(spots.length, 4 + growth); i++) { const [x, y, k] = spots[i], [c, t] = hues[i % 4]; tips.length = 0; fan(x * W, y * H, H * .072 * k, -1.57 + (x < .5 ? .1 : -.1), 9 * k, 4, c); for (const [tx, ty] of tips) for (const [r, a] of [[6, .14], [3.6, .35], [1.7, 1]]) { q.beginPath(); q.arc(tx, ty, r * (.6 + k * .4), 0, TAU); q.fillStyle = rgba(t, a); q.fill(); } }
  floor(H * .925, '#010a14', H * .15, 'rgba(110,220,240,.18)');
}

// Everything that stands still in space: deep sky, glowing clouds, the ground she stands on, and the planets her pearls have added.
export function cosmos(q, W, H, growth) {
  S = 23; q.fillStyle = lin(q, 0, H, [0, '#0a0a2e'], [.55, '#120a38'], [1, '#03020f']); q.fillRect(0, 0, W, H);
  for (const [x, y, r, c, a] of [[.2, .22, .5, '#5b3fd0', .42], [.82, .3, .46, '#1f6fd6', .34], [.6, .62, .5, '#b0408f', .24], [.42, .1, .3, '#2fb8c8', .2]]) { const n = q.createRadialGradient(x * W, y * H, 10, x * W, y * H, r * Math.max(W, H)); n.addColorStop(0, rgba(c, a)); n.addColorStop(1, rgba(c, 0)); q.fillStyle = n; q.fillRect(0, 0, W, H); }
  for (let i = 0; i < 260; i++) { q.beginPath(); q.arc(R(0, W), R(0, H), R(.4, 1.5), 0, TAU); q.fillStyle = `rgba(255,255,255,${R(.25, .9)})`; q.fill(); }
  const spots = [['planet', .09, .34, .13, '#f0c68a'], ['mars', .92, .2, .09, '#e8693f'], ['luna', .9, .55, .1, '#9fb2ff'], ['jupiter', .07, .64, .12, '#e2a878'], ['earth', .8, .1, .07, '#3f8fe0'], ['planet', .22, .12, .07, '#3ff0b0'], ['luna', .3, .3, .04, '#c4d2e2'], ['mars', .74, .36, .05, '#ff78c4'], ['planet', .97, .4, .08, '#9d8bff'], ['jupiter', .16, .5, .04, '#5ce6d8']];
  for (const [k, x, y, s, c] of spots.slice(0, 1 + growth)) draw(q, k, x * W, y * H, H * s * 1.5, { color: c });
  const ground = (y, a, col, rim) => { q.beginPath(); q.moveTo(-10, H + 10); for (let x = -10; x <= W + 20; x += 20) q.lineTo(x, y + Math.pow(x / W * 2 - 1, 2) * a + Math.sin(x * .013) * 5 + R(-2, 2)); q.lineTo(W + 10, H + 10); q.closePath(); q.fillStyle = col; q.fill(); q.lineWidth = 2; q.strokeStyle = rim; q.stroke(); };
  ground(H * .87, H * .06, lin(q, H * .85, H, [0, '#2c2a5c'], [1, '#0b0a22']), 'rgba(190,180,255,.5)');
  for (let i = 0; i < 11; i++) { const x = (i + .5) / 11 * W + R(-30, 30), y = H * R(.925, .985), r = R(14, 46); q.beginPath(); q.ellipse(x, y, r, r * .24, 0, 0, TAU); q.fillStyle = 'rgba(4,3,18,.6)'; q.fill(); q.beginPath(); q.ellipse(x, y, r, r * .24, 0, .2, Math.PI - .2); q.lineWidth = 1.8; q.strokeStyle = 'rgba(190,180,255,.4)'; q.stroke(); }
}

// ---------- worlds on the map ----------
const SKY = { underwater: ['#0b6f92', '#02182c'], space: ['#2a1d63', '#05041a'], earth: ['#7a3a2a', '#1a0c18'], animals: ['#c0602a', '#2a0f14'], nature: ['#0f6a4c', '#021a16'], history: ['#7a5a2c', '#120c1c'], money: ['#0d5a66', '#03141f'] };
const HUE = { underwater: '#3fdcff', space: '#9d8bff', earth: '#ff8a5c', animals: '#ffb05e', nature: '#3ff0b0', history: '#ffd75e', money: '#5ce6d8' };
export const land = (q, W, H, id, growth) => paintLand(q, W, H, id, growth, { draw, rgba });
export function globe(g, id, x, y, r, t, { locked = false, glow = 0 } = {}) {
  const [a, b] = SKY[id] || SKY.underwater, c = HUE[id] || CYAN, k = r / 100; g.save(); g.translate(x, y); g.scale(k, k);
  if (glow) { const q = g.createRadialGradient(0, 0, 92, 0, 0, 140); q.addColorStop(0, rgba(c, .5 * glow)); q.addColorStop(1, rgba(c, 0)); g.fillStyle = q; g.fillRect(-140, -140, 280, 280); }
  g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.save(); g.clip(); g.fillStyle = lin(g, -100, 100, [0, a], [1, b]); g.fillRect(-100, -100, 200, 200); if (!Girls.globe(g, id, t)) SCENE[id](g, t);
  const s = g.createRadialGradient(-34, -42, 30, 0, 0, 104); s.addColorStop(0, 'rgba(255,255,255,.1)'); s.addColorStop(.6, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,4,12,.8)'); g.fillStyle = s; g.fillRect(-100, -100, 200, 200); if (locked) { g.fillStyle = 'rgba(1,8,18,.62)'; g.fillRect(-100, -100, 200, 200); } g.restore();
  g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.lineWidth = 3; g.strokeStyle = locked ? 'rgba(160,190,215,.7)' : lit(c, .5); g.stroke(); g.restore();
}
const poly = (g, c, ...p) => { g.beginPath(); p.forEach(q => g.lineTo(q[0], q[1])); g.closePath(); g.fillStyle = c; g.fill(); };
const starsIn = (g, t, n) => { for (let i = 0; i < n; i++) { g.beginPath(); g.arc((i * 53 % 200) - 100, (i * 97 % 170) - 100, .7 + i % 3 * .55, 0, TAU); g.fillStyle = `rgba(255,255,255,${.5 + .4 * Math.sin(t * .8 + i)})`; g.fill(); } };
const SCENE = {
  underwater(g, t) { for (let i = 0; i < 5; i++) poly(g, 'rgba(150,235,255,.09)', [-10 + i * 6, -110], [2 + i * 6, -110], [-60 + i * 44, 110], [-100 + i * 44, 110]); draw(g, 'whale', -24 + Math.sin(t * .3) * 8, -44, 66, { t, color: '#2f86a8' }); draw(g, 'manta', 8, 8 + Math.sin(t * .8) * 5, 118, { t }); poly(g, '#010c18', [-100, 66], [-50, 78], [0, 84], [50, 74], [100, 60], [100, 100], [-100, 100]); },
  space(g, t) { starsIn(g, t, 60); const q = g.createRadialGradient(-16, -14, 4, 0, 6, 52); q.addColorStop(0, '#ffd9a8'); q.addColorStop(.5, '#c56a4a'); q.addColorStop(1, '#2a0f2c'); const ring = (a, b) => { for (const [w, al, r] of [[7, .85, 84], [3, .5, 72]]) { g.beginPath(); g.ellipse(0, 6, r, r * .24, -.32, a, b); g.lineWidth = w; g.strokeStyle = `rgba(240,215,255,${al})`; g.stroke(); } }; ring(Math.PI, TAU); g.beginPath(); g.arc(0, 6, 46, 0, TAU); g.fillStyle = q; g.fill(); ring(0, Math.PI); },
  earth(g) { poly(g, '#4a2430', [-100, 40], [-62, -10], [-30, 26], [6, -52], [22, -48], [60, 20], [100, -6], [100, 100], [-100, 100]); poly(g, '#ff9a5c', [6, -52], [22, -48], [18, -20], [26, 14], [14, 44], [4, 10], [10, -18]); poly(g, '#1c0d18', [-100, 62], [-40, 34], [10, 66], [60, 40], [100, 60], [100, 100], [-100, 100]); const q = g.createRadialGradient(14, -56, 2, 14, -60, 46); q.addColorStop(0, 'rgba(255,190,120,.9)'); q.addColorStop(1, 'rgba(255,120,80,0)'); g.fillStyle = q; g.fillRect(-40, -110, 110, 100); },
  animals(g) { g.beginPath(); g.arc(20, 6, 44, 0, TAU); g.fillStyle = '#ffd08a'; g.fill(); poly(g, '#1b0a10', [-100, 48], [0, 42], [100, 50], [100, 100], [-100, 100]); g.strokeStyle = g.fillStyle = '#1b0a10'; g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(-50, 50); g.quadraticCurveTo(-44, 10, -54, -20); g.moveTo(-49, 14); g.lineTo(-28, -16); g.stroke(); for (const [x, y, w] of [[-58, -26, 32], [-26, -20, 22]]) { g.beginPath(); g.ellipse(x, y, w, 9, 0, 0, TAU); g.fill(); } g.lineWidth = 3.4; g.beginPath(); for (const x of [24, 31, 46, 52]) { g.moveTo(x, 20); g.lineTo(x + 1, 48); } g.stroke(); g.beginPath(); g.ellipse(38, 16, 18, 9, .2, 0, TAU); g.fill(); poly(g, '#1b0a10', [20, 14], [8, -34], [14, -36], [32, 8]); poly(g, '#1b0a10', [15, -40], [8, -30], [-4, -28], [-3, -34], [8, -41]); },
  nature(g, t) { const fr = (x, y, s, r, c) => { g.save(); g.translate(x, y); g.rotate(r + Math.sin(t * .6 + x) * .03); g.scale(s, s); g.strokeStyle = g.fillStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(8, -60, 0, -130); g.stroke(); for (let i = 0; i < 12; i++) for (const k of [-1, 1]) { const y2 = -10 - i * 10, l = 40 * Math.sin((i + 2) / 13 * 3); g.beginPath(); g.moveTo(3, y2); g.quadraticCurveTo(k * l * .6, y2 - 16, k * l, y2 - 12); g.quadraticCurveTo(k * l * .5, y2 - 2, 3, y2); g.fill(); } g.restore(); }; fr(-46, 96, 1, -.35, '#0b4a38'); fr(50, 98, 1, .4, '#0f5c44'); fr(2, 104, 1.15, .04, '#35d49c'); for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 61 % 170) - 85, (i * 37 % 130) - 80 + Math.sin(t + i) * 4, 2.2, 0, TAU); g.fillStyle = 'rgba(230,255,170,.9)'; g.fill(); } },
  history(g, t) { starsIn(g, t, 34); g.beginPath(); g.arc(48, -48, 16, 0, TAU); g.fillStyle = '#fff1c4'; g.fill(); for (const [x, y, s] of [[-52, 58, .55], [10, 62, 1]]) { poly(g, '#e2b45e', [x, y - 96 * s], [x - 74 * s, y], [x + 12 * s, y]); poly(g, '#7a5426', [x, y - 96 * s], [x + 12 * s, y], [x + 74 * s, y]); } poly(g, '#20141a', [-100, 58], [0, 64], [100, 56], [100, 100], [-100, 100]); },
  money(g) { for (const [x, n] of [[-46, 4], [0, 8], [46, 6]]) for (let i = 0; i < n; i++) { const y = 66 - i * 12; g.beginPath(); g.ellipse(x, y, 25, 9, 0, 0, Math.PI); g.lineTo(x - 25, y - 9); g.ellipse(x, y - 9, 25, 9, 0, Math.PI, 0, true); g.closePath(); g.fillStyle = '#a8781f'; g.fill(); g.beginPath(); g.ellipse(x, y - 9, 25, 9, 0, 0, TAU); g.fillStyle = '#ffd75e'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#fff1b8'; g.stroke(); } },
};
