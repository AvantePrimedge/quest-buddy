// Her world: making the two girls, world map, living reef, games, calm break, quest scenes and the surprise.
// Session: play -> break -> quest -> surprise. Nothing is ever marked wrong and nothing is ever lost.
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import * as P from './planner.js';
import * as K from './packs.js';
import * as Lv from './levels.js';
import * as Stage from './stage.js';
import { draw, globe, land, rays, COLOURS } from './art.js';
import { LAND, motesOf } from './art-worlds.js';
import { h, mount } from './ui.js';
import * as Kid from './kid.js';
import * as Topics from './topics.js';
import * as Girls from './girls.js';
import * as H from './holiday.js';
import { topicFor, addDays } from './plan.js';

const { pic } = Stage;
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const wait = ms => new Promise(r => setTimeout(r, ms));
const say = t => V.speak(t);
// Both girls, head and shoulders, dressed for this week's world.
export const girlsPic = (px = 150) => pic('girls', px, () => ({ outfit: outfit() }));
const outfit = () => ({ underwater: 'dive', space: 'space' })[here()] || 'day';

// ---------- screen helpers ----------
let live = 0; // changes whenever the screen changes, so late timers and speech know to stop
const alive = me => me === live;
export function leave() { live++; }
// Screens where holiday mode may stop her to move: the map, the world hub and Create. Never part-way through a quest or a story.
let safe = -1; export const safeNow = () => safe === live;
export function reset() { ses = null; at = null; } // leaving a parent's preview
// A see-through layer over the canvas: only its buttons take touches.
export function layer({ title, onExit, again, mid, foot, cls = '' }) {
  mount(h('main', { class: 'kid over ' + cls },
    h('div', { class: 'kid-top' },
      onExit ? h('button', { class: 'home-btn', 'aria-label': 'Stop', onclick: onExit }, '✕') : h('span', { class: 'ph' }),
      h('div', { class: 'kid-top-title' }, title || ''),
      again ? h('button', { class: 'again', 'aria-label': 'Say it again', onclick: again }, soundIcon()) : h('span', { class: 'ph' })),
    h('div', { class: 'kid-body' }, mid), foot ? h('div', { class: 'kid-actions' }, foot) : null));
}
export const soundIcon = () => h('span', { class: 'ico-sound', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="44" height="44"><path d="M3 9v6h4l6 5V4L7 9H3z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' });
const chevron = d => h('span', { class: 'ico-sound', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="52" height="52"><path d="${d}" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>` });
export const big = (label, onclick, cls = '') => h('button', { class: 'btn-big ' + cls, onclick }, label);

// ---------- what changes from world to world ----------
// Same four games everywhere, so nothing has to be learned twice. Only the place, the things and the words change.
const PLACES = {
  underwater: { mine: 'Your ocean', grows: 'Your ocean is growing. Touch anything.', touch: 'Choose one, or touch the water.', rest: 'Good dive. Time for a rest, then our quest.', enter: ' Tap to dive in.', go: 'Dive in', spin: "Let's see what's down here. Tap spin.", extras: [{ pic: 'fish' }, { pic: 'squid' }], reels: ['manta', 'wave', 'ship'],
    feed: { name: 'Feed', pic: 'feed', who: 'angler', sound: 'snap', done: 'glow', ask: 'The anglerfish is hungry. Remember the order.', end: ['All gone. Look at it glow.', 'That was the right order.'] } },
  space: { mine: 'Your space', grows: 'Your space is growing. Touch anything.', touch: 'Choose one, or touch the stars.', rest: 'Good trip. Time for a rest, then our quest.', enter: ' Tap to blast off.', go: 'Blast off', spin: "Let's see what's out here. Tap spin.", extras: [{ pic: 'comet' }, { pic: 'station' }], reels: ['astronaut', 'create', 'mars'],
    feed: { name: 'Pack', pic: 'bag', who: 'rocket', sound: 'clang1', done: 'rocket', ask: 'The rocket is packing. Remember the order.', end: ['All packed. Engines on.', 'That was the right order.'] } },
  earth: { mine: 'Your Earth', grows: 'Your Earth is growing. Touch anything.', touch: 'Choose one, or touch the sky.', rest: 'Good climb. Time for a rest, then our quest.', enter: ' Tap to climb in.', go: 'Climb in', spin: "Let's see what's up here. Tap spin.", extras: [{ pic: 'eagle' }], reels: ['volcano', 'create', 'mountain'],
    feed: { name: 'Pack', pic: 'bag', who: 'bag', sound: 'snap', done: 'glow', ask: "We're packing for a climb. Remember the order.", end: ['All packed. Up we go.', 'That was the right order.'] } },
  animals: { mine: 'Your kingdom', grows: 'Your kingdom is growing. Touch anything.', touch: 'Choose one, or touch an animal.', rest: 'Good safari. Time for a rest, then our quest.', enter: ' Tap to head out.', go: 'Head out', spin: "Let's see who is here. Tap spin.", extras: [{ pic: 'lion' }, { pic: 'eagle' }], reels: ['lion', 'create', 'tree'],
    feed: { name: 'Feed', pic: 'leaf', who: 'elephant', sound: 'crunch1', done: 'elephant', ask: 'The elephant is hungry. Remember the order.', end: ['All gone. One happy elephant.', 'That was the right order.'] } },
  nature: { mine: 'Your forest', grows: 'Your forest is growing. Touch anything.', touch: 'Choose one, or touch the lights.', rest: 'Good walk. Time for a rest, then our quest.', enter: ' Tap to walk in.', go: 'Walk in', spin: "Let's see what's growing. Tap spin.", extras: [{ pic: 'butterfly' }, { pic: 'bee' }], reels: ['bee', 'create', 'flower'],
    feed: { name: 'Spot', pic: 'eye', who: 'list', sound: 'snap', done: 'birds', ask: "We're making a nature list. Remember the order.", end: ['The list is done. Good spotting.', 'That was the right order.'] } },
  history: { mine: 'Your dig', grows: 'Your dig is growing. Touch anything.', touch: 'Choose one, or touch the stars.', rest: 'Good dig. Time for a rest, then our quest.', enter: ' Tap to go back in time.', go: 'Go back', spin: "Let's see what happened here. Tap spin.", extras: [{ pic: 'wheel' }, { pic: 'vase' }], reels: ['wheel', 'create', 'pyramid'],
    feed: { name: 'Dig', pic: 'treasure', who: 'treasure', sound: 'snap', done: 'harp', ask: "We're filling the chest. Remember the order.", end: ['The chest is full. What a find.', 'That was the right order.'] } },
  money: { mine: 'Your market', grows: 'Your market is growing. Touch anything.', touch: 'Choose one, or touch the lights.', rest: 'Good trip to the market. Time for a rest, then our quest.', enter: ' Tap to go in.', go: 'Go in', spin: "Let's see what's at the market. Tap spin.", extras: [{ pic: 'cart' }, { pic: 'jar' }], reels: ['coin', 'create', 'shop'],
    feed: { name: 'Shop', pic: 'cart', who: 'cart', sound: 'snap', done: 'coins', ask: "We're shopping. Remember the order.", end: ['All in the trolley. Good shopping.', 'That was the right order.'] } },
};
let at = null; // the world she is in, or this week's world on every other screen
const here = () => { if (ses) return ses.world; if (at) return at; const t = topicFor(), w = t && K.WORLDS.find(x => x.id === t.world); return w && PLACES[w.id] && K.isOpen(w.id) ? w.id : 'underwater'; };
const place = () => PLACES[here()] || PLACES.underwater;

// ---------- the ocean ----------
const motes = []; // drifting lights and sonar rings, shared by every scene
function spark(x, y, n = 8, spread = 14) { for (let i = 0; i < n && motes.length < 160; i++) motes.push({ x: x + rnd(-spread, spread), y: y + rnd(-spread, spread), vx: rnd(-46, 46), vy: rnd(-60, 20), r: rnd(1.6, 4.6), life: rnd(1, 2.2), c: any(['127,240,255', '223,250,255', '120,255,215']) }); }
const ring = (x, y, r = 90) => motes.push({ x, y, ring: r, life: 1 });
function drawSparks(g, dt) {
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = motes.length - 1; i >= 0; i--) { const p = motes[i]; p.life -= dt; if (p.life <= 0) { motes.splice(i, 1); continue; } const a = Math.min(1, p.life);
    if (p.ring) { g.beginPath(); g.arc(p.x, p.y, p.ring * (1 - a * a), 0, TAU); g.lineWidth = 1 + 4 * a; g.strokeStyle = `rgba(127,240,255,${a * .8})`; g.stroke(); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .985; for (const [k, b] of [[3.4, .14], [1.9, .3], [1, .95]]) { g.beginPath(); g.arc(p.x, p.y, p.r * k, 0, TAU); g.fillStyle = `rgba(${p.c},${b * a})`; g.fill(); } }
  g.restore();
}
// The picture behind everything. It is painted once per size. Until its file arrives, plain colours stand in.
function still(id, growth, W, H) {
  const sc = Girls.scene(id, growth, W, H); if (!sc) return Stage.cached(id + growth, (q, w, hh) => land(q, w, hh, id, growth));
  if (sc.img) Stage.cached(sc.path, (q, w, hh) => Girls.paintScene(q, w, hh, sc.img)); else Stage.cached('plain' + id, (q, w, hh) => { const f = q.createLinearGradient(0, 0, 0, hh); sc.sky.forEach((c, i) => f.addColorStop(i / (sc.sky.length - 1), c)); q.fillStyle = f; q.fillRect(0, 0, w, hh); });
}
let water = null; // light shafts, drifting specks and a far-off school of fish, made once per screen size
function sea(g, W, H, t, { calm = false, growth = 0 } = {}) {
  still('underwater', growth, W, H);
  if (!water || water.W !== W || water.H !== H) water = { W, H, shafts: rays(W, H), snow: Array.from({ length: 70 }, () => [rnd(0, W), rnd(0, H), rnd(.7, 2.4), rnd(3, 12)]), fish: Array.from({ length: 44 }, () => { const a = rnd(0, TAU), r = Math.sqrt(Math.random()); return [Math.cos(a) * r, Math.sin(a) * r, rnd(5, 9), rnd(0, 9)]; }) };
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 + .12 * Math.sin(t * .4); g.drawImage(water.shafts, Math.sin(t * .11) * W * .03 - W * .04, 0, W * 1.08, H); g.restore();
  g.save(); g.globalAlpha = .38; draw(g, 'whale', W * (((t * .011 + .22) % 1.5) - .2), H * (.2 + .02 * Math.sin(t * .3)), H * .3, { t: t * .5, color: '#2a86a0' }); g.restore();
  const cx = W * (1.2 - ((t * .017 + .42) % 1.5)), cy = H * (.27 + .04 * Math.sin(t * .23)); g.fillStyle = 'rgba(170,235,250,.55)'; g.beginPath(); for (const [x, y, s, p] of water.fish) { const fx = cx + x * W * .13 + Math.sin(t * .7 + p) * 7, fy = cy + y * H * .07 + Math.sin(t * .9 + p * 2) * 5; g.moveTo(fx - s, fy); g.quadraticCurveTo(fx, fy - s * .5, fx + s, fy); g.lineTo(fx + s * 1.6, fy - s * .42); g.lineTo(fx + s * 1.6, fy + s * .42); g.lineTo(fx + s, fy); g.quadraticCurveTo(fx, fy + s * .5, fx - s, fy); } g.fill();
  g.fillStyle = 'rgba(200,248,255,.5)'; g.beginPath(); for (const [x, y, r, v] of water.snow) { const px = (x + Math.sin(t * .3 + y) * 14 + W) % W, py = (y + t * v * (calm ? .6 : 1)) % H; g.moveTo(px + r, py); g.arc(px, py, r, 0, TAU); } g.fill();
}
// Open space: stars that twinkle, a planet drifting past and now and then a shooting star.
let stars = null;
function sky(g, W, H, t, { calm = false, growth = 0 } = {}) {
  still('space', growth, W, H);
  if (!stars || stars.W !== W || stars.H !== H) stars = { W, H, dots: Array.from({ length: 80 }, () => [rnd(0, W), rnd(0, H * .8), rnd(.8, 2.6), rnd(0, 9)]) };
  g.fillStyle = '#fff'; for (const [x, y, r, p] of stars.dots) { g.globalAlpha = .3 + .5 * Math.sin(t * .7 + p) ** 2; g.beginPath(); g.arc((x + t * (calm ? 1 : 2) * r) % W, y, r, 0, TAU); g.fill(); } g.globalAlpha = 1;
  const k = (t % 11) / 1.6; if (k < 1 && !calm) { const n = Math.floor(t / 11), x = W * (.15 + (n * .37 % .5)) + k * W * .3, y = H * (.06 + (n * .23 % .18)) + k * H * .12, q = g.createLinearGradient(x, y, x - W * .1, y - H * .04); q.addColorStop(0, `rgba(255,255,255,${1 - k})`); q.addColorStop(1, 'rgba(160,140,255,0)'); g.strokeStyle = q; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - W * .1, y - H * .04); g.stroke(); }
}
// On land: still scenery, with embers, fireflies or dust drifting through it.
let dust = null;
function ground(g, W, H, t, { calm = false, growth = 0 } = {}, id) {
  still(id, growth, W, H); const [rgb, up] = motesOf(id);
  if (!dust || dust.W !== W || dust.H !== H) dust = { W, H, dots: Array.from({ length: 46 }, () => [rnd(0, W), rnd(0, H), rnd(1, 2.8), rnd(0, 9)]) };
  g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y, r, p] of dust.dots) { const px = (x + Math.sin(t * .3 + p) * 26 + W) % W, py = (((y + t * up * (calm ? .5 : 1) * (.5 + r / 3)) % H) + H) % H, a = .25 + .55 * Math.sin(t * .6 + p) ** 2; for (const [k, b] of [[4, .14], [1, .9]]) { g.beginPath(); g.arc(px, py, r * k, 0, TAU); g.fillStyle = `rgba(${rgb},${a * b})`; g.fill(); } } g.restore();
}
const scenery = (g, W, H, t, o) => { const w = here(); if (LAND.includes(w)) ground(g, W, H, t, o, w); else (w === 'space' ? sky : sea)(g, W, H, t, o); };
// Water and space let everything float. On land, flyers fly, animals and wheels move along the ground, and the rest stays put.
const FLY = ['eagle', 'bee', 'butterfly'], WALK = ['elephant', 'giraffe', 'lion', 'kangaroo', 'snake', 'penguin', 'frog', 'wheel', 'cart'];
const moves = pic => (!LAND.includes(here()) || FLY.includes(pic) ? 'float' : WALK.includes(pic) ? 'walk' : 'still');
const growth = () => Math.min(9, K.pearls(here()));

// Where the girls stand: above the buttons on a wide screen, and always large enough to see their faces.
const standing = (W, H, feet) => { if (document.body.classList.contains('previewing')) H -= 68; const y = H * (feet || (W > H ? .60 : .56)); return { x: W * .5, y, h: Math.min(y * .98, W * .8) }; };

// Living ocean: she can tap, hold and drag anywhere and something always answers.
function reefScene({ calm = false, fish = true } = {}) {
  let swim = []; let finger = null;
  const crew = S.get().adv.crew.filter(c => (c.world || 'underwater') === here());
  const kinds = !fish ? [] : crew.length ? crew.slice(-6) : place().extras;
  return {
    resize(W, H) { swim = kinds.map((c, i) => ({ ...c, x: rnd(.1, .9) * W, y: rnd(.16, .56) * H, vx: (i % 2 ? 1 : -1) * rnd(16, 34), ph: i * 2, sz: c.pic === 'whale' ? H * .28 : H * .17, rush: 0, go: moves(c.pic) })); const set = swim.filter(s => s.go !== 'float'); set.forEach((s, i) => { s.y = H * .79; s.x = W * (i % 2 ? .93 - (i >> 1) * .15 : .07 + (i >> 1) * .15); if (s.pic === 'rainbow') s.y = H * .24; }); },
    down(x, y) {
      finger = { x, y }; spark(x, y, 7); ring(x, y); const hit = swim.find(s => Math.hypot(s.x - x, s.y - y) < s.sz * .6), b = this.girlsAt;
      if (hit) { hit.rush = 1; FX.play(hit.pic in FX.LENGTH ? hit.pic : 'swoosh'); } else if (b && Math.abs(b.x - x) < b.h * .34 && y > b.y - b.h * .95 && y < b.y) { Girls.react(any(['wave', 'cheer']), 1.8); FX.play('glow'); } else FX.play('note', Math.floor((1 - y / Stage.size().h) * 9));
    },
    move(x, y, pressed) { if (finger && pressed && Math.hypot(finger.x - x, finger.y - y) > 18) { spark(x, y, 2, 6); finger = { x, y }; } },
    up() { finger = null; },
    draw(g, W, H, t, dt) {
      scenery(g, W, H, t, { calm, growth: growth() });
      for (const s of swim) {
        if (s.go === 'still') { s.rush = Math.max(0, s.rush - dt * .8); draw(g, s.pic, s.x, s.y, s.sz * (1 + Math.sin(s.rush * Math.PI) * .1), { t, color: s.color }); continue; }
        const walk = s.go === 'walk';
        if (finger) { s.x += (finger.x - s.x) * dt * .7; if (!walk) s.y += (finger.y - s.y) * dt * .7; if (Math.abs(finger.x - s.x) > 8) s.vx = Math.sign(finger.x - s.x) * Math.abs(s.vx); }
        s.x += s.vx * dt * (calm ? .5 : 1) * (1 + s.rush * 9); if (s.x < s.sz * .4) s.vx = Math.abs(s.vx); if (s.x > W - s.sz * .4) s.vx = -Math.abs(s.vx); s.rush = Math.max(0, s.rush - dt * .8);
        draw(g, s.pic, s.x, s.y + (walk ? -Math.abs(Math.sin(t * (s.rush ? 9 : 2.6) + s.ph)) * (s.pic === 'kangaroo' || s.pic === 'frog' ? 16 : 3) : Math.sin(t * .8 + s.ph) * 10), s.sz, { ...(s.pic === 'wheel' ? { rot: s.x / (s.sz * .45) * Math.sign(s.vx) } : null), t: t * (1 + s.rush * .2) + s.ph, color: s.color, flip: s.vx < 0, talk: s.rush > 0 });
      }
      if (this.girlsAt) { const b = this.girlsAt; Girls.pairIn(here(), g, b.x, b.y, b.h, { t }); }
      drawSparks(g, dt);
    },
  };
}
export function backdrop() { const s = Stage.getScene(); if (s && s.plain) { Stage.show(true); return; } const r = reefScene({ calm: true, fish: false }); r.plain = true; Stage.setScene(r); }

// ---------- making the two girls (first open) ----------
// She styles both. Every choice shows at once, a good one is already picked, and "All done" is there from the first screen.
const NAMES = [['Nova', 'Zara', 'Indigo', 'Skye'], ['Coral', 'Maya', 'Echo', 'Luna']];
export function maker(done) {
  const me = ++live, made = Girls.girls().map(x => ({ ...x })); let i = 0, who = 0, all = false; made.forEach((x, k) => { x.name = x.name || NAMES[k][0]; }); Girls.tryOn(made);
  const sc = reefScene({ calm: true, fish: false }), base = sc.draw; sc.down = (x, y) => { spark(x, y, 7); Girls.react(any(['wave', 'cheer']), 1.8); FX.play('glow'); };
  sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); const y = H * (W > H ? .60 : .55), hh = y * .98; if (all || !step()) Girls.pair(g, W / 2, y, hh, { t }); else Girls.girl(g, who, W / 2, y + hh * .98, hh * 2, { t }); };
  Stage.setScene(sc);
  const dot = c => () => h('span', { class: 'swatch', style: { background: c } }), her = k => made[k], opts = (list, el) => list.map(o => ({ v: o.id || o.c, label: o.name, el: el(o) }));
  const face = o => () => pic('girl', 120, () => ({ only: who, wear: { ...her(who), style: o.id, hair: (o.id === 'scarf') === (her(who).style === 'scarf') ? her(who).hair : o.id === 'scarf' ? Girls.SCARVES[0].c : Girls.HAIRS[1].c } }));
  const part = k => [
    { who: k, q: k ? 'Now your sister. Choose her hair.' : 'This is you. Choose your hair.', show: k ? 'Your sister' : 'This is you', opts: () => opts(Girls.STYLES, face), at: 'style', set: v => { const was = her(k).style === 'scarf', now = v === 'scarf'; her(k).style = v; if (was !== now) her(k).hair = now ? Girls.SCARVES[k].c : Girls.HAIRS[1].c; } },
    { who: k, q: () => (her(k).style === 'scarf' ? 'Choose a scarf colour.' : 'Choose a hair colour.'), opts: () => opts(her(k).style === 'scarf' ? Girls.SCARVES : Girls.HAIRS, o => dot(o.c)), at: 'hair', set: v => { her(k).hair = v; } },
    { who: k, q: 'Choose a skin colour.', opts: () => opts(Girls.SKINS, o => dot(o.c)), at: 'skin', set: v => { her(k).skin = v; } },
    { who: k, q: 'Choose a clothes colour.', opts: () => opts(Girls.TOPS, o => dot(o.c)), at: 'colour', set: v => { her(k).colour = v; } },
    { who: k, q: k ? 'What is her name?' : 'What is your name here?', opts: () => NAMES[k].map(n => ({ v: n, label: n })), at: 'name', set: v => { her(k).name = v; }, mic: true },
  ];
  const steps = [...part(0), ...part(1)], step = () => steps[i];
  const show = () => {
    const st = step(); who = st.who; const q = typeof st.q === 'function' ? st.q() : st.q;
    const choose = (v, btn) => { st.set(v); FX.play('pop'); Girls.react('cheer', .9); row.querySelectorAll('.pick').forEach(x => x.classList.toggle('sel', x === btn)); };
    const row = h('div', { class: 'picks' }, st.opts().map(o => h('button', { class: 'pick' + (o.el ? '' : ' word') + (her(who)[st.at] === o.v ? ' sel' : ''), 'data-v': o.v, 'aria-label': o.label, onclick: e => { choose(o.v, e.currentTarget); say(o.label + '.'); } }, o.el ? o.el() : null, h('span', {}, o.label))));
    if (st.mic) { let ctl = null; const mic = h('button', { class: 'pick word', onclick: () => { if (ctl) return ctl.stop(); V.stopSpeaking(); mic.classList.add('sel'); ctl = V.listen({ allowRecording: false, maxMs: 6000, onDone: r => { ctl = null; if (!alive(me)) return; const n = (r.text || '').trim().slice(0, 18); if (n) { const nice = n[0].toUpperCase() + n.slice(1); mic.lastChild.textContent = nice; choose(nice, mic); } else { mic.classList.remove('sel'); say("I didn't hear that. Try again, or pick one."); } } }); } }, h('span', { class: 'mic-dot' }), h('span', {}, 'Say my own')); row.append(mic); }
    layer({ title: '', cls: 'maker', again: () => say(q), mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, (st.show || q).replace('.', '')), row],
      foot: [i ? h('button', { class: 'btn-small', onclick: () => { i--; show(); } }, 'Back') : null, big('Next', () => { if (++i < steps.length) return show(); finish(); }), h('button', { class: 'btn-small', onclick: finish }, 'All done')] });
    say(q);
  };
  const finish = async () => {
    if (all) return; all = true; S.update(s => { s.settings.girls = made; }); Girls.tryOn(null); FX.play('open'); Girls.react('cheer', 3); spark(innerWidth / 2, innerHeight * .3, 50, 160);
    layer({ mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, `${made[0].name} and ${made[1].name}`)], foot: big("Let's go", () => { live++; done(); }) });
    await say(`${made[0].name} and ${made[1].name}.`); if (alive(me)) say('Two explorers. Seven worlds to see.');
  };
  show(); return me;
}

// ---------- map: one world at a time ----------
let mapAt = 0, placed = false;
export function map(first) {
  if (H.dayDone()) return dayOver(); if (H.moveDue()) return moveBreak(() => map(false));
  const me = ++live; let shift = 0; at = null; FX.music(S.get().settings.music);
  const W = K.WORLDS, topic = topicFor(); if (!placed) { placed = true; const i = topic ? W.findIndex(w => w.id === topic.world) : 0; if (i > 0 && K.isOpen(W[i].id) && K.canPlay(W[i])) mapAt = i; } // open on this week's world
  const state = i => { const w = W[i], open = K.isOpen(w.id); return { w, open, ready: open && K.canPlay(w), prev: W[i - 1] }; };
  Stage.setScene({
    draw(g, w, hh, t, dt) {
      Stage.cached('map', (q, a, b) => { const gr = q.createRadialGradient(a / 2, b * .4, 40, a / 2, b * .4, a * .7); gr.addColorStop(0, '#0d3a56'); gr.addColorStop(.55, '#05182b'); gr.addColorStop(1, '#01070f'); q.fillStyle = gr; q.fillRect(0, 0, a, b); for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(255,255,255,${.2 + (i % 5) * .13})`; q.beginPath(); q.arc((i * 197.3) % a, (i * 331.7) % b, 1 + i % 3, 0, TAU); q.fill(); } });
      shift *= Math.exp(-dt * 7); const wide = w > hh, R = Math.min(hh * (wide ? .205 : .25), w * .24), cy = hh * (wide ? .31 : .38);
      for (const k of [-1, 1, 0]) { const i = mapAt + k; if (!W[i]) continue; const s = state(i), o = k + shift, near = 1 - Math.min(1, Math.abs(o)); globe(g, s.w.id, w / 2 + o * w * .44, cy + Math.sin(t * 1.1 + i) * 8, R * (.5 + .5 * near), t, { locked: !s.ready, glow: near && s.ready ? .7 + .3 * Math.sin(t * 2) : 0 }); if (!s.ready && near > .5) draw(g, 'lock', w / 2 + o * w * .44, cy + Math.sin(t * 1.1 + i) * 8, R * .7, { color: '#dffaff' }); }
      drawSparks(g, dt);
    },
    down(x, y) { spark(x, y, 7); ring(x, y); const { w } = Stage.size(); if (x < w * .28) return go(-1); if (x > w * .72) return go(1); enter(); },
  });
  const waits = () => P.sitting() === 'am' && !!(S.day().sit || {}).am, half = () => P.sitting() === 'pm' && !S.day().pearl && (S.day().played > .2 || !!S.day().q || P.justFinished()); // half-way through the day
  const go = d => { if (!W[mapAt + d]) return FX.play('soft'); mapAt += d; shift = d; FX.play('note', mapAt + 2); render(); say(line()); };
  const line = () => { const s = state(mapAt); return waits() ? 'Morning done. The rest is after school.' : s.ready && half() ? `${s.w.name}. Carry on where you stopped.` : s.ready ? (K.isNew(s.w.id) ? `${s.w.name}. Something new is here.` : `${s.w.name}.${PLACES[s.w.id].enter}`) : s.open ? `${s.w.name}. This world is nearly ready.` : `${s.w.name}. Collect pearls to open it.`; };
  const enter = () => { const s = state(mapAt); if (!s.ready || waits()) { FX.play('soft'); return say(line()); } if (P.justFinished()) { live++; return Topics.start('pm', () => map(true)); } FX.play('open'); live++; hub(s.w.id); };
  const render = () => {
    const s = state(mapAt), n = K.lit(s.open ? K.pearls(s.w.id) : K.pearls(s.prev.id));
    const showPearls = !s.open || s.ready; // pearls never stop counting: every five is a new stage of the same world
    const nowHr = new Date().getHours(), more = P.moreAfter();
    const dock = (id, icon, label, fn) => h('button', { class: `dock${id && P.sessionDone(id) ? ' done' : ''}`, onclick: () => { live++; FX.play('pop'); fn(); } }, pic(icon, 64), h('span', {}, label));
    mount(h('main', { class: 'kid over map' },
      h('div', { class: 'kid-top' }, h('button', { class: 'home-btn', 'aria-label': 'Change energy', onclick: () => { live++; Kid.checkin(true); } }, pic({ good: 'full', ok: 'half', low: 'low' }[S.day().energy] || 'full', 58)), topic ? h('button', { class: 'topic-chip', 'aria-label': 'My topics', onclick: () => { live++; FX.play('pop'); Topics.page(() => map(false)); } }, pic(topic.pic, 54), h('span', {}, 'My topics')) : h('span'), h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(line()) }, soundIcon())),
      h('div', { class: 'kid-body map-body' },
        h('button', { class: 'arrow left', 'aria-label': 'Back', disabled: mapAt === 0, onclick: () => go(-1) }, chevron('M15 4l-8 8 8 8')), h('button', { class: 'arrow right', 'aria-label': 'Next world', disabled: mapAt === W.length - 1, onclick: () => go(1) }, chevron('M9 4l8 8-8 8')),
        h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, s.w.name),
        showPearls ? pearlRow(n, s.open ? s.w : s.prev, s.open ? W[mapAt + 1] : s.w) : null,
        s.ready && waits() ? h('div', { class: 'mid-word' }, 'More after school') : s.ready ? big(half() ? 'Carry on' : K.isNew(s.w.id) ? 'See what\'s new' : PLACES[s.w.id].go, enter) : h('div', { class: 'mid-word' }, s.open ? 'Nearly ready' : 'Collect pearls')),
      h('div', { class: 'dock-row' },
        nowHr < 12 || !more ? dock('morning', 'sunrise', 'Morning', () => Kid.play('morning')) : dock(null, 'more', 'More', () => Kid.play('afternoon')),
        P.isBigDay() && P.approved('big').length && (P.adventureQuest() || {}).touchpoint !== 'big' ? dock('big', 'anchor', 'Big quest', () => Kid.play('big')) : null,
        dock(null, 'broom', 'Chores', () => Kid.chores()), dock('evening', 'moon', 'Story', () => Kid.play('evening')),
        h('button', { class: 'grownup', 'aria-label': 'Grown-ups: press and hold', ...Kid.holdHandlers(() => { live++; location.hash = '#/parent'; }) }, 'Hold: grown-ups'))));
  };
  render(); safe = me; if (first !== false) say(line()); return me;
}
// Pearls: where they come from and what they open, on screen and out loud. One a day, for doing the quest, even just trying.
const PEARL_WHY = 'You get one pearl every day you do your quest, even if you only try. Five pearls open the next world.';
function pearlRow(n, from, opens) {
  const today = !!S.day().pearl;
  return h('button', { class: 'pearl-box', 'aria-label': 'About pearls', onclick: () => { FX.play('pop'); say(PEARL_WHY); } },
    h('div', { class: 'pearls', role: 'img', 'aria-label': `${n} of ${K.PEARLS_TO_OPEN} pearls` }, Array.from({ length: K.PEARLS_TO_OPEN }, (_, i) => h('span', { class: i < n ? 'on' : '' }))),
    h('div', { class: 'pearl-note' }, `${n} of ${K.PEARLS_TO_OPEN} pearls${opens ? ` · 5 opens ${opens.name}` : ''}`),
    h('div', { class: 'pearl-note' + (today ? ' got' : '') }, today ? "Today's pearl ✓" : "Today's pearl: do your quest"));
}

