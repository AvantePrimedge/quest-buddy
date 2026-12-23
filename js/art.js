// Everything she sees is drawn here: no emoji, no image files. Bold shapes, bright on dark,
// a pale rim on every figure so it separates from the background for low vision.
const TAU = Math.PI * 2;
const RIM = '#f4fbff', INK = '#08142b';

export const COLOURS = [
  { id: 'coral', c: '#ff6f61', name: 'Coral' }, { id: 'sun', c: '#ffc928', name: 'Gold' },
  { id: 'mint', c: '#2fe0a5', name: 'Green' }, { id: 'sky', c: '#38b6ff', name: 'Blue' },
  { id: 'violet', c: '#a97bff', name: 'Purple' }, { id: 'pink', c: '#ff7ac8', name: 'Pink' },
];

function shade(hex, k) { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function blob(g, fill, rim = 5) { g.fillStyle = fill; g.fill(); g.lineWidth = rim; g.strokeStyle = RIM; g.lineJoin = g.lineCap = 'round'; g.stroke(); }
function oval(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
function dot(g, x, y, r, fill) { oval(g, x, y, r, r); g.fillStyle = fill; g.fill(); }
function body(g, c, r) { const q = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r * 1.25); q.addColorStop(0, shade(c, .45)); q.addColorStop(.5, c); q.addColorStop(1, shade(c, -.35)); return q; }

function eyes(g, o, x, y, gap, r) {
  const blink = o.asleep || (o.t % 4.3) < .13;
  for (const s of [-1, 1]) {
    const ex = x + s * gap;
    if (blink) { g.beginPath(); g.arc(ex, y, r * .7, .15 * Math.PI, .85 * Math.PI); g.lineWidth = r * .28; g.strokeStyle = INK; g.stroke(); continue; }
    dot(g, ex, y, r, '#fff');
    const l = o.look || { x: 0, y: 0 };
    dot(g, ex + l.x * r * .35, y + l.y * r * .35, r * .62, INK);
    dot(g, ex + l.x * r * .35 - r * .2, y + l.y * r * .35 - r * .24, r * .2, '#fff');
  }
}
function mouth(g, o, x, y, r) {
  g.beginPath();
  if (o.talk) { g.ellipse(x, y + r * .1, r * .55, r * (.2 + .4 * Math.abs(Math.sin(o.t * 13))), 0, 0, TAU); g.fillStyle = INK; g.fill(); return; }
  g.arc(x, y - r * .3, r * .7, .15 * Math.PI, .85 * Math.PI); g.lineWidth = r * .24; g.lineCap = 'round'; g.strokeStyle = INK; g.stroke();
}
const spots = (g, c, list) => list.forEach(([x, y, r]) => dot(g, x, y, r, shade(c, .55)));

// Each creature is drawn in a -100..100 box, facing right.
const CREATURES = {
  octopus(g, c, o) {
    for (let i = 0; i < 6; i++) {
      const x = -55 + i * 22, w = Math.sin(o.t * 3 + i) * 13;
      g.beginPath(); g.moveTo(x, 20); g.quadraticCurveTo(x + (i - 2.5) * 9, 62, x + (i - 2.5) * 13 + w, 84);
      g.lineWidth = 27; g.lineCap = 'round'; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 18; g.strokeStyle = i % 2 ? c : shade(c, -.18); g.stroke();
    }
    g.beginPath(); g.moveTo(-60, 32); g.bezierCurveTo(-92, -95, 92, -95, 60, 32); g.quadraticCurveTo(0, 56, -60, 32); blob(g, body(g, c, 70));
    spots(g, c, [[-32, -48, 7], [-14, -58, 5], [36, -42, 6]]); eyes(g, o, 0, -10, 25, 18); mouth(g, o, 0, 20, 16);
  },
  turtle(g, c, o) {
    const f = Math.sin(o.t * 2.6) * .35;
    for (const [x, y, r] of [[34, 34, .5 + f], [-44, 32, 2.5 - f], [30, -30, -.5 - f]]) { g.save(); g.translate(x, y); g.rotate(r); oval(g, 26, 0, 34, 13); blob(g, shade(c, .15)); g.restore(); }
    g.save(); g.translate(72, -8); oval(g, 0, 0, 29, 26); blob(g, body(g, shade2(c), 32)); g.restore();
    oval(g, -8, 0, 63, 47); blob(g, body(g, c, 62));
    g.strokeStyle = shade(c, -.45); g.lineWidth = 5; for (const [x, y] of [[-8, 0], [-42, -10], [27, -8], [-26, 26], [10, 28], [-24, -29], [12, -29]]) { hex(g, x, y, 15); g.stroke(); }
    eyes(g, o, 78, -14, 11, 10); mouth(g, o, 82, 3, 9);
  },
  puffer(g, c, o) {
    const p = 1 + (o.puff || 0) * .55 + Math.sin(o.t * 2) * .02, r = 58 * p;
    g.save(); g.translate(-r - 6, 0); g.rotate(Math.sin(o.t * 7) * .3); g.beginPath(); g.moveTo(8, 0); g.lineTo(-30, -25); g.lineTo(-22, 0); g.lineTo(-30, 25); g.closePath(); blob(g, shade(c, -.1)); g.restore();
    g.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.moveTo(Math.cos(a - .1) * r * .95, Math.sin(a - .1) * r * .95); g.lineTo(Math.cos(a) * (r + 10 + (o.puff || 0) * 14), Math.sin(a) * (r + 10 + (o.puff || 0) * 14)); g.lineTo(Math.cos(a + .1) * r * .95, Math.sin(a + .1) * r * .95); }
    blob(g, c, 4);
    oval(g, 0, 0, r, r); blob(g, body(g, c, r)); g.save(); oval(g, 0, 0, r - 3, r - 3); g.clip(); oval(g, 0, r * .85, r * .95, r * .55); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); g.restore();
    spots(g, c, [[-30, -28, 8], [-8, -40, 6], [-38, -4, 5]]); eyes(g, o, 14, -14, 25, 18);
    if (o.open) { oval(g, 16, 22, 17, 17); g.fillStyle = INK; g.fill(); } else mouth(g, o, 16, 18, 15);
  },
  jelly(g, c, o) {
    const s = Math.sin(o.t * 2.4);
    for (let i = 0; i < 6; i++) { const x = -42 + i * 17; g.beginPath(); g.moveTo(x, 12); for (let y = 1; y <= 6; y++) g.lineTo(x + Math.sin(o.t * 3 + y * .9 + i) * 9, 12 + y * 13); g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = i % 2 ? shade(c, .5) : c; g.stroke(); }
    g.save(); g.scale(1 + s * .05, 1 - s * .06); g.beginPath(); g.moveTo(-66, 14); g.bezierCurveTo(-70, -100, 70, -100, 66, 14);
    for (let i = 0; i < 4; i++) g.quadraticCurveTo(66 - i * 33 - 16, 34, 66 - (i + 1) * 33, 14); blob(g, body(g, c, 68));
    spots(g, c, [[-34, -38, 9], [30, -44, 7], [2, -58, 6]]); g.restore(); eyes(g, o, 0, -16, 24, 16); mouth(g, o, 0, 10, 13);
  },
  crab(g, c, o) {
    const w = Math.sin(o.t * 5);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(s * 40, 20 + i * 8); g.lineTo(s * (76 - i * 6), 28 + i * 14 + w * s * 3); g.lineTo(s * (84 - i * 9), 48 + i * 13); g.lineWidth = 12; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 7; g.strokeStyle = shade(c, -.15); g.stroke(); }
      g.save(); g.translate(s * 66, -26); g.rotate(s * (.2 + w * .15)); g.beginPath(); g.moveTo(0, 26); g.arc(0, 0, 27, .5 * Math.PI, 1.35 * Math.PI); g.lineTo(0, -4); g.arc(0, 0, 27, 1.65 * Math.PI, .5 * Math.PI); g.closePath(); blob(g, c); g.restore();
      g.beginPath(); g.moveTo(s * 18, -12); g.lineTo(s * 20, -40); g.lineWidth = 9; g.strokeStyle = c; g.stroke();
    }
    oval(g, 0, 18, 58, 38); blob(g, body(g, c, 58)); eyes(g, o, 0, -44, 20, 15); mouth(g, o, 0, 24, 16);
  },
  whale(g, c, o) {
    g.save(); g.translate(-72, -8); g.rotate(Math.sin(o.t * 2.2) * .18); g.beginPath(); g.moveTo(10, 8); g.quadraticCurveTo(-14, -8, -34, -40); g.quadraticCurveTo(-4, -34, 0, -16); g.quadraticCurveTo(8, -38, 30, -42); g.quadraticCurveTo(22, -4, 14, 12); g.closePath(); blob(g, c); g.restore();
    g.beginPath(); g.moveTo(-76, 4); g.bezierCurveTo(-40, -66, 92, -72, 94, 4); g.bezierCurveTo(92, 62, -30, 62, -76, 4); blob(g, body(g, c, 88));
    g.beginPath(); g.moveTo(92, 14); g.bezierCurveTo(78, 58, -10, 56, -50, 24); g.quadraticCurveTo(30, 30, 92, 14); g.fillStyle = '#eef8ff'; g.fill();
    g.strokeStyle = shade(c, .2); g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(74 - i * 22, 24); g.lineTo(62 - i * 22, 42); g.stroke(); }
    eyes(g, o, 52, -12, 15, 12);
  },
  fish(g, c, o) {
    g.save(); g.translate(-56, 0); g.rotate(Math.sin(o.t * 8) * .3); g.beginPath(); g.moveTo(6, 0); g.lineTo(-34, -34); g.quadraticCurveTo(-20, 0, -34, 34); g.closePath(); blob(g, c); g.restore();
    g.beginPath(); g.moveTo(-20, -34); g.quadraticCurveTo(0, -78, 34, -34); g.closePath(); blob(g, shade(c, -.1));
    oval(g, 6, 0, 68, 44); blob(g, body(g, c, 66)); g.save(); oval(g, 6, 0, 65, 41); g.clip(); for (const x of [-32, 14]) { g.beginPath(); g.moveTo(x, -50); g.quadraticCurveTo(x + 14, 0, x, 50); g.lineWidth = 15; g.strokeStyle = '#fff'; g.stroke(); } g.restore();
    eyes(g, o, 46, -9, 13, 12); mouth(g, o, 54, 14, 10);
  },
  seahorse(g, c, o) {
    const path = () => { g.beginPath(); g.moveTo(6, -44); g.bezierCurveTo(-52, -20, 34, 24, -4, 54); g.bezierCurveTo(-26, 78, -52, 60, -34, 44); };
    g.lineCap = 'round'; path(); g.lineWidth = 46; g.strokeStyle = RIM; g.stroke(); path(); g.lineWidth = 36; g.strokeStyle = c; g.stroke();
    g.save(); g.translate(-22, 0); g.rotate(Math.sin(o.t * 12) * .25); oval(g, -14, 0, 20, 14); blob(g, shade(c, .5), 4); g.restore();
    g.beginPath(); g.moveTo(26, -64); g.lineTo(74, -52); g.lineTo(72, -38); g.lineTo(24, -36); g.closePath(); blob(g, c);
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-14 + i * 14, -78); g.lineTo(-8 + i * 14, -100); g.lineTo(0 + i * 14, -78); g.closePath(); blob(g, shade(c, .45), 4); }
    g.save(); g.translate(6, -56); oval(g, 0, 0, 33, 28); blob(g, body(g, c, 40)); g.restore(); eyes(g, o, 14, -60, 13, 12);
  },
  star(g, c, o) {
    g.save(); g.rotate(Math.sin(o.t * 1.4) * .12); g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i / 10 * TAU, r = i % 2 ? 40 : 86 + Math.sin(o.t * 3 + i) * 4; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
    g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 24; g.strokeStyle = c; g.stroke(); g.fillStyle = body(g, c, 80); g.fill();
    spots(g, c, [[0, -62, 6], [54, -18, 6], [-54, -18, 6], [34, 50, 6], [-34, 50, 6]]); g.restore(); eyes(g, o, 0, -6, 18, 14); mouth(g, o, 0, 18, 13);
  },
  ray(g, c, o) {
    const f = Math.sin(o.t * 2.2) * 22; g.beginPath(); g.moveTo(0, 48); g.quadraticCurveTo(6 + f * .3, 74, -4, 98); g.lineWidth = 8; g.lineCap = 'round'; g.strokeStyle = RIM; g.stroke();
    g.beginPath(); g.moveTo(0, -46); g.quadraticCurveTo(50, -42, 98, 4 + f); g.quadraticCurveTo(48, 20, 0, 56); g.quadraticCurveTo(-48, 20, -98, 4 + f); g.quadraticCurveTo(-50, -42, 0, -46); blob(g, body(g, c, 85));
    spots(g, c, [[-38, 0, 7], [40, 2, 7], [-20, 18, 5], [22, 20, 5]]); eyes(g, o, 0, -20, 18, 13); mouth(g, o, 0, 4, 13);
  },
};
function shade2(c) { return c === '#2fe0a5' ? '#9bf0c9' : '#7fe3a8'; }
function hex(g, x, y, r) { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(x + Math.cos(i / 6 * TAU) * r, y + Math.sin(i / 6 * TAU) * r); g.closePath(); }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function breadPath(g, k = 1) { g.beginPath(); g.moveTo(-58 * k, 62 * k); g.lineTo(-58 * k, -12 * k); g.bezierCurveTo(-98 * k, -72 * k, -30 * k, -78 * k, 0, -66 * k); g.bezierCurveTo(30 * k, -78 * k, 98 * k, -72 * k, 58 * k, -12 * k); g.lineTo(58 * k, 62 * k); g.closePath(); }