// ---------- world hub ----------
let ses = null; // { world, start, games, hints, last }
const GAMES = [
  { id: 'listen', name: 'Listen', pic: 'listen', run: listenGame }, { id: 'feed', name: 'Feed', pic: 'feed', run: feedGame },
  { id: 'art', name: 'Create', pic: 'create', run: artGame }, { id: 'reels', name: 'Story', pic: 'story', run: storyGame }, { id: 'explore', name: 'Explore', pic: 'idea', run: exploreGame },
];
const minutes = since => (Date.now() - since) / 60000;
// Play time adds up within each sitting, so closing the app changes nothing. A long gap doesn't count.
function bank() { const now = Date.now(); if (ses) { S.update(() => { const d = S.day(), k = ses.am ? 'playedAm' : 'played'; d[k] = (d[k] || 0) + Math.min(5, (now - ses.mark) / 60000); }); ses.mark = now; } }
// In holiday mode she plays twice as long before the quest. A move break or a short rest also ends a game at its next round.
const playOver = () => { if (!ses) return false; bank(); return H.moveDue() || H.restDue() || (!S.day().pearl && S.day().played >= S.get().settings.playMinutes * (H.on() ? 2 : 1)); };
const more = n => (H.on() ? n + 2 : n); // holiday mode: two more rounds in each game
const morningOver = () => P.sitting() === 'am' && (bank(), S.day().playedAm >= S.get().settings.morningMinutes);
export function hub(world, back) {
  const me = ++live; Girls.warm(world); if (!ses) { at = world; ses = { world, am: P.sitting() === 'am', start: Date.now(), mark: Date.now(), games: [], hints: 0, full: 0 }; }
  if (H.dayDone()) return dayOver(); if (H.moveDue()) return moveBreak(() => hub(world, true)); if (H.restDue()) { H.restTaken(); return rest(() => hub(world, true), 'Keep going'); }
  const over = playOver(); if (morningOver()) return morningDone();
  const am = P.sitting() === 'am', left = P.adventureQuest() && !P.questDone();
  const fresh = K.isNew(world); K.markSeen(world);
  const sc = reefScene(); sc.resize = (r => function (W, H) { r.call(this, W, H); this.girlsAt = standing(W, H); })(sc.resize); Stage.setScene(sc);
  const time = over && !am; const text = time ? place().rest : am && !back ? 'Choose a game.' : back ? any(['What next?', 'Where to now?']) : fresh ? 'Something new is here. Choose one.' : place().touch;
  layer({ title: '', cls: 'hub', onExit: exitAsk, again: () => say(text),
    mid: [h('div', { class: 'spacer' }), time ? null : h('div', { class: 'picks games' }, GAMES.filter(gm => (gm.id !== 'explore' || K.content(world, 'explore').length) && (gm.id !== 'reels' || K.content(world, 'story').length)).map(gm => gm.id === 'feed' ? { ...gm, ...place().feed, id: 'feed' } : gm).map(gm => h('button', { class: 'pick', 'data-game': gm.id, onclick: () => { FX.play('pop'); ses.games.push(gm.id); S.update(() => { const d = S.day(); d.games = { ...d.games, [gm.id]: ((d.games || {})[gm.id] || 0) + 1 }; }); gm.run(); } }, pic(gm.pic, 92), h('span', {}, gm.name))))],
    foot: [am ? (ses.full || S.day().playedAm > 3 ? big('Finish ✓', morningDone) : null) : S.day().pearl && !left ? big('Finish ✓', () => { bank(); endPlayLog(); ses = null; map(false); }) : big(time ? 'Rest' : 'Quest', () => (time ? rest(quest, 'Quest') : quest())), h('button', { class: 'btn-small', onclick: () => crewPage() }, 'My finds'), !am && P.experiment(world) ? h('button', { class: 'btn-small', onclick: () => { FX.play('pop'); experiment(P.experiment(world)); } }, 'Experiment') : null, P.isBigDay() && !am && topicFor() ? h('button', { class: 'btn-small', onclick: () => { live++; Topics.write(topicFor(), () => hub(ses.world, true)); } }, 'Write') : null] });
  safe = me; if (!am && !S.day().pearl && !time && !back) say(text).then(() => alive(me) && say("Do your quest to get today's pearl.")); else say(text); return me;
}
function exitAsk() {
  live++; const text = 'Stop for now? You keep everything.'; backdrop();
  layer({ title: '', mid: [girlsPic(220), h('div', { class: 'big-word' }, 'Stop for now?')], foot: [big('Keep going', () => hub(ses.world, true)), big('Stop', () => { ses.stopped = true; bank(); endPlayLog(); ses = null; map(false); }, 'secondary')] }); say(text);
}
// The end of the morning: what's next, and what waits for after school.
function morningDone() {
  const me = ++live, d = S.day(); endPlayLog(); FX.music(false); FX.play('win'); S.update(() => { d.sit = { ...d.sit, am: new Date().toISOString() }; d.world = ses.world; }); ses = null; backdrop();
  const ready = P.approved('morning').length && !P.sessionDone('morning'), q = P.adventureQuest(), text = `${P.later() === 'later' ? 'Good start. Come back later for the rest.' : 'Good start. The rest is after school.'}${q ? ' Your quest is ' + (q.cover || q.title).toLowerCase() + '.' : ''}`;
  layer({ title: P.later() === 'later' ? 'Part one done' : 'Morning done', cls: 'veil', again: () => say(text), mid: [h('div', { class: 'pair' }, girlsPic(230), q ? pic(q.icon, 190) : null), h('div', { class: 'big-word' }, 'More ' + P.later())],
    foot: [big(ready ? 'Get ready' : 'Done', () => { live++; ready ? Kid.play('morning') : map(false); }), ready ? big('Done', () => map(false), 'secondary') : null] });
  say(text); return me;
}
// A day she started but didn't finish still counts. Its pearl is waiting the next time she opens the app.
export function latePearl(next) {
  const days = S.get().days, t = S.today(), d = Object.keys(days).filter(k => k < t && k >= addDays(t, -7) && !days[k].pearl && days[k].sit && days[k].sit.am).sort()[0];
  if (!d) return next(); const world = days[d].world || 'underwater', n = K.addPearl(world); S.update(() => { days[d].pearl = world; days[d].pearlLate = true; });
  ++live; backdrop(); FX.play('open'); const text = 'You kept a pearl from last time.';
  layer({ title: '', cls: 'veil', again: () => say(text), mid: [pic('pearl', 230), h('div', { class: 'big-word' }, 'Your pearl'), h('div', { class: 'pearls' }, Array.from({ length: K.PEARLS_TO_OPEN }, (_, k) => h('span', { class: k < K.lit(n) ? 'on' : '' })))], foot: big('Next', () => latePearl(next)) }); say(text);
}
function endPlayLog() { if (ses && ses.games.length && !ses.logged) { ses.logged = true; S.addLog({ kind: 'play', title: `${K.WORLDS.find(w => w.id === ses.world).name}: ${[...new Set(ses.games)].map(id => GAMES.find(x => x.id === id).name).join(', ')}`, touchpoint: P.sitting() === 'am' ? 'morning' : 'afternoon', outcome: 'played', note: `${Math.round(minutes(ses.start))} min play. Hints from the app: ${ses.hints}. Levels: ${[...new Set(ses.games)].map(k => `${GAMES.find(x => x.id === k).name} ${Lv.level(k)}`).join(', ')}` }); } }