const THINGS = {
  bread(g) { breadPath(g); blob(g, '#c9823e'); breadPath(g, .84); g.fillStyle = '#ffe9c2'; g.fill(); [[-20, 5], [22, -18], [8, 32], [-30, 34], [30, 20]].forEach(([x, y]) => dot(g, x, y, 4, '#eccb95')); },
  cheese(g) { rr(g, -58, -52, 116, 104, 10); blob(g, '#ffc928'); [[-26, -20, 12], [24, 6, 15], [-16, 28, 9], [30, -32, 7]].forEach(([x, y, r]) => dot(g, x, y, r, '#e39d00')); },
  spread(g) { rr(g, -52, -22, 104, 78, 16); blob(g, '#fff3b0'); rr(g, -58, -52, 116, 34, 10); blob(g, '#38b6ff'); g.fillStyle = '#ff6f61'; g.fillRect(-49, 4, 98, 26); },
  knife(g) { g.save(); g.rotate(-.7); rr(g, -92, -11, 80, 22, 11); blob(g, '#ff6f61'); rr(g, -14, -17, 104, 34, 17); blob(g, '#cfe6f5'); g.restore(); },
  sandwich(g) { // two slices with cheese between, seen from the side
    const slice = y => { rr(g, -86, y, 172, 38, 14); blob(g, '#c9823e'); rr(g, -76, y + 9, 152, 20, 9); g.fillStyle = '#ffe9c2'; g.fill(); };
    slice(22); g.beginPath(); g.moveTo(-92, 2); g.lineTo(92, 2); g.lineTo(92, 20); g.lineTo(66, 20); g.lineTo(46, 46); g.lineTo(26, 20); g.lineTo(-30, 20); g.lineTo(-52, 40); g.lineTo(-72, 20); g.lineTo(-92, 20); g.closePath(); blob(g, '#ffc928'); g.fillStyle = '#fff8d6'; g.fillRect(-80, -8, 160, 10); slice(-44);
  },
  hands(g, c, o) { for (const s of [-1, 1]) { g.save(); g.translate(s * (24 + Math.sin(o.t * 6) * 8), s * Math.sin(o.t * 6) * 10); g.scale(s, 1); for (let i = 0; i < 4; i++) { rr(g, 2 + i * 15, -72 + Math.abs(i - 1.4) * 9, 17, 72, 8); blob(g, '#e9b48c', 4); } g.save(); g.translate(2, 10); g.rotate(-.9); rr(g, -14, -44, 19, 48, 9); blob(g, '#e9b48c', 4); g.restore(); rr(g, 0, -16, 64, 74, 22); g.fillStyle = '#e9b48c'; g.fill(); g.restore(); } for (let i = 0; i < 9; i++) { const a = i * 2.4 + o.t; dot(g, Math.cos(a) * 60, Math.sin(a * 1.3) * 50 + 10, 9 + i % 3 * 4, 'rgba(230,248,255,.85)'); } },
  cloth(g, c, o) { g.save(); g.rotate(Math.sin(o.t * 3) * .15); rr(g, -70, -46, 140, 92, 16); blob(g, '#38b6ff'); g.strokeStyle = '#fff'; g.lineWidth = 8; for (const x of [-36, 0, 36]) { g.beginPath(); g.moveTo(x, -40); g.lineTo(x, 40); g.stroke(); } g.restore(); },
  table(g) { oval(g, 0, 10, 88, 34); blob(g, '#eef8ff'); oval(g, 0, 6, 60, 21); g.lineWidth = 4; g.strokeStyle = '#a7c4dd'; g.stroke(); g.save(); g.translate(0, -18); g.scale(.6, .6); THINGS.sandwich(g); g.restore(); },
  hat(g) { oval(g, 0, 40, 92, 22); blob(g, '#a97bff'); rr(g, -52, -66, 104, 104, 16); blob(g, '#a97bff'); g.fillStyle = '#ffc928'; g.fillRect(-49, 8, 98, 22); },
  boot(g) { g.beginPath(); g.moveTo(-44, -80); g.lineTo(18, -80); g.lineTo(20, 6); g.quadraticCurveTo(82, 10, 78, 56); g.lineTo(-44, 56); g.closePath(); blob(g, '#ff6f61'); rr(g, -50, 50, 134, 22, 8); blob(g, '#33405e', 4); rr(g, -50, -86, 74, 24, 10); blob(g, '#ffc928', 4); },
  pearl(g) { dot(g, 0, 0, 62, '#e8eefc'); const q = g.createRadialGradient(-22, -26, 4, 0, 0, 66); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#dfe6ff'); q.addColorStop(1, '#b7a3e8'); oval(g, 0, 0, 62, 62); blob(g, q); },
  seaweed(g, c, o) { for (const [x, l] of [[-28, 70], [0, 92], [28, 64]]) { g.beginPath(); g.moveTo(x, 80); g.bezierCurveTo(x - 30, 40, x + 34, 10, x + Math.sin(o.t * 2 + x) * 12, 80 - l * 1.7); g.lineCap = 'round'; g.lineWidth = 24; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 15; g.strokeStyle = '#3ddc74'; g.stroke(); } },
  shrimp(g) { g.beginPath(); g.arc(0, 4, 46, -.25 * Math.PI, 1.05 * Math.PI); g.lineCap = 'round'; g.lineWidth = 44; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 34; g.strokeStyle = '#ff9270'; g.stroke(); g.lineWidth = 5; g.strokeStyle = '#d95b3c'; for (let i = 0; i < 5; i++) { const a = -.1 + i * .7; g.beginPath(); g.moveTo(Math.cos(a) * 30, 4 + Math.sin(a) * 30); g.lineTo(Math.cos(a) * 62, 4 + Math.sin(a) * 62); g.stroke(); } dot(g, 40, -34, 7, INK); g.beginPath(); g.moveTo(48, -40); g.quadraticCurveTo(80, -70, 60, -92); g.lineWidth = 5; g.strokeStyle = RIM; g.stroke(); g.beginPath(); g.moveTo(-54, -2); g.lineTo(-84, -34); g.lineTo(-40, -30); g.closePath(); blob(g, '#ff9270', 4); },
  shell(g) { g.beginPath(); g.moveTo(-16, 66); g.lineTo(-76, -4); g.bezierCurveTo(-70, -90, 70, -90, 76, -4); g.lineTo(16, 66); g.closePath(); blob(g, '#ff9ed6'); g.strokeStyle = '#d95fa6'; g.lineWidth = 6; for (const x of [-46, -16, 16, 46]) { g.beginPath(); g.moveTo(x * .3, 60); g.lineTo(x * 1.2, -46); g.stroke(); } },
  apple(g) { g.beginPath(); g.moveTo(0, -34); g.bezierCurveTo(-90, -70, -80, 76, -14, 70); g.quadraticCurveTo(0, 62, 14, 70); g.bezierCurveTo(80, 76, 90, -70, 0, -34); blob(g, '#ff4d5e'); g.beginPath(); g.moveTo(0, -36); g.quadraticCurveTo(4, -64, 16, -78); g.lineWidth = 9; g.strokeStyle = '#b87945'; g.stroke(); oval(g, 34, -66, 24, 11, -.4); blob(g, '#3ddc74', 4); },
  boat(g) { g.beginPath(); g.moveTo(-88, 16); g.lineTo(88, 16); g.lineTo(58, 66); g.lineTo(-62, 66); g.closePath(); blob(g, '#ff6f61'); rr(g, -40, -26, 72, 42, 6); blob(g, '#eef8ff'); rr(g, -14, -78, 28, 52, 5); blob(g, '#ffc928'); for (const x of [-22, 12]) dot(g, x, -5, 9, '#38b6ff'); },
  wave(g, c, o) { for (let r = 0; r < 3; r++) { g.beginPath(); for (let x = -86; x <= 86; x += 6) { const y = -36 + r * 40 + Math.sin(x / 17 + o.t * 3 + r) * 14; x === -86 ? g.moveTo(x, y) : g.lineTo(x, y); } g.lineCap = 'round'; g.lineWidth = 24; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 15; g.strokeStyle = ['#7fdcff', '#38b6ff', '#2079e0'][r]; g.stroke(); } },
  storm(g) { g.beginPath(); g.moveTo(8, 6); g.lineTo(-24, 52); g.lineTo(2, 50); g.lineTo(-14, 94); g.lineTo(38, 36); g.lineTo(12, 38); g.lineTo(34, 6); g.closePath(); blob(g, '#ffd23f'); g.beginPath(); g.arc(-42, -14, 34, .5 * Math.PI, 1.6 * Math.PI); g.arc(-2, -44, 40, 1.1 * Math.PI, 1.9 * Math.PI); g.arc(46, -14, 34, 1.4 * Math.PI, .5 * Math.PI); g.closePath(); blob(g, '#8d9fc7'); },
  bubbles(g, c, o) { [[-30, 20, 36], [34, -8, 28], [-8, -50, 20], [36, 52, 16], [-58, -36, 12]].forEach(([x, y, r], i) => { const yy = y + Math.sin(o.t * 2 + i) * 6; oval(g, x, yy, r, r); g.fillStyle = 'rgba(125,215,255,.45)'; g.fill(); g.lineWidth = 5; g.strokeStyle = RIM; g.stroke(); dot(g, x - r * .35, yy - r * .35, r * .2, '#fff'); }); },
  bell(g, c, o) { g.save(); g.rotate(Math.sin(o.t * 4) * .15); dot(g, 0, 62, 15, '#b8860b'); g.beginPath(); g.moveTo(-70, 48); g.quadraticCurveTo(-46, 24, -44, -20); g.bezierCurveTo(-42, -86, 42, -86, 44, -20); g.quadraticCurveTo(46, 24, 70, 48); g.closePath(); blob(g, '#ffc928'); g.restore(); },
  tap(g, c, o) { rr(g, -14, -76, 28, 36, 6); blob(g, '#b9cde0'); g.beginPath(); g.moveTo(-80, -44); g.lineTo(30, -44); g.quadraticCurveTo(62, -42, 60, 4); g.lineTo(26, 4); g.quadraticCurveTo(26, -12, 10, -12); g.lineTo(-80, -12); g.closePath(); blob(g, '#b9cde0'); for (let i = 0; i < 3; i++) dot(g, 43, 20 + ((o.t * 90 + i * 28) % 84), 11, '#38b6ff'); },
  rain(g, c, o) { for (let i = 0; i < 6; i++) { const y = ((o.t * 70 + i * 37) % 90); g.beginPath(); g.moveTo(-60 + i * 24, y); g.lineTo(-66 + i * 24, y + 20); g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#38b6ff'; g.stroke(); } g.beginPath(); g.arc(-42, -24, 34, .5 * Math.PI, 1.6 * Math.PI); g.arc(-2, -52, 38, 1.1 * Math.PI, 1.9 * Math.PI); g.arc(46, -24, 34, 1.4 * Math.PI, .5 * Math.PI); g.closePath(); blob(g, '#dce8fa'); },
  chest(g, c, o) { const k = o.open || 0; g.save(); g.translate(0, -8); g.rotate(-k * .5); g.translate(0, -k * 26); g.beginPath(); g.moveTo(-78, 0); g.bezierCurveTo(-78, -66, 78, -66, 78, 0); g.closePath(); blob(g, '#b5682e'); g.fillStyle = '#ffc928'; g.fillRect(-12, -46, 24, 46); g.restore(); if (k > .1) { oval(g, 0, 0, 66, 20 * k); g.fillStyle = '#fff3a0'; g.fill(); } rr(g, -78, 0, 156, 72, 8); blob(g, '#c97a3a'); g.fillStyle = '#ffc928'; g.fillRect(-12, 0, 24, 30); g.fillRect(-75, 0, 14, 69); g.fillRect(61, 0, 14, 69); },
  art(g, c, o) { for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU + o.t * .3); oval(g, 46, 0, 36, 15); blob(g, COLOURS[i % 6].c, 4); g.restore(); } dot(g, 0, 0, 17, '#fff'); },
  ear(g, c, o) { shellRings(g, o.t); g.save(); g.scale(.72, .72); THINGS.shell(g); g.restore(); },
  reel(g, c, o) { for (let i = 0; i < 3; i++) { rr(g, -88 + i * 60, -52, 54, 104, 12); blob(g, [COLOURS[0], COLOURS[1], COLOURS[3]][i].c); g.save(); rr(g, -84 + i * 60, -48, 46, 96, 9); g.clip(); const y = ((o.t * 60 + i * 30) % 96) - 48; dot(g, -61 + i * 60, y, 14, '#fff'); dot(g, -61 + i * 60, y - 96, 14, '#fff'); g.restore(); } },
  lock(g) { g.beginPath(); g.arc(0, -20, 34, Math.PI, 0); g.lineTo(34, 6); g.moveTo(-34, -20); g.lineTo(-34, 6); g.lineWidth = 16; g.strokeStyle = RIM; g.stroke(); rr(g, -54, 0, 108, 78, 16); blob(g, '#ffc928'); dot(g, 0, 34, 12, INK); },
  sunrise(g) { for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * 60, 30 + Math.sin(a) * 60); g.lineTo(Math.cos(a) * 88, 30 + Math.sin(a) * 88); g.lineWidth = 13; g.lineCap = 'round'; g.strokeStyle = '#ffc928'; g.stroke(); } g.beginPath(); g.arc(0, 30, 46, Math.PI, 0); g.closePath(); blob(g, '#ff9f45'); g.beginPath(); g.moveTo(-88, 50); g.lineTo(88, 50); g.lineWidth = 12; g.strokeStyle = RIM; g.stroke(); },
  moon(g) { g.beginPath(); g.arc(0, 0, 70, .22 * Math.PI, 1.55 * Math.PI); g.arc(26, -22, 56, 1.42 * Math.PI, .32 * Math.PI, true); g.closePath(); blob(g, '#ffe27a'); dot(g, 48, -34, 8, '#fff'); dot(g, 70, 8, 5, '#fff'); },
  tick(g) { g.beginPath(); g.moveTo(-56, 4); g.lineTo(-16, 44); g.lineTo(58, -42); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#fff'; g.stroke(); g.lineWidth = 22; g.strokeStyle = '#17b877'; g.stroke(); },
  broom(g) { g.save(); g.rotate(.5); g.beginPath(); g.moveTo(0, -92); g.lineTo(0, 20); g.lineWidth = 18; g.lineCap = 'round'; g.strokeStyle = RIM; g.stroke(); g.lineWidth = 10; g.strokeStyle = '#c97a3a'; g.stroke(); g.beginPath(); g.moveTo(-22, 14); g.lineTo(22, 14); g.lineTo(44, 84); g.lineTo(-44, 84); g.closePath(); blob(g, '#ffc928'); g.fillStyle = '#ff6f61'; g.fillRect(-24, 18, 48, 14); g.restore(); },
  gather(g) { for (const [k, x, y] of [['bread', -46, -30], ['cheese', 50, -34], ['spread', 0, 46]]) { g.save(); g.translate(x, y); g.scale(.5, .5); THINGS[k](g); g.restore(); } },
};
function shellRings(g, t) { for (let i = 0; i < 3; i++) { const k = (t * .7 + i / 3) % 1; oval(g, 0, 0, 40 + k * 56, 40 + k * 56); g.lineWidth = 6; g.strokeStyle = `rgba(127,220,255,${1 - k})`; g.stroke(); } }

const FACES = { // one-tap feelings
  amazed: ['#38b6ff', 0], happy: ['#ffc928', 1], laughing: ['#2fe0a5', 2], sad: ['#a97bff', 3], scared: ['#ff7ac8', 4], sleepy: ['#a97bff', 5],
};
function face(g, kind, o) {
  const [c, k] = FACES[kind]; oval(g, 0, 0, 82, 82); blob(g, body(g, c, 82), 6);
  g.strokeStyle = g.fillStyle = INK; g.lineWidth = 11; g.lineCap = 'round';
  if (k === 5) for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 30, -20, 15, 0, Math.PI); g.stroke(); } else if (k === 2) for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 30, -14, 15, Math.PI, 0); g.stroke(); } else for (const s of [-1, 1]) dot(g, s * 30, -18, k === 0 || k === 4 ? 15 : 11, INK);
  g.beginPath();
  if (k === 0 || k === 5) { g.ellipse(0, 36, k ? 11 : 16, k ? 13 : 22, 0, 0, TAU); g.fill(); } else if (k === 1) { g.arc(0, 12, 38, .12 * Math.PI, .88 * Math.PI); g.stroke(); } else if (k === 2) { g.arc(0, 14, 40, 0, Math.PI); g.closePath(); g.fill(); } else if (k === 3) { g.arc(0, 62, 34, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); } else { g.moveTo(-34, 38); for (let i = 0; i < 6; i++) g.lineTo(-22 + i * 11, i % 2 ? 38 : 26); g.stroke(); }
}