// The app steps in by itself when nothing happens for a while.
function nudge(me, secs, fn) { let t = setTimeout(run, secs * 1000); function run() { if (!alive(me)) return; if (V.isSpeaking()) { t = setTimeout(run, 1500); return; } fn(); } return () => clearTimeout(t); }
const cheer = () => { FX.play('win'); Girls.react('cheer', 2.4); const { w, h: hh } = Stage.size(); ring(w / 2, hh * .36, hh * .5); spark(w / 2, hh * .36, 40, hh * .2); };
const backToHub = () => { ses.full++; hub(ses.world, true); }; // a game played to its end

// The listening screen: rings travel outwards and the bars move while a sound plays.
function sonar(g, x, y, r, t, on) {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = 'rgba(1,14,26,.78)'; g.fill();
  for (let i = 0; i < 3; i++) { const k = (t * .35 + i / 3) % 1; g.beginPath(); g.arc(x, y, r * (1 + k * .55), 0, TAU); g.lineWidth = 3; g.strokeStyle = `rgba(127,240,255,${(1 - k) * (.18 + .6 * on)})`; g.stroke(); }
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = 4; g.strokeStyle = '#aef6ff'; g.stroke(); g.lineCap = 'round'; g.lineWidth = r * .055;
  for (let i = -7; i <= 7; i++) { const a = Math.cos(i / 8 * 1.5), hh = r * (.05 + a * (.1 + on * .5 * Math.abs(Math.sin(t * 7 + i * 1.7) * Math.cos(t * 4.3 + i * .9)))); g.strokeStyle = `rgba(127,240,255,${.55 + .45 * on})`; g.beginPath(); g.moveTo(x + i * r * .11, y - hh); g.lineTo(x + i * r * .11, y + hh); g.stroke(); } g.restore();
}
// Going up is said out loud. Coming down never is.
const step = async (id, clean, me) => { if (!alive(me)) return; if (Lv.scored(id, clean) === 'up' && alive(me)) { await wait(300); if (alive(me)) await say("You're ready for a harder one."); } };

// Game 1: what made that sound? Higher levels play two or three sounds to put in order.
async function listenGame(round = 0, last) {
  const me = ++live; if (round >= more(5) || (round && playOver())) return backToHub();
  const pool = K.content(ses.world, 'sounds'), L = Lv.level('listen'), many = [1, 1, 1, 2, 3][L - 1], pics = [2, 3, 4, 4, 5][L - 1], fresh = pool.filter(p => p.sound !== last), newest = fresh.filter(p => p.pack === fresh[0].pack);
  const first = any(round === 0 && fresh[0].pack === K.approved(ses.world).at(-1).id ? newest : fresh), rest = shuffle(pool.filter(p => p.sound !== first.sound)), want = shuffle([first, ...rest.slice(0, many - 1)]), opts = shuffle([...want, ...rest.slice(many - 1, pics - 1)]);
  let hinted = false, busy = true, got = 0, heard = 0, lvl = 0;
  const sc = reefScene({ calm: true, fish: false }); const base = sc.draw; sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); heard = Math.max(0, heard - dt); lvl += ((heard ? 1 : 0) - lvl) * dt * 6; sonar(g, W / 2, H * .31, H * .2, t, lvl); }; Stage.setScene(sc);
  const listen = async () => { for (const [i, s] of want.entries()) { if (!alive(me)) return; if (i < got) continue; heard = FX.LENGTH[s.sound] / 1000; FX.play(s.sound); if (many > 1) await wait(Math.min(FX.LENGTH[s.sound], 2600) + 350); } };
  const hear = async () => { if (busy) return; busy = many > 1; stop(); await listen(); busy = false; if (alive(me)) arm(); };
  const row = h('div', { class: 'picks' }, opts.map(o => h('button', { class: 'pick' + (pics < 5 ? ' wide' : ''), 'data-s': o.sound, 'data-ok': o === want[0] ? '1' : null, 'aria-label': o.sound, onclick: async e => {
    if (busy) return; stop(); const btn = e.currentTarget;
    if (o === want[got]) { got++; btn.classList.remove('glow'); btn.classList.add('right'); [...row.children].forEach(b => { b.toggleAttribute('data-ok', got < many && b.dataset.s === want[got].sound); }); if (got < many) { btn.disabled = true; FX.play('pop'); return arm(); }
      busy = true; V.stopSpeaking(); cheer(); await wait(500); for (const w of want) if (alive(me)) await say(w.say); await step('listen', !hinted, me); await wait(400); if (alive(me)) listenGame(round + 1, want.at(-1).sound); }
    else { hinted = true; ses.hints++; if (!want.includes(o)) btn.classList.add('away'); FX.play('soft'); busy = true; await say('Close. Listen again.'); busy = false; if (alive(me)) hear(); }
  } }, pic(o.pic, pics < 5 ? 140 : 112))));
  let stop = () => {}; const arm = () => { stop(); stop = nudge(me, 9, () => { hinted = true; ses.hints++; const wrong = [...row.children].filter(b => !want.some(w => w.sound === b.dataset.s) && !b.classList.contains('away')); if (wrong.length > 1) wrong[0].classList.add('away'); else row.querySelector('[data-ok]').classList.add('glow'); say('Listen again.').then(() => alive(me) && hear()); }); };
  layer({ title: 'Listen', onExit: () => hub(ses.world, true), mid: [h('button', { class: 'ear-btn', 'aria-label': 'Hear the sound', onclick: hear }), h('div', { class: 'big-word' }, many > 1 ? 'What order?' : 'What is it?'), row] });
  if (many > 1) await say(round ? 'Listen. Tap them in order.' : 'Listen to all of them. Then tap them in order.'); else if (round === 0) await say('Listen. What makes this sound?'); else await wait(200); if (alive(me)) { busy = false; hear(); }
}