export const isCreature = k => k in CREATURES;
// Draw any figure centred on x,y. size = height of the box it fits in.
export function draw(g, kind, x, y, size, o = {}) {
  o = { t: 0, ...o }; const c = o.color || DEFAULT[kind] || '#38b6ff';
  g.save(); g.translate(x, y); g.scale((o.flip ? -1 : 1) * size / 200 * (o.sx || 1), size / 200 * (o.sy || 1)); if (o.rot) g.rotate(o.rot);
  if (CREATURES[kind]) CREATURES[kind](g, c, o); else if (THINGS[kind]) THINGS[kind](g, c, o); else if (FACES[kind]) face(g, kind, o);
  else { g.font = '130px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(kind || '⭐', 0, 8); } // quests written by a parent may carry an emoji
  g.restore();
}
const DEFAULT = { octopus: '#ff6f61', turtle: '#2fe0a5', puffer: '#ffc928', jelly: '#ff7ac8', crab: '#ff5a4d', whale: '#38b6ff', fish: '#ff8a3d', seahorse: '#ffc928', star: '#ff8a3d', ray: '#a97bff' };

// ---------- world globes for the map ----------
const GLOBE = {
  underwater: ['#0c5fb8', '#062a63'], space: ['#3a2a86', '#120b3b'], earth: ['#c8683a', '#4b2036'], animals: ['#e0a02c', '#6a3f10'],
  nature: ['#2fa35c', '#0d4630'], history: ['#d3a75a', '#6b4a22'], money: ['#1fa08a', '#0c4550'],
};
export function globe(g, id, x, y, r, t, { locked = false, glow = 0 } = {}) {
  const [a, b] = GLOBE[id] || GLOBE.underwater;
  g.save(); g.translate(x, y);
  if (glow) { const q = g.createRadialGradient(0, 0, r * .9, 0, 0, r * 1.35); q.addColorStop(0, `rgba(255,226,122,${.55 * glow})`); q.addColorStop(1, 'rgba(255,226,122,0)'); g.fillStyle = q; g.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8); }
  oval(g, 0, 0, r, r); g.save(); g.clip(); const q = g.createLinearGradient(0, -r, 0, r); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(-r, -r, 2 * r, 2 * r);
  const k = r / 100; g.scale(k, k); GLOBE_ART[id](g, t); g.restore();
  if (locked) { oval(g, 0, 0, r, r); g.fillStyle = 'rgba(6,12,30,.62)'; g.fill(); }
  oval(g, 0, 0, r, r); g.lineWidth = Math.max(5, r * .045); g.strokeStyle = locked ? '#8fa3cf' : RIM; g.stroke();
  oval(g, -r * .42, -r * .55, r * .26, r * .11, -.6); g.fillStyle = 'rgba(255,255,255,.28)'; g.fill(); g.restore();
}
const GLOBE_ART = {
  underwater(g, t) { g.beginPath(); g.moveTo(-100, 62); g.quadraticCurveTo(0, 40, 100, 66); g.lineTo(100, 100); g.lineTo(-100, 100); g.fillStyle = '#e8cf95'; g.fill(); draw(g, 'seaweed', -58, 34, 80, { t }); draw(g, 'star', 48, 62, 44, { t }); draw(g, 'whale', 8 + Math.sin(t * .6) * 10, -26, 104, { t }); draw(g, 'fish', 46 - Math.sin(t) * 12, 20, 44, { t, flip: true }); },
  space(g, t) { for (let i = 0; i < 24; i++) dot(g, (i * 53 % 200) - 100, (i * 97 % 200) - 100, 1.5 + i % 3, `rgba(255,255,255,${.6 + .4 * Math.sin(t + i)})`); oval(g, 0, 8, 44, 44); blob(g, '#ff9f45'); g.beginPath(); g.ellipse(0, 8, 78, 20, -.35, -.25, Math.PI + .25); g.lineWidth = 11; g.strokeStyle = '#ffe27a'; g.stroke(); dot(g, 58, -54, 14, '#dfe6ff'); },
  earth(g) { g.beginPath(); g.moveTo(-100, 70); g.lineTo(-30, -44); g.lineTo(6, 12); g.lineTo(34, -20); g.lineTo(100, 70); g.closePath(); blob(g, '#7b8bb0'); g.beginPath(); g.moveTo(-52, -8); g.lineTo(-30, -44); g.lineTo(-6, -6); g.lineTo(-28, 4); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.fillStyle = '#38b6ff'; g.fillRect(-100, 66, 200, 40); draw(g, 'storm', 52, -50, 74); },
  animals(g) { oval(g, 0, 28, 40, 33); blob(g, '#fff3d6'); for (const [x, y] of [[-52, -8], [-20, -38], [20, -38], [52, -8]]) { oval(g, x, y, 15, 21); blob(g, '#fff3d6'); } },
  nature(g) { g.beginPath(); g.moveTo(0, 100); g.lineTo(0, 0); g.lineWidth = 12; g.strokeStyle = '#8ff0a4'; g.stroke(); for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -18); g.rotate(i / 6 * TAU); oval(g, 32, 0, 24, 16); blob(g, '#ff7ac8'); g.restore(); } dot(g, 0, -18, 17, '#ffc928'); oval(g, 28, 56, 28, 12, -.5); blob(g, '#8ff0a4'); },
  history(g) { dot(g, 52, -52, 20, '#fff3a0'); g.beginPath(); g.moveTo(-84, 62); g.lineTo(-8, -48); g.lineTo(68, 62); g.closePath(); blob(g, '#ffe0a0'); g.beginPath(); g.moveTo(-8, -48); g.lineTo(68, 62); g.lineTo(14, 62); g.closePath(); g.fillStyle = '#c98f45'; g.fill(); },
  money(g) { for (const [x, y, r] of [[-28, 24, 40], [34, -8, 46]]) { oval(g, x, y, r, r); blob(g, '#ffc928'); g.fillStyle = '#7a5200'; g.font = `900 ${r * 1.2}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', x, y + 3); } },
};