// Game 2: remember the order. More things to hold in mind at each level, and the pictures hide sooner.
async function feedGame(round = 0) {
  const F = place().feed;
  const me = ++live; if (round >= more(3) || (round && playOver())) return backToHub();
  const L = Lv.level('feed'), back = L === 6, pool = shuffle(K.content(ses.world, 'foods')), n = Math.min([2, 3, 3, 4, 5, 4][L - 1], pool.length), shown = pool.slice(0, n), want = back ? shown.slice().reverse() : shown, foods = shuffle(pool.slice(0, Math.min(pool.length, n + 1)));
  let i = 0, puff = 0, open = 0, hinted = false, busy = true, fly = null;
  const sc = reefScene({ calm: true, fish: false }); const base = sc.draw; sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); const goal = i / n; puff += (goal - puff) * dt * 5; open = Math.max(0, open - dt); draw(g, F.who, W / 2, H * .31, H * .42, { t, puff, open: open > 0 || !!fly });
    if (fly) { fly.k += dt * 2.4; const k = Math.min(1, fly.k); draw(g, fly.pic, fly.x + (W / 2 + H * .07 - fly.x) * k, fly.y + (H * .33 - fly.y) * k - Math.sin(k * Math.PI) * 70, 130 * (1 - k * .7), { t, talk: true }); if (k >= 1) { fly = null; open = .15; } } }; Stage.setScene(sc);
  const slots = h('div', { class: 'slots', 'aria-hidden': 'true' }, shown.map(f => h('span', {}, pic(f.pic, 80)))), slot = k => slots.children[back ? n - 1 - k : k];
  const lines = xs => xs.map((f, k) => (k === 0 ? 'First, ' : k === n - 1 ? 'Then ' : 'Next, ') + f.say + '.'), words = lines(want);
  const tell = async () => { slots.classList.remove('hide'); const said = lines(shown); for (let k = 0; k < n; k++) { if (!alive(me)) return; slots.children[k].classList.add('on'); await say(said[k]); slots.children[k].classList.remove('on'); } if (alive(me) && back) await say('Now do it backwards. Start with the last one.'); if (alive(me) && L > 2) { await wait(700); slots.classList.add('hide'); } };
  const help = async () => { hinted = true; ses.hints++; const b = row.querySelector(`[data-f="${want[i].pic}"]`); b && b.classList.add('glow'); await say(words[i]); arm(); };
  let stop = () => {}; const arm = () => { stop(); stop = nudge(me, 8, help); };
  const row = h('div', { class: 'picks' }, foods.map(f => h('button', { class: 'pick', 'data-f': f.pic, 'aria-label': f.say, onclick: async e => {
    if (busy) return; stop(); const b = e.currentTarget, r = b.getBoundingClientRect();
    if (f === want[i]) { busy = true; if (L === 2) slots.classList.add('hide'); b.classList.remove('glow'); b.classList.add('gone'); fly = { pic: f.pic, x: r.left + r.width / 2, y: r.top + r.height / 2, k: 0 }; await wait(430); if (!alive(me)) return; FX.play(F.sound); slot(i).classList.add('ate'); i++; busy = false;
      if (i === n) { busy = true; await wait(500); FX.play(F.done); cheer(); await wait(800); if (alive(me)) await say(any(F.end)); await step('feed', !hinted, me); await wait(300); if (alive(me)) feedGame(round + 1); } else arm(); }
    else { FX.play('swoosh'); b.classList.add('wob'); setTimeout(() => b.classList.remove('wob'), 600); await say('Not that one yet.'); if (alive(me)) help(); }
  } }, pic(f.pic, 118))));
  layer({ title: F.name, onExit: () => hub(ses.world, true), again: async () => { busy = true; hinted = hinted || L > 1; await tell(); busy = false; arm(); }, mid: [h('div', { class: 'spacer' }), slots, row] });
  if (round === 0) await say(F.ask); await tell(); if (alive(me)) { busy = false; arm(); }
}

// Game 3: mirror art. One slow drag draws a whole pattern of light, and every stroke plays notes.
// From level 2 the voice asks for a pattern first. She can keep her picture at any point, finished or not.
const PAINT = ['blue', 'purple', 'pink', 'orange', 'yellow', 'green'], ZONES = [['middle', 'in the middle', 0, .4], ['halfway', 'halfway out', .4, .7], ['edge', 'around the edge', .7, 1]];
// Levels: 2 parts, 3 parts, 3 in order, 3 in order from memory, 4 in order from memory. Each part needs a little more drawing than before.
const ART_PARTS = [[0, 2], [0, 1, 2], [0, 1, 2], [2, 0, 1], [0, 2, 1, 0]];
function artGame() {
  const L = Lv.level('art'), ordered = L >= 3, hide = L >= 4, hues = shuffle(PAINT.map((_, i) => i)), parts = ART_PARTS[L - 1].map((z, i) => ({ z: ZONES[z], col: hues[i], len: 0, done: false })), words = parts.map((p, i) => `${i ? 'Then ' + PAINT[p.col] : PAINT[p.col][0].toUpperCase() + PAINT[p.col].slice(1)} ${p.z[1]}.`); let helped = false, finished = !parts.length;
  const me = ++live; const { w, h: hh } = Stage.size(), d = Math.min(devicePixelRatio || 1, 2), N = Math.floor(Math.min(w * .92, hh * .66)), cv = document.createElement('canvas'); cv.width = cv.height = N * d; const q = cv.getContext('2d'); q.scale(d, d); q.translate(N / 2, N / 2); q.lineCap = 'round';
  let col = 0, before = null, prev = null, lastNote = -1, strokes = 0; const cy = hh * .44;
  const clear = () => q.clearRect(-N / 2, -N / 2, N, N);
  const seg = (a, b) => { const v = Math.hypot(a.x - b.x, a.y - b.y); const lw = Math.max(5, 13 - v * .3), c = COLOURS[col].c; q.save(); q.beginPath(); q.arc(0, 0, N / 2 - 4, 0, TAU); q.clip(); for (let i = 0; i < 8; i++) for (const m of [1, -1]) { q.save(); q.rotate(i / 8 * TAU); q.scale(1, m); q.beginPath(); q.moveTo(a.x, a.y); q.lineTo(b.x + .1, b.y); q.lineWidth = lw; q.strokeStyle = c; q.stroke(); q.beginPath(); if (before) q.moveTo(before.x, before.y); q.lineTo(a.x, a.y); q.lineTo(b.x + .1, b.y); q.lineWidth = lw * .3; q.strokeStyle = '#fff'; q.stroke(); q.restore(); } q.restore(); before = a; track(a, b, v); };
  const track = (a, b, v) => { if (!started || finished) return; const r = Math.hypot(b.x, b.y) / (N / 2), p = (ordered ? [parts.find(x => !x.done)] : parts.filter(x => !x.done)).find(x => x && x.col === col && r >= x.z[2] && r <= x.z[3]); if (!p) return; p.len += v; if (p.len < N * .2) return; p.done = true; const chip = chips.children[parts.indexOf(p)]; chip.classList.remove('off'); chip.classList.add('on'); FX.play('glow'); if (parts.every(x => x.done)) { finished = true; stop(); cheer(); say("That's the whole pattern. Keep going, or keep it.").then(() => step('art', !helped, me)); } else arm(); };
  const chips = h('div', { class: 'parts' }, parts.map(p => h('span', { style: { color: COLOURS[p.col].c }, html: `<svg viewBox="0 0 60 60" width="64" height="64"><circle cx="30" cy="30" r="27" fill="none" stroke="#7f9fb5" stroke-width="2"/>${p.z[0] === 'middle' ? '<circle cx="30" cy="30" r="10" fill="currentColor"/>' : `<circle cx="30" cy="30" r="${p.z[0] === 'edge' ? 24 : 16}" fill="none" stroke="currentColor" stroke-width="7"/>`}</svg>` })));
  let started = false; const tell = async () => { if (!parts.length) return say('Draw slowly with one finger.'); [...chips.children].forEach(c => c.classList.remove('off')); if (ordered && alive(me)) await say('Do them in this order.'); for (const w of words) if (alive(me)) await say(w); if (hide && alive(me)) { await wait(900); [...chips.children].forEach((c, i) => parts[i].done || c.classList.add('off')); } };
  const arm = () => { stop(); if (parts.length && !finished) stop = nudge(me, 12, () => { const i = parts.findIndex(p => !p.done); helped = true; chips.children[i].classList.remove('off'); sw[parts[i].col].classList.add('glow'); say(words[i]); }); };
  const pt = (x, y) => ({ x: x - innerWidth / 2, y: y - cy });
  Stage.setScene({
    down(x, y) { started = true; before = null; prev = pt(x, y); seg(prev, prev); strokes++; keep.classList.remove('hidden'); this.sing(prev); }, up() { prev = null; if (parts.length) arm(); },
    move(x, y, pressed) { if (!prev || !pressed) return; const p = pt(x, y); if (Math.hypot(p.x - prev.x, p.y - prev.y) < 7) return; seg(prev, p); prev = p; this.sing(p); },
    sing(p) { const n = Math.floor((1 - Math.min(1, Math.hypot(p.x, p.y) / (N / 2))) * 11); if (n !== lastNote) { lastNote = n; FX.play('note', n); } },
    draw(g, W, H, t, dt) { Stage.cached('art', (k, a, b) => { const s = k.createRadialGradient(a / 2, b * .44, 60, a / 2, b * .44, a * .7); s.addColorStop(0, '#0a3a55'); s.addColorStop(1, '#010a14'); k.fillStyle = s; k.fillRect(0, 0, a, b); }); g.save(); g.translate(W / 2, cy); if (!prev) g.rotate(Math.sin(t * .3) * .12); glowing(g, -N / 2, N); g.beginPath(); g.arc(0, 0, N / 2, 0, TAU); g.lineWidth = 4; g.strokeStyle = COLOURS[col].c; g.stroke(); g.restore(); drawSparks(g, dt); },
  });
  const glowing = (k, at, n) => { k.save(); k.beginPath(); k.arc(at + n / 2, at + n / 2, n / 2, 0, TAU); k.fillStyle = '#010b16'; k.fill(); k.globalAlpha = .3; const r = n * .009; for (const [x, y] of [[r, r], [-r, r], [r, -r], [-r, -r]]) k.drawImage(cv, at + x, at + y, n, n); k.globalAlpha = 1; k.drawImage(cv, at, at, n, n); k.restore(); };
  const keep = big('Keep it ✓', async () => { stop(); const o = document.createElement('canvas'); o.width = o.height = 300; glowing(o.getContext('2d'), 0, 300); const url = o.toDataURL('image/jpeg', .75); S.update(s => { s.adv.art.push(url); s.adv.art = s.adv.art.slice(-8); }); cheer(); await say('That looks amazing. I saved it.'); if (alive(me)) backToHub(); }, 'hidden');
  let sw = [], stop = () => {};
  layer({ title: 'Create', cls: 'arty', onExit: () => hub(ses.world, true), again: () => { if (hide) helped = true; tell(); }, mid: parts.length ? [chips, h('div', { class: 'spacer' })] : null,
    foot: [h('div', { class: 'swatches' }, sw = COLOURS.map((c, i) => h('button', { class: 'sw' + (i === 0 ? ' sel' : ''), 'aria-label': c.name, style: { background: c.c }, onclick: e => { e.currentTarget.classList.remove('glow'); col = i; FX.play('note', i); e.currentTarget.parentNode.querySelectorAll('.sw').forEach(x => x.classList.toggle('sel', x === e.currentTarget)); } }))), h('button', { class: 'btn-small', onclick: () => { clear(); FX.play('waves'); } }, 'New'), keep] });
  stop = nudge(me, 9, () => { if (!strokes) { const a = { x: 40, y: 10 }; let k = 0; const demo = setInterval(() => { if (!alive(me) || strokes || k > 24) return clearInterval(demo); const b = { x: 40 + k * N * .016, y: 10 + Math.sin(k * .5) * 40 }; seg(a, b); a.x = b.x; a.y = b.y; k++; if (k % 3 === 0) FX.play('note', k / 3); }, 60); say('Like this. Your turn.'); } });
  tell(); safe = me;
}

// Game 4: a story from this world, about 3 minutes, told by the guide. Questions come along the way.
// A miss plays the part with the answer again, then asks once more. Nothing is marked wrong.
// In holiday mode a second story follows straight on.
const STORY_OPTS = [2, 3, 3, 4, 4]; // answers to choose from at each level. From level 3 the picture hides before the question
async function storyGame(chain = 0) {
  const me = ++live, list = K.content(ses.world, 'story'); if (!list.length) return backToHub();
  const heard = S.get().adv.stories || {}, st = list.find(x => !heard[x.id]) || list.slice().sort((a, b) => (heard[a.id] < heard[b.id] ? -1 : 1))[0];
  const L = Lv.level('reels'), n = STORY_OPTS[L - 1], hide = L >= 3; let clean = true, firstTry = 0, paused = false, resume = null, at = 0;
  backdrop();
  const dots = () => h('div', { class: 'dots story-dots', 'aria-hidden': 'true' }, st.pages.map((_, j) => h('span', { class: j < at ? 'on' : j === at ? 'cur' : '' })));
  const pauseBtn = big('Pause', () => { if (!alive(me)) return; paused = !paused; pauseBtn.textContent = paused ? 'Play' : 'Pause'; if (paused) V.stopSpeaking(); else if (resume) resume(); }, 'secondary');
  const showPage = (i, again) => { const p = st.pages[i]; layer({ title: st.title, cls: 'veil', onExit: () => { V.stopSpeaking(); hub(ses.world, true); }, again: () => say(p.say), mid: [dots(), pic(p.pic, 250), h('div', { class: 'big-word story-line' }, p.show)], foot: again ? null : pauseBtn }); };
  const tellPage = async (i, again) => { showPage(i, again); await say(st.pages[i].say); while (paused && alive(me)) { await new Promise(r => { resume = r; }); resume = null; if (alive(me)) await say(st.pages[i].say); } if (alive(me)) await wait(700); };
  const askQ = q => new Promise(ok => {
    const opts = shuffle([q.opts[0], ...shuffle(q.opts.slice(1)).slice(0, n - 1)]); let first = true, done = false, stop = () => {};
    const show = () => { const head = h('div', { class: 'mid-word' }, q.ask), row = h('div', { class: 'picks' }, opts.map(o => h('button', { class: 'pick wide' + (o[0] ? '' : ' plain'), 'data-ok': o === q.opts[0] ? '1' : null, onclick: async e => { if (done) return; stop(); const b = e.currentTarget;
      if (o === q.opts[0]) { done = true; if (first) firstTry++; b.classList.add('right'); cheer(); await say(any(['Yes.', "That's right.", 'You got it.'])); if (alive(me)) await wait(400); ok(); }
      else { first = false; clean = false; ses.hints++; done = true; b.classList.add('away'); FX.play('soft'); await say("Let's listen to that part again."); if (!alive(me)) return; await tellPage(q.page, true); if (!alive(me)) return; done = false; show(); } } }, o[0] ? pic(o[0], 120) : null, h('span', {}, o[1]))));
      layer({ title: st.title, cls: 'veil', onExit: () => { V.stopSpeaking(); hub(ses.world, true); }, again: () => ask(), mid: [dots(), hide ? pic('idea', 130) : pic(st.pages[q.page].pic, 170), head, row] });
      const ask = async () => { await say(q.ask); for (const [k, o] of opts.entries()) { if (!alive(me) || done || row.children[k].classList.contains('away')) continue; row.children[k].classList.add('said'); await say(o[1] + '.'); row.children[k].classList.remove('said'); } if (alive(me) && !done) { stop(); stop = nudge(me, 12, () => { first = false; clean = false; ses.hints++; row.querySelector('[data-ok]').classList.add('glow'); say(q.ask); }); } };
      ask(); };
    show();
  });
  if (!chain) await say(any(['Story time.', "Here's a story."])); else await say('Here is the next story.');
  for (at = 0; at < st.pages.length; at++) { if (!alive(me)) return; await tellPage(at); for (const q of st.qs.filter(x => x.after === at)) { if (!alive(me)) return; await askQ(q); } }
  if (!alive(me)) return;
  S.update(s => { s.adv.stories = { ...(s.adv.stories || {}), [st.id]: new Date().toISOString() }; });
  S.addLog({ kind: 'worldstory', title: `Story: ${st.title}`, touchpoint: P.sitting() === 'am' ? 'morning' : 'afternoon', outcome: 'listened', note: `${firstTry} of ${st.qs.length} questions right first time. Level ${L}.` });
  backdrop(); layer({ title: st.title, cls: 'veil', mid: [pic(st.pic, 240), h('div', { class: 'big-word' }, 'The end')] }); cheer(); await say('The end.'); await step('reels', clean, me);
  if (!alive(me)) return;
  if (L === 5) return Kid.askScreen({ title: 'Story', prompt: 'What was the most interesting part? Tell me in your own words.', show: 'The best part?', icon: st.pic, alone: true, onAnswer: a => { S.addLog({ kind: 'worldstory', title: `Story: ${st.title}, in her own words`, touchpoint: 'afternoon', answers: [{ text: a.text || '', audioId: a.audioId || null }], outcome: 'answered' }); next(); }, onSkip: next });
  next();
  function next() { const more = list.some(x => x.id !== st.id && !(S.get().adv.stories || {})[x.id]); if (H.on() && !chain && more && !playOver()) return storyGame(1); backToHub(); }
}

// Game 5: find out something new. Facts she hasn't met come first, then they return as questions, longest ago first.
async function exploreGame(round = 0) {
  const me = ++live, L = Lv.level('explore'), rounds = more(L > 2 ? 4 : 3); if (round >= rounds || (round && playOver())) return backToHub();
  const tf = K.content(ses.world, 'truths'), tfNext = tf.filter(x => !S.get().adv.known[x.id])[0] || tf.slice().sort((a, b) => ((S.get().adv.known[a.id] || {}).last < (S.get().adv.known[b.id] || {}).last ? -1 : 1))[0];
  if (round % 2 === 1 && tfNext) return truthRound(tfNext, me, () => exploreGame(round + 1));
  const known = S.get().adv.known, all = K.content(ses.world, 'explore'), unseen = all.filter(x => !known[x.id]), old = all.filter(x => known[x.id] && known[x.id].at < S.today()).sort((a, b) => (known[a.id].last < known[b.id].last ? -1 : 1));
  const review = !unseen.length || (L > 2 && round === 3), it = review ? old[0] || all.filter(x => known[x.id]).sort((a, b) => (known[a.id].last < known[b.id].last ? -1 : 1))[0] : unseen[0]; if (!it) return backToHub();
  const guess = !review && L > 3, opts = shuffle([it.opts[0], ...shuffle(it.opts.slice(1)).slice(0, L === 1 ? 1 : L === 5 ? 3 : 2)]); let clean = true;
  const learn = again => new Promise(ok => { backdrop(); layer({ title: 'Explore', cls: 'veil', onExit: () => hub(ses.world, true), again: () => say(it.say), mid: [pic(it.pic, 260), h('div', { class: 'big-word' }, it.show)], foot: big('Next', () => { V.stopSpeaking(); ok(); }) }); say((again ? '' : 'Something new. ') + it.say); });
  const meet = right => S.update(s => { const k = s.adv.known[it.id] || { n: 0, right: 0, at: S.today() }; s.adv.known[it.id] = { ...k, n: k.n + 1, right: k.right + (right ? 1 : 0), last: new Date().toISOString() }; });
  if (!review && !guess) { await learn(); if (!alive(me)) return; }
  backdrop(); let done = false, stop = () => {}; const lead = guess ? "What's your idea? " : review ? 'Do you remember this one? ' : '';
  const arm = () => { stop(); stop = nudge(me, 9, () => { if (guess) return say(it.ask).then(() => alive(me) && !done && arm()); clean = false; ses.hints++; row.querySelector('[data-ok]').classList.add('glow'); say(it.say); }); };
  const row = h('div', { class: 'picks' }, opts.map(o => h('button', { class: 'pick wide' + (o[0] ? '' : ' plain'), 'data-ok': o === it.opts[0] ? '1' : null, onclick: async e => { if (done) return; stop(); const b = e.currentTarget, right = o === it.opts[0];
    if (guess || right) { done = true; b.classList.add(right ? 'right' : 'sel'); if (right) cheer(); else FX.play('pop'); meet(right && clean); if (guess) { await say(right ? 'You worked it out.' : "Good thinking. Let's find out."); if (!alive(me)) return; await wait(200); if (right) await step('explore', true, me); if (!alive(me)) return; await learn(true); } else { await say(any(['You remembered.', "That's it."])); await step('explore', clean, me); await wait(300); } if (alive(me)) exploreGame(round + 1); }
    else { clean = false; ses.hints++; b.classList.add('away'); FX.play('soft'); await say(it.say); if (alive(me) && !done) { await say(it.ask); arm(); } } } }, o[0] ? pic(o[0], 130) : null, h('span', {}, o[1]))));
  const ask = async () => { await say(lead + it.ask); for (const [i, o] of opts.entries()) { if (!alive(me) || done || row.children[i].classList.contains('away')) continue; row.children[i].classList.add('said'); await say(o[1] + '.'); row.children[i].classList.remove('said'); } if (alive(me) && !done) arm(); };
  layer({ title: 'Explore', cls: 'veil', onExit: () => hub(ses.world, true), again: ask, mid: [pic(L === 1 && !review ? it.pic : 'idea', 150), h('div', { class: 'mid-word' }, it.ask), row] }); ask();
}

// True or not true? Two big buttons. Either way she hears the real answer.
function truthRound(it, me, then) {
  backdrop(); let done = false, stop = () => {};
  const meet = right => S.update(s => { const k = s.adv.known[it.id] || { n: 0, right: 0, at: S.today() }; s.adv.known[it.id] = { ...k, n: k.n + 1, right: k.right + (right ? 1 : 0), last: new Date().toISOString() }; });
  const choose = async (yes, b) => { if (done) return; done = true; stop(); const right = yes === it.truth; b.classList.add(right ? 'right' : 'sel'); meet(right);
    if (right) { cheer(); await say(it.truth ? "Yes, that's true." : "Yes, that's not true."); } else { FX.play('pop'); await say(it.truth ? 'Good guess. It is true.' : 'Good guess. It is not true.'); }
    if (!alive(me)) return; await step('explore', right, me); if (!alive(me)) return;
    layer({ title: 'Explore', cls: 'veil', onExit: () => hub(ses.world, true), again: () => say(it.say), mid: [pic(it.pic, 250), h('div', { class: 'big-word' }, it.show)], foot: big('Next', () => { V.stopSpeaking(); then(); }) }); say(it.say); };
  const row = h('div', { class: 'picks' }, [[true, '✓', 'True'], [false, '✗', 'Not true']].map(([v, m, w]) => h('button', { class: 'pick wide truth', 'data-ok': v === it.truth ? '1' : null, onclick: e => choose(v, e.currentTarget) }, h('span', { class: 'truth-mark' }, m), h('span', {}, w))));
  const ask = async () => { await say('True or not true?'); if (alive(me) && !done) await say(it.claim); if (alive(me) && !done) { stop(); stop = nudge(me, 12, () => say(it.claim)); } };
  layer({ title: 'Explore', cls: 'veil', onExit: () => hub(ses.world, true), again: ask, mid: [pic(it.pic, 170), h('div', { class: 'big-word story-line' }, it.claim), row] }); ask();
}

// ---------- holiday mode: get up and move, then a break away from the screen ----------
// The break clock starts at once, so it runs out even if she skips the moves or leaves the iPad.
export function moveBreak(then) {
  bank(); endPlayLog(); ses = null; FX.music(false); H.startBreak(); S.addLog({ kind: 'break', touchpoint: 'afternoon', note: `Holiday mode: move, then ${H.breakMins()} minutes away from the screen` });
  const list = H.pickMoves(); let i = 0;
  const next = () => { ++live; backdrop(); const m = list[i++]; if (!m) return breakScreen(then);
    layer({ title: 'Move', cls: 'veil', again: () => say(m.say), mid: [pic(m.icon, 240), h('div', { class: 'big-word' }, m.show)], foot: big('Done ✓', () => { FX.play('win'); next(); }) }); say(m.say); };
  ++live; backdrop(); const text = list.length ? 'Time to get up and move. A grown-up stays close.' : 'Break time. Put the iPad down and go and find a grown-up.';
  layer({ title: 'Move', cls: 'veil', again: () => say(text), mid: [girlsPic(230), h('div', { class: 'big-word' }, list.length ? 'Time to move' : 'Break time')], foot: big(list.length ? "Let's go" : 'OK', next) }); say(text);
}
export function breakScreen(then) {
  const me = ++live; FX.music(false); Stage.setScene(reefScene({ calm: true, fish: false })); let iv = 0;
  const num = h('div', { class: 'break-count' }), lab = h('div', { class: 'mid-word' }, ''), text = 'Now rest away from the screen. Come back when the timer is done.';
  const back = async () => { H.endBreak(); FX.play('open'); layer({ title: '', mid: [h('div', { class: 'spacer' }), girlsPic(230), h('div', { class: 'big-word' }, 'Welcome back')], foot: big('Keep going', () => { live++; then(); }) }); await say("Break's over. Welcome back."); };
  const upd = () => { if (!alive(me)) return clearInterval(iv); const ms = H.leftMs(); if (ms <= 0) { clearInterval(iv); return back(); } const m = Math.ceil(ms / 60000); num.textContent = m; lab.textContent = m === 1 ? 'minute left' : 'minutes left'; };
  layer({ title: 'Break', again: () => say(text), mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, 'Rest your eyes'), num, lab], foot: h('button', { class: 'grownup', 'aria-label': 'Grown-ups: press and hold', ...Kid.holdHandlers(() => { live++; location.hash = '#/parent'; }) }, 'Hold: grown-ups') });
  iv = setInterval(upd, 5000); upd(); if (H.leftMs() > 0) say(text);
}
// The day's limit in holiday mode. A parent can give more time from the parent view.
export function dayOver() {
  ++live; backdrop(); FX.music(false); endPlayLog(); ses = null; const text = "That's all for today. You did lots. See you tomorrow.";
  layer({ title: '', again: () => say(text), mid: [h('div', { class: 'spacer' }), girlsPic(230), h('div', { class: 'big-word' }, 'See you tomorrow')], foot: h('button', { class: 'grownup', 'aria-label': 'Grown-ups: press and hold', ...Kid.holdHandlers(() => { live++; location.hash = '#/parent'; }) }, 'Hold: grown-ups') }); say(text);
}
// Called by the use clock when a break is due and she is somewhere it can start.
export function moveNow() { const w = ses && ses.world; moveBreak(() => (w ? hub(w, true) : map(false))); }

// ---------- calm break ----------
// A short break about every 15 minutes: one before the quest and one after it.
async function rest(then, label) {
  const me = ++live; endPlayLog(); FX.music(false); const T0 = Stage.now(); S.addLog({ kind: 'break', touchpoint: 'afternoon' });
  const sc = reefScene({ calm: true }); const base = sc.draw; sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); const k = .5 - .5 * Math.cos((t - T0) / 8 * TAU); g.beginPath(); g.arc(W / 2, H * .4, H * (.17 + k * .15), 0, TAU); g.fillStyle = 'rgba(127,220,255,.2)'; g.fill(); draw(g, 'jelly', W / 2, H * .43, H * (.34 + k * .2), { t: t * .5 }); }; Stage.setScene(sc);
  const go = big(label, () => then(), 'hidden'); setTimeout(() => go.classList.remove('hidden'), 24000);
  layer({ title: 'Rest', mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, 'Breathe with me')], foot: go });
  await say('Rest time. Breathe with me.');
  for (let i = 0; i < 7 && alive(me); i++) { const next = Math.ceil((Stage.now() - T0 - .2) / 8) * 8; await wait((next - (Stage.now() - T0)) * 1000); if (alive(me)) say('Breathe in.'); await wait(4000); if (alive(me)) say('And out.'); }
  if (alive(me)) { go.classList.remove('hidden'); say(label === 'Quest' ? 'Ready for your quest? Tap the button.' : 'Ready? Tap the button.'); }
}

// ---------- quest ----------
function quest() {
  live++; bank(); endPlayLog(); FX.music(false); const q = P.adventureQuest(); const world = ses.world;
  if (!q || P.questDone()) { if (!q) say('No quest today.'); return surprise(world, () => { ses = null; map(false); }); }
  ses.quest = q.id; backdrop();
  Kid.runQuest(q, { minutes: S.get().settings[q.touchpoint === 'big' ? 'bigMinutes' : 'questMinutes'], before: next => (S.day().pearl ? next() : rest(() => surprise(world, next), 'Next')), after: () => { ses = null; } });
}
// A real science experiment, done with a grown-up. Always her choice, never in place of the day's quest.
function experiment(q) {
  live++; bank(); FX.music(false); const world = ses.world; backdrop();
  Kid.runQuest(q, { minutes: S.get().settings.questMinutes, extra: true, after: () => hub(world, true) });
}
// Picture for each quest step. She can touch it: it copies the real job in front of her.
export function questScene(sc, onWash) {
  const st = sc.step, key = st.scene; let p = 0, washing = 0;
  const base = reefScene({ calm: true });
  const layers = ['spread', 'cheese', 'lid', 'table', 'tidy'].indexOf(key);
  const scene = { p: 0, resize: (W, H) => base.resize(W, H), demo: 0,
    down(x, y) { if (key === 'wash' && !washing) { washing = 20; FX.washSong(); onWash && onWash(); } spark(x, y, 7); ring(x, y); FX.play('pop'); p = Math.min(1, p + .12); },
    move(x, y, on) { if (on) { p = Math.min(1, p + .012); if (Math.random() < .3) spark(x, y, 1); } }, up() {},
    draw(g, W, H, t, dt) {
      scenery(g, W, H, t, { calm: true, growth: growth() }); if (this.demo > 0) { this.demo -= dt; p = 1 - Math.max(0, this.demo) / 3; }
      const x = W / 2, y = H * .4, s = H * .4; g.beginPath(); g.ellipse(x, y + s * .02, s * .82, s * .6, 0, 0, TAU); g.fillStyle = 'rgba(1,14,26,.8)'; g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(140,225,255,.75)'; g.stroke();
      if (key === 'wash') { draw(g, 'hands', x, y, s, { t: washing ? t : t * .3 }); if (washing) { washing = Math.max(0, washing - dt); if (Math.random() < .2) spark(x + rnd(-90, 90), y + rnd(-60, 60), 1); g.beginPath(); g.arc(x, y, s * .57, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - washing / 20)); g.lineWidth = 14; g.lineCap = 'round'; g.strokeStyle = '#aef6ff'; g.stroke(); if (!washing) { cheer(); say('All clean.'); } } }
      else if (layers < 0 || key === 'tidy') draw(g, st.icon, x, y + Math.sin(t * 1.5) * 6, s * .9, { t });
      else if (key === 'table') draw(g, 'table', x, y + Math.sin(t * 1.5) * 6, s, { t });
      else { // the sandwich builds up as she goes
        const b = s * .31, spreadTo = layers === 0 ? p : 1; draw(g, 'slice', x, y, s);
        if (spreadTo > 0) { g.save(); g.beginPath(); g.rect(x - b * 1.1, y - b * 1.1, b * 2.2 * spreadTo, b * 2.2); g.clip(); g.beginPath(); g.moveTo(x - b, y - b * .8); for (let i = 0; i <= 40; i++) { const a = -Math.PI * .75 + i / 40 * TAU, c = Math.cos(a), n = Math.sin(a), k = b / Math.max(Math.abs(c), Math.abs(n)) * (.93 + .05 * Math.sin(a * 9)) * (1 - .12 * Math.pow(Math.abs(c * n) * 2, 4)); g[i ? 'lineTo' : 'moveTo'](x + c * k, y + n * k); } g.closePath(); g.fillStyle = 'rgba(250,232,170,.94)'; g.shadowColor = 'rgba(90,60,20,.45)'; g.shadowBlur = 8; g.fill(); g.shadowBlur = 0; g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,248,214,.75)'; for (let i = 0; i < 5; i++) { const yy = y - b * .62 + i * b * .31; g.beginPath(); g.moveTo(x - b * .75, yy + 6); g.quadraticCurveTo(x, yy - 12, x + b * .75, yy + 3); g.stroke(); } g.restore(); }
        if (layers === 0) draw(g, 'knife', x - s * .3 + s * .6 * p, y + Math.sin(t * 5) * 10, s * .75, { t });
        if (layers === 1) draw(g, 'cheeseslice', x, y - s * .42 * (1 - p), s * .92, { rot: (1 - p) * .3 }); if (layers === 2) { draw(g, 'cheeseslice', x, y, s * .92); draw(g, 'slice', x + s * .08 * (1 - p), y - s * .4 * (1 - p), s, { rot: (1 - p) * .35 }); }
      }
      Girls.pairIn(here(), g, W * .13, H * .74, Math.min(H * .56, W * .34), { t }); drawSparks(g, dt);
    } };
  Stage.setScene(scene); return scene;
}

// ---------- surprise: hold the chest, meet a creature, earn a pearl ----------
export function surprise(world, next) {
  if (S.day().pearl) return next(); // one pearl a day
  at = world; const me = ++live; FX.music(S.get().settings.music); const got = S.get().adv.crew, all = K.content(world, 'creatures'), times = x => got.filter(y => (y.of || y.id) === x.id).length; let c = all.find(x => !times(x));
  if (!c) { const least = Math.min(...all.map(times)), b = any(all.filter(x => times(x) === least)); c = { ...b, id: b.id + '-' + Date.now().toString(36), of: b.id, say: b.more && times(b) % 2 ? b.more : b.say, color: any(COLOURS.filter(k => k.c !== b.color)).c }; } // met them all: they come back in new colours, with a new fact
  let hold = 0, down = false, opened = false, rise = 0; const sc = reefScene({ calm: true }); const base = sc.draw;
  sc.down = (x, y) => { down = true; spark(x, y, 7); ring(x, y); FX.play('note', 0); }; sc.up = () => { down = false; }; sc.move = () => {};
  sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); if (!opened) { const was = hold; hold = Math.max(0, Math.min(1, hold + (down ? dt / 1.6 : -dt / 6))); if (Math.floor(was * 8) < Math.floor(hold * 8)) FX.play('note', Math.floor(hold * 8)); if (hold >= 1) openIt(); } else rise = Math.min(1, rise + dt * .9);
    draw(g, 'chest', W / 2, H * .5, H * .34, { t, open: opened ? 1 : hold * .3 }); if (opened) draw(g, c.pic, W / 2, H * (.46 - .2 * rise), H * .4 * rise, { t, color: c.color }); drawSparks(g, 0); };
  Stage.setScene(sc);
  const holdBtn = h('button', { class: 'btn-big', onpointerdown: () => { down = true; }, onpointerup: () => { down = false; }, onpointerleave: () => { down = false; } }, 'Press and hold');
  layer({ title: "Today's chest", mid: h('div', { class: 'spacer' }), foot: holdBtn }); say("You did your quest, so here is today's chest. Inside is a pearl and a find. Press and hold to open it.");
  nudge(me, 12, () => { if (!opened) { hold = Math.max(hold, .6); down = true; say("Let me help."); } });
  async function openIt() {
    opened = true; down = false; FX.play('open'); cheer(); const n = K.addPearl(world); S.update(s => { S.day().pearl = world; s.adv.crew.push({ id: c.id, of: c.of, pic: c.pic, color: c.color, name: c.name, say: c.say, world }); });
    const i = K.WORLDS.findIndex(w => w.id === world), nx = K.WORLDS[i + 1], opens = nx && n === K.PEARLS_TO_OPEN && K.canPlay(nx), deeper = n % K.PEARLS_TO_OPEN === 0;
    layer({ title: '', again: () => say(c.say), mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, c.name), h('div', { class: 'pearls' }, Array.from({ length: K.PEARLS_TO_OPEN }, (_, k) => h('span', { class: k < K.lit(n) ? 'on' : '' })))], foot: big('Next', () => freePlay(next)) });
    await wait(700); if (!alive(me)) return; await say(c.say); if (alive(me)) await say(opens ? 'Five pearls. You opened a new world.' : deeper ? 'Five more pearls. This world keeps growing.' : "And here is today's pearl. Your find is saved in My finds.");
  }
}
function freePlay(next) {
  const me = ++live, start = Date.now(), mins = S.get().settings.surpriseMinutes; const sc = reefScene(); sc.resize = (r => function (W, H) { r.call(this, W, H); this.girlsAt = standing(W, H, .84); })(sc.resize); Stage.setScene(sc);
  const url = videoId(S.get().settings.endVideo); const end = () => { clearInterval(iv); live++; backdrop(); next(); };
  const iv = setInterval(() => { if (!alive(me)) return clearInterval(iv); if (minutes(start) >= mins) { clearInterval(iv); say('That is all for today. You did well.'); } }, 4000);
  layer({ title: place().mine, mid: null, foot: [url ? big('My video', () => video(url, end, start, mins), 'secondary') : null, big('Finish ✓', end)] }); say(place().grows);
}
export function videoId(u) { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : null; }
function video(id, end, start, mins) {
  const me = ++live; FX.music(false); V.stopSpeaking();
  layer({ title: '', mid: h('iframe', { class: 'video', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`, allow: 'autoplay; encrypted-media', sandbox: 'allow-scripts allow-same-origin', title: 'Video chosen by a parent' }), foot: big('Finish ✓', () => { live++; end(); }) });
  setTimeout(() => { if (alive(me)) { live++; end(); } }, Math.max(1, mins - minutes(start)) * 60000);
}

// ---------- my finds: her collection ----------
// Every day she does her quest she opens a chest: a pearl, and a find from that world. Here she sees what she has
// found in each world, what is still to find, and the pictures she kept from Create. Tapping a find says its fact again.
const FINDS_WHY = 'Every day you do your quest, you open a chest. Inside is a pearl and a find. Tap a find to hear about it.';
function crewPage(world = ses.world) {
  live++; backdrop(); const s = S.get().adv, got = s.crew.filter(c => (c.world || 'underwater') === world), all = K.content(world, 'creatures'), has = c => got.some(x => (x.of || x.id) === c.id);
  const worlds = K.WORLDS.filter(w => K.canPlay(w) && K.isOpen(w.id)), name = K.WORLDS.find(w => w.id === world).name, found = all.filter(has).length;
  const text = found ? `${FINDS_WHY}` : 'No finds here yet. Do your quest to open a chest. Inside is a pearl and a find.';
  mount(h('main', { class: 'kid' }, h('div', { class: 'kid-top' }, h('button', { class: 'home-btn', 'aria-label': 'Back', onclick: () => hub(ses.world, true) }, '✕'), h('div', { class: 'kid-top-title' }, 'My finds'), h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(text) }, soundIcon())),
    worlds.length > 1 ? h('div', { class: 'chips finds-worlds' }, worlds.map(w => h('button', { class: 'chip' + (w.id === world ? ' sel' : ''), onclick: () => { FX.play('pop'); crewPage(w.id); } }, w.name))) : null,
    h('div', { class: 'mid-word finds-count' }, `${name}: ${found} of ${all.length} found`),
    h('div', { class: 'crew' }, all.map(c => { const mine = got.filter(x => (x.of || x.id) === c.id).at(-1); return mine
      ? h('button', { class: 'pick wide', onclick: () => { FX.play(c.pic in FX.LENGTH ? c.pic : 'swoosh'); wait(500).then(() => say(mine.say)); } }, pic(c.pic, 140, { color: mine.color }), h('span', {}, c.name))
      : h('button', { class: 'pick wide soon', 'aria-label': 'Not found yet', onclick: () => { FX.play('soft'); say('Not found yet. Do your quest to open a chest.'); } }, h('span', { class: 'secret' }, '?'), h('span', {}, 'Not found yet')); })),
    s.art.length ? [h('div', { class: 'mid-word' }, 'My drawings'), h('div', { class: 'crew' }, [...s.art].reverse().map(a => h('img', { class: 'art', src: a, alt: 'A picture she made' })))] : null));
  say(text);
}
