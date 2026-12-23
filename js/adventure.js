// Her world: buddy maker, world map, living reef, games, calm break, quest scenes and the surprise.
// Session: play -> break -> quest -> surprise. Nothing is ever marked wrong and nothing is ever lost.
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import * as P from './planner.js';
import * as K from './packs.js';
import * as Stage from './stage.js';
import { draw, globe, COLOURS } from './art.js';
import { h, mount } from './ui.js';
import * as Kid from './kid.js';

const { pic } = Stage;
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
const wait = ms => new Promise(r => setTimeout(r, ms));
const buddy = () => S.get().settings.buddy;
const say = t => V.speak(t);
export const buddyPic = (px = 150, extra = {}) => pic(buddy().kind || 'octopus', px, () => ({ color: buddy().color, talk: V.isSpeaking(), ...extra }));

// ---------- screen helpers ----------
let live = 0; // changes whenever the screen changes, so late timers and speech know to stop
const alive = me => me === live;
export function leave() { live++; }
// A see-through layer over the canvas: only its buttons take touches.
function layer({ title, onExit, again, mid, foot, cls = '' }) {
  mount(h('main', { class: 'kid over ' + cls },
    h('div', { class: 'kid-top' },
      onExit ? h('button', { class: 'home-btn', 'aria-label': 'Stop', onclick: onExit }, '✕') : h('span', { class: 'ph' }),
      h('div', { class: 'kid-top-title' }, title || ''),
      again ? h('button', { class: 'again', 'aria-label': 'Say it again', onclick: again }, soundIcon()) : h('span', { class: 'ph' })),
    h('div', { class: 'kid-body' }, mid), foot ? h('div', { class: 'kid-actions' }, foot) : null));
}
export const soundIcon = () => h('span', { class: 'ico-sound', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="44" height="44"><path d="M3 9v6h4l6 5V4L7 9H3z" fill="currentColor"/><path d="M16 8a5 5 0 0 1 0 8M18.5 5a9 9 0 0 1 0 14" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>' });
const big = (label, onclick, cls = '') => h('button', { class: 'btn-big ' + cls, onclick }, label);

// ---------- the reef ----------
const sparks = []; // bubbles and glitter, shared by every scene
function spark(x, y, n = 8, kind = 'bubble') { for (let i = 0; i < n && sparks.length < 160; i++) sparks.push({ x: x + rnd(-14, 14), y: y + rnd(-14, 14), vx: rnd(-60, 60), vy: kind === 'bubble' ? rnd(-150, -50) : rnd(-190, 40), r: rnd(6, 18), life: rnd(1, 2), kind, c: any(COLOURS).c }); }
function drawSparks(g, dt) {
  for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.life -= dt; if (p.life <= 0) { sparks.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind !== 'bubble') p.vy += 160 * dt;
    g.globalAlpha = Math.min(1, p.life * 1.6); g.beginPath(); g.arc(p.x, p.y, p.r * (p.kind === 'bubble' ? 1 : p.life / 2), 0, TAU);
    if (p.kind === 'bubble') { g.fillStyle = 'rgba(160,225,255,.3)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#e9f8ff'; g.stroke(); } else { g.fillStyle = p.c; g.fill(); } g.globalAlpha = 1; }
}
function sea(g, W, H, t, { calm = false, growth = 0 } = {}) {
  Stage.cached('sea' + growth, (q, w, hh) => {
    const gr = q.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, '#0f76c9'); gr.addColorStop(.45, '#083f86'); gr.addColorStop(1, '#041a40'); q.fillStyle = gr; q.fillRect(0, 0, w, hh);
    q.fillStyle = '#062a5c'; q.beginPath(); q.moveTo(0, hh * .72); for (let i = 0; i <= 8; i++) q.quadraticCurveTo(w * (i - .5) / 8, hh * (.6 + (i % 3) * .05), w * i / 8, hh * (.72 + (i % 2) * .03)); q.lineTo(w, hh); q.lineTo(0, hh); q.fill();
    const sg = q.createLinearGradient(0, hh * .82, 0, hh); sg.addColorStop(0, '#d9b978'); sg.addColorStop(1, '#8a6a3c'); q.fillStyle = sg; q.beginPath(); q.moveTo(0, hh * .9); q.quadraticCurveTo(w * .3, hh * .82, w * .6, hh * .9); q.quadraticCurveTo(w * .85, hh * .95, w, hh * .87); q.lineTo(w, hh); q.lineTo(0, hh); q.fill();
    // Coral grows with every pearl she earns.
    const spotsX = [.06, .94, .16, .85, .27, .75, .02, .98, .38, .64, .48, .55]; const n = Math.min(12, 3 + growth);
    for (let i = 0; i < n; i++) coral(q, w * spotsX[i], hh * (.93 + (i % 3) * .025), hh * (.17 + (i * 7 % 5) * .022), COLOURS[i % 6].c, i % 3);
  });
  g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const x = W * (.12 + i * .26) + Math.sin(t * .25 + i) * 40; g.fillStyle = `rgba(120,200,255,${.045 + .02 * Math.sin(t * .5 + i * 2)})`; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + 70, -10); g.lineTo(x + 230, H); g.lineTo(x + 20, H); g.fill(); } g.restore();
  for (const [x, s] of [[.1, .2], [.9, .24], [.7, .15]]) draw(g, 'seaweed', W * x, H * (.95 - s * .45), H * s, { t: t * (calm ? .5 : 1) + x * 9 });
}
function coral(q, x, y, s, c, kind) {
  q.save(); q.translate(x, y); q.lineCap = q.lineJoin = 'round';
  if (kind === 0) { const br = (len, w, d) => { q.beginPath(); q.moveTo(0, 0); q.lineTo(0, -len); q.lineWidth = w; q.strokeStyle = c; q.stroke(); if (d) for (const a of [-.55, .5]) { q.save(); q.translate(0, -len * .8); q.rotate(a); br(len * .68, w * .72, d - 1); q.restore(); } }; br(s * .45, s * .13, 3); }
  else if (kind === 1) { for (const [dx, k] of [[-.28, .7], [0, 1], [.28, .6]]) { q.beginPath(); q.moveTo(dx * s, 0); q.lineTo(dx * s, -s * k * .8); q.lineWidth = s * .22; q.strokeStyle = c; q.stroke(); q.beginPath(); q.arc(dx * s, -s * k * .8, s * .06, 0, TAU); q.fillStyle = 'rgba(0,0,0,.45)'; q.fill(); } }
  else { q.beginPath(); q.arc(0, 0, s * .55, Math.PI, 0); q.fillStyle = c; q.fill(); q.strokeStyle = 'rgba(255,255,255,.5)'; q.lineWidth = s * .035; for (let i = 1; i < 4; i++) { q.beginPath(); q.arc(0, 0, s * .55 * i / 4, Math.PI, 0); q.stroke(); } }
  q.restore();
}
const growth = () => Math.min(9, K.pearls('underwater'));

// Living reef: she can tap, hold and drag anywhere and something always answers.
function reefScene({ calm = false, fish = true } = {}) {
  let swim = []; let finger = null, held = 0, hop = 0;
  const crew = S.get().adv.crew;
  const kinds = !fish ? [] : crew.length ? crew.slice(-7) : [{ pic: 'fish', color: '#ff8a3d' }, { pic: 'fish', color: '#38b6ff' }];
  return {
    resize(W, H) { swim = kinds.map((c, i) => ({ ...c, x: rnd(.1, .9) * W, y: rnd(.18, .62) * H, vx: (i % 2 ? 1 : -1) * rnd(24, 48), ph: i * 2, sz: c.pic === 'whale' ? H * .24 : H * .145, jump: 0 })); },
    down(x, y) {
      finger = { x, y }; held = 0; spark(x, y, 10); const hit = swim.find(s => Math.hypot(s.x - x, s.y - y) < s.sz * .65);
      if (hit) { hit.jump = 1; FX.play(hit.pic in FX.LENGTH ? hit.pic : 'boing'); } else FX.play('note', Math.floor((1 - y / Stage.size().h) * 9));
      const b = this.buddyAt; if (b && Math.hypot(b.x - x, b.y - y) < b.s * .55) { hop = 1; FX.buddySound(buddy().sound); }
    },
    move(x, y, pressed) { if (finger && pressed) { if (Math.hypot(finger.x - x, finger.y - y) > 26) { spark(x, y, 2); finger = { x, y }; } } },
    up() { finger = null; },
    draw(g, W, H, t, dt) {
      sea(g, W, H, t, { calm, growth: growth() });
      for (const s of swim) {
        if (finger) { s.x += (finger.x - s.x) * dt * .9; s.y += (finger.y - s.y) * dt * .9; if (Math.abs(finger.x - s.x) > 8) s.vx = Math.sign(finger.x - s.x) * Math.abs(s.vx); }
        s.x += s.vx * dt * (calm ? .5 : 1); if (s.x < s.sz * .4) s.vx = Math.abs(s.vx); if (s.x > W - s.sz * .4) s.vx = -Math.abs(s.vx); s.jump = Math.max(0, s.jump - dt * 1.3);
        draw(g, s.pic, s.x, s.y + Math.sin(t * 1.2 + s.ph) * 12 - Math.sin(s.jump * Math.PI) * 60, s.sz, { t: t + s.ph, color: s.color, flip: s.vx < 0, rot: s.jump * TAU, puff: s.pic === 'puffer' ? s.jump : 0 });
      }
      if (this.buddyAt) { const b = this.buddyAt; hop = Math.max(0, hop - dt * 1.5); if (finger) held += dt; draw(g, buddy().kind || 'octopus', b.x, b.y + Math.sin(t * 1.6) * 8 - Math.sin(hop * Math.PI) * 50, b.s * (1 + Math.sin(hop * Math.PI) * .12), { t, color: buddy().color, talk: V.isSpeaking(), look: Stage.look }); }
      drawSparks(g, dt);
    },
  };
}
export function backdrop() { const s = Stage.getScene(); if (s && s.plain) { Stage.show(true); return; } const r = reefScene({ calm: true, fish: false }); r.plain = true; Stage.setScene(r); }

// ---------- buddy maker (first open) ----------
const NAMES = ['Bubbles', 'Ziggy', 'Coral', 'Splash', 'Nova', 'Captain'];
export function maker(done) {
  const me = ++live, b = { kind: 'octopus', color: COLOURS[0].c, sound: 'chirp', name: '' };
  const sc = reefScene({ calm: true, fish: false }); const base = sc.draw; let pulse = 0, i = 0;
  sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); pulse = Math.max(0, pulse - dt * 2); draw(g, b.kind, W / 2, H * (i === 3 ? .22 : .28) + Math.sin(t * 1.6) * 8, H * (i === 3 ? .3 : .42) * (1 + Math.sin(pulse * Math.PI) * .15), { t, color: b.color, talk: V.isSpeaking(), look: Stage.look }); };
  Stage.setScene(sc);
  const steps = [
    { q: 'Who is your buddy?', opts: ['octopus', 'turtle', 'puffer', 'jelly'].map(k => ({ v: k, label: { octopus: 'Octopus', turtle: 'Turtle', puffer: 'Puffer', jelly: 'Jelly' }[k], el: () => pic(k, 120) })), set: v => { b.kind = v; FX.play('pop'); } },
    { q: 'Pick a colour.', opts: COLOURS.map(c => ({ v: c.c, label: c.name, el: () => h('span', { class: 'swatch', style: { background: c.c } }) })), set: v => { b.color = v; FX.play('note', COLOURS.findIndex(c => c.c === v)); } },
    { q: 'Pick a sound.', opts: FX.BUDDY_SOUNDS.map(s => ({ v: s.id, label: s.name, el: soundIcon })), set: v => { b.sound = v; FX.buddySound(v); } },
    { q: 'What is my name?', opts: NAMES.map(n => ({ v: n, label: n })), set: v => { b.name = v; say(`I'm ${v}!`); }, mic: true },
  ];
  const show = () => {
    const st = steps[i];
    const next = big('Next ▶', () => { if (++i < steps.length) return show(); finish(); }, 'hidden');
    const choose = (v, btn) => { st.set(v); pulse = 1; next.classList.remove('hidden'); row.querySelectorAll('.pick').forEach(x => x.classList.toggle('sel', x === btn)); };
    const row = h('div', { class: 'picks' }, st.opts.map(o => h('button', { class: 'pick' + (o.el ? '' : ' word'), 'data-v': o.v, 'aria-label': o.label, onclick: e => choose(o.v, e.currentTarget) }, o.el ? o.el() : null, h('span', {}, o.label))));
    if (st.mic) { let ctl = null; const mic = h('button', { class: 'pick word', onclick: () => { if (ctl) return ctl.stop(); V.stopSpeaking(); mic.classList.add('sel'); ctl = V.listen({ allowRecording: false, maxMs: 6000, onDone: r => { ctl = null; if (!alive(me)) return; const n = (r.text || '').trim().slice(0, 18); if (n) { const nice = n[0].toUpperCase() + n.slice(1); mic.lastChild.textContent = nice; choose(nice, mic); } else { mic.classList.remove('sel'); say("I didn't hear that. Try again, or pick one."); } } }); } }, h('span', { class: 'mic-dot' }), h('span', {}, 'Say my own')); row.append(mic); }
    layer({ title: '', cls: 'maker', again: () => say(st.q), mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, st.q), row], foot: next });
    say(st.q);
  };
  const finish = async () => {
    S.update(s => Object.assign(s.settings.buddy, b)); FX.play('open'); for (let k = 0; k < 5; k++) spark(innerWidth / 2 + rnd(-200, 200), innerHeight * .4, 10, 'glitter');
    layer({ mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, `I'm ${b.name}!`)], foot: big("Let's go ▶", () => { live++; done(); }) });
    await say(`I'm ${b.name}!`); if (alive(me)) say("Let's explore together.");
  };
  show(); return me;
}

// ---------- map: one world at a time ----------
let mapAt = 0;
export function map(first) {
  const me = ++live; let shift = 0; FX.music(S.get().settings.music);
  const W = K.WORLDS, state = i => { const w = W[i], open = K.isOpen(w.id); return { w, open, ready: open && w.ready, prev: W[i - 1] }; };
  Stage.setScene({
    draw(g, w, hh, t, dt) {
      Stage.cached('map', (q, a, b) => { const gr = q.createRadialGradient(a / 2, b * .4, 40, a / 2, b * .4, a * .7); gr.addColorStop(0, '#22356f'); gr.addColorStop(1, '#070d22'); q.fillStyle = gr; q.fillRect(0, 0, a, b); for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(255,255,255,${.2 + (i % 5) * .13})`; q.beginPath(); q.arc((i * 197.3) % a, (i * 331.7) % b, 1 + i % 3, 0, TAU); q.fill(); } });
      shift *= Math.exp(-dt * 7); const wide = w > hh, R = Math.min(hh * (wide ? .205 : .25), w * .24), cy = hh * (wide ? .335 : .38);
      for (const k of [-1, 1, 0]) { const i = mapAt + k; if (!W[i]) continue; const s = state(i), o = k + shift, near = 1 - Math.min(1, Math.abs(o)); globe(g, s.w.id, w / 2 + o * w * .44, cy + Math.sin(t * 1.1 + i) * 8, R * (.5 + .5 * near), t, { locked: !s.ready, glow: near && s.ready ? .7 + .3 * Math.sin(t * 2) : 0 }); if (!s.ready && near > .5) draw(g, 'lock', w / 2 + o * w * .44, cy, R * .7); }
      draw(g, buddy().kind, w / 2 - R * 1.45, cy + R * .35 + Math.sin(t * 1.6) * 8, R * .85, { t, color: buddy().color, talk: V.isSpeaking(), look: Stage.look }); drawSparks(g, dt);
    },
    down(x, y) { spark(x, y, 8, 'glitter'); const { w } = Stage.size(); if (x < w * .28) return go(-1); if (x > w * .72) return go(1); enter(); },
  });
  const go = d => { if (!W[mapAt + d]) return FX.play('soft'); mapAt += d; shift = d; FX.play('note', mapAt + 2); render(); say(line()); };
  const line = () => { const s = state(mapAt); return s.ready ? (K.isNew(s.w.id) ? `${s.w.name}. Something new is here!` : `${s.w.name}. Tap to dive in.`) : s.open ? `${s.w.name}. This world is nearly ready.` : `${s.w.name}. Collect pearls to open it.`; };
  const enter = () => { const s = state(mapAt); if (!s.ready) { FX.play('soft'); return say(line()); } FX.play('open'); live++; hub(s.w.id); };
  const render = () => {
    const s = state(mapAt), n = s.open ? K.pearls(s.w.id) : K.pearls(s.prev.id);
    const showPearls = !s.open || (W[mapAt + 1] && !K.isOpen(W[mapAt + 1].id));
    const nowHr = new Date().getHours(), more = P.moreAfter();
    const dock = (id, icon, label, fn) => h('button', { class: `dock${id && P.sessionDone(id) ? ' done' : ''}`, onclick: () => { live++; FX.play('pop'); fn(); } }, pic(icon, 76), h('span', {}, label));
    mount(h('main', { class: 'kid over map' },
      h('div', { class: 'kid-top' }, h('button', { class: 'home-btn', 'aria-label': 'Change energy', onclick: () => { live++; Kid.checkin(true); } }, pic({ good: 'laughing', ok: 'happy', low: 'sleepy' }[S.day().energy] || 'happy', 62)), h('div', { class: 'kid-top-title' }, buddy().name), h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(line()) }, soundIcon())),
      h('div', { class: 'kid-body map-body' },
        h('button', { class: 'arrow left', 'aria-label': 'Back', disabled: mapAt === 0, onclick: () => go(-1) }, '◀'), h('button', { class: 'arrow right', 'aria-label': 'Next world', disabled: mapAt === W.length - 1, onclick: () => go(1) }, '▶'),
        h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, s.w.name),
        showPearls ? h('div', { class: 'pearls', role: 'img', 'aria-label': `${n} of ${K.PEARLS_TO_OPEN} pearls` }, Array.from({ length: K.PEARLS_TO_OPEN }, (_, i) => h('span', { class: i < n ? 'on' : '' }))) : null,
        s.ready ? big(K.isNew(s.w.id) ? '★ Dive in ▶' : 'Dive in ▶', enter) : h('div', { class: 'mid-word' }, s.open ? 'Nearly ready' : 'Collect pearls')),
      h('div', { class: 'dock-row' },
        nowHr < 12 || !more ? dock('morning', 'sunrise', 'Morning', () => Kid.play('morning')) : dock(null, 'star', 'More', () => Kid.play('afternoon')),
        P.isBigDay() && P.approved('big').length ? dock('big', 'chest', 'Big quest', () => Kid.play('big')) : null,
        dock(null, 'broom', 'Chores', () => Kid.chores()), dock('evening', 'moon', 'Story', () => Kid.play('evening')),
        h('button', { class: 'grownup', 'aria-label': 'Grown-ups: press and hold', ...Kid.holdHandlers(() => { live++; location.hash = '#/parent'; }) }, 'Hold: grown-ups'))));
  };
  render(); if (first !== false) say(line()); return me;
}

// ---------- world hub ----------
let ses = null; // { world, start, games, hints, last }
const GAMES = [
  { id: 'listen', name: 'Listen', pic: 'ear', run: listenGame }, { id: 'feed', name: 'Feed me', pic: 'puffer', run: feedGame },
  { id: 'art', name: 'Make art', pic: 'art', run: artGame }, { id: 'reels', name: 'Silly story', pic: 'reel', run: reelGame },
];
const minutes = since => (Date.now() - since) / 60000;
const playOver = () => ses && minutes(ses.start) >= S.get().settings.playMinutes;
export function hub(world, back) {
  const me = ++live; if (!ses) { ses = { world, start: Date.now(), games: [], hints: 0 }; }
  const fresh = K.isNew(world); K.markSeen(world);
  const sc = reefScene(); sc.resize = (r => function (W, H) { r.call(this, W, H); this.buddyAt = { x: W * .5, y: H * .36, s: H * .34 }; })(sc.resize); Stage.setScene(sc);
  const time = playOver(); const text = time ? 'That was fun! Time for a rest, then our quest.' : back ? any(['What next?', 'Pick another one!']) : fresh ? 'Something new is here! Pick a game.' : 'Pick a game, or touch the reef.';
  layer({ title: '', cls: 'hub', onExit: exitAsk, again: () => say(text),
    mid: [h('div', { class: 'spacer' }), time ? null : h('div', { class: 'picks games' }, GAMES.map(gm => h('button', { class: 'pick', 'data-game': gm.id, onclick: () => { FX.play('pop'); ses.games.push(gm.id); gm.run(); } }, pic(gm.pic, 118), h('span', {}, gm.name))))],
    foot: [big(time ? 'Rest ▶' : 'Quest ▶', () => (time ? rest() : quest()), time ? '' : 'secondary'), S.get().adv.crew.length || S.get().adv.art.length ? h('button', { class: 'btn-small', onclick: crewPage }, 'My crew') : null] });
  say(text); return me;
}
function exitAsk() {
  live++; const text = 'Stop for now? You keep everything.'; backdrop();
  layer({ title: '', mid: [buddyPic(220), h('div', { class: 'big-word' }, 'Stop for now?')], foot: [big('▶ Keep going', () => hub(ses.world, true)), big('Stop', () => { ses.stopped = true; endPlayLog(); ses = null; map(false); }, 'secondary')] }); say(text);
}
function endPlayLog() { if (ses && ses.games.length && !ses.logged) { ses.logged = true; S.addLog({ kind: 'play', title: `${K.WORLDS.find(w => w.id === ses.world).name}: ${[...new Set(ses.games)].map(id => GAMES.find(x => x.id === id).name).join(', ')}`, touchpoint: 'afternoon', outcome: 'played', note: `${Math.round(minutes(ses.start))} min play. Buddy hints used: ${ses.hints}. Levels: ${['listen', 'feed'].map(k => `${GAMES.find(x => x.id === k).name} ${level(k)}`).join(', ')}` }); } }

// ---------- levels: harder after 3 wins without a hint, easier after 2 rounds that needed one ----------
const MAXL = 3, lv = id => S.get().adv.levels[id] || { l: 1, win: 0, help: 0 }, level = id => lv(id).l;
function scored(id, clean) { const x = { ...lv(id) }; if (clean) { x.win++; x.help = 0; if (x.win >= 3) { x.win = 0; x.l = Math.min(MAXL, x.l + 1); } } else { x.win = 0; x.help++; if (x.help >= 2) { x.help = 0; x.l = Math.max(1, x.l - 1); } } S.update(s => { s.adv.levels[id] = x; }); }
// The buddy steps in by itself when nothing happens for a while.
function nudge(me, secs, fn) { let t = setTimeout(run, secs * 1000); function run() { if (!alive(me)) return; if (V.isSpeaking()) { t = setTimeout(run, 1500); return; } fn(); } return () => clearTimeout(t); }
const cheer = () => { FX.play('win'); const { w, h: hh } = Stage.size(); for (let i = 0; i < 4; i++) spark(w * rnd(.25, .75), hh * rnd(.25, .5), 9, 'glitter'); };
const backToHub = () => hub(ses.world, true);

// Game 1: what made that sound?
async function listenGame(round = 0, lastSound) {
  const me = ++live; if (round >= 4 || (round && playOver())) return backToHub();
  const pool = K.content(ses.world, 'sounds'), L = level('listen'), fresh = pool.filter(p => p.sound !== lastSound);
  const target = round === 0 ? fresh[0].pack === 'underwater-1' ? any(fresh) : any(fresh.filter(p => p.pack === fresh[0].pack)) : any(fresh);
  const opts = shuffle([target, ...shuffle(pool.filter(p => p.sound !== target.sound)).slice(0, L)]);
  let hinted = false, done = false, ring = 0;
  const sc = reefScene({ calm: true }); sc.buddyAt = null; const base = sc.draw; sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); ring = Math.max(0, ring - dt); draw(g, 'ear', W / 2, H * .3, H * (ring ? .36 : .3), { t: ring ? t * 2 : t }); }; Stage.setScene(sc);
  const listen = () => { ring = FX.LENGTH[target.sound] / 1000; FX.play(target.sound); };
  const row = h('div', { class: 'picks' }, opts.map(o => h('button', { class: 'pick wide', 'data-ok': o === target ? '1' : null, 'aria-label': o.sound, onclick: async e => {
    if (done) return; stop(); const btn = e.currentTarget;
    if (o === target) { done = true; btn.classList.add('right'); V.stopSpeaking(); cheer(); scored('listen', !hinted); await wait(500); if (!alive(me)) return; await say(o.say); await wait(500); if (alive(me)) listenGame(round + 1, target.sound); }
    else { hinted = true; ses.hints++; btn.classList.add('away'); FX.play('boing'); await say('Good try. Listen again.'); if (alive(me) && !done) { listen(); arm(); } }
  } }, pic(o.pic, 150))));
  let stop = () => {}; const arm = () => { stop(); stop = nudge(me, 9, () => { hinted = true; ses.hints++; const w = [...row.children].find(b => !b.dataset.ok && !b.classList.contains('away')); if (w && row.querySelectorAll('.pick:not(.away)').length > 2) w.classList.add('away'); else row.querySelector('[data-ok]').classList.add('glow'); say('Listen again.').then(() => alive(me) && !done && listen()); }); };
  layer({ title: 'Listen', onExit: backToHub, mid: [h('button', { class: 'ear-btn', 'aria-label': 'Hear the sound', onclick: () => { listen(); arm(); } }), h('div', { class: 'big-word' }, 'What is it?'), row] });
  if (round === 0) await say('Listen! What makes this sound?'); else await wait(200); if (alive(me)) { listen(); arm(); }
}

// Game 2: remember the order and feed the pufferfish.
async function feedGame(round = 0) {
  const me = ++live; if (round >= 3 || (round && playOver())) return backToHub();
  const L = level('feed'), n = L === 1 ? 2 : L, pool = shuffle(K.content(ses.world, 'foods')), want = pool.slice(0, n), foods = shuffle(pool.slice(0, Math.min(pool.length, n + 1)));
  let i = 0, puff = 0, open = 0, hinted = false, busy = true, fly = null, spin = 0;
  const sc = reefScene({ calm: true }); const base = sc.draw; sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); const goal = i / n; puff += (goal - puff) * dt * 5; open = Math.max(0, open - dt); spin = Math.max(0, spin - dt); draw(g, 'puffer', W / 2, H * .34, H * .36, { t, puff, open: open > 0 || !!fly, look: Stage.look, rot: spin * TAU });
    if (fly) { fly.k += dt * 2.4; const k = Math.min(1, fly.k); draw(g, fly.pic, fly.x + (W / 2 - fly.x) * k, fly.y + (H * .37 - fly.y) * k - Math.sin(k * Math.PI) * 90, 130 * (1 - k * .6), { t, rot: k * 5 }); if (k >= 1) { fly = null; open = .15; } } }; Stage.setScene(sc);
  const slots = h('div', { class: 'slots', 'aria-hidden': 'true' }, want.map(f => h('span', {}, pic(f.pic, 78))));
  const words = want.map((f, k) => (k === 0 ? 'First, ' : k === n - 1 ? 'Then ' : 'Next, ') + f.say + '.');
  const tell = async () => { slots.classList.remove('hide'); for (let k = 0; k < n; k++) { if (!alive(me)) return; slots.children[k].classList.add('on'); await say(words[k]); slots.children[k].classList.remove('on'); } if (alive(me) && L > 1) { await wait(700); slots.classList.add('hide'); } };
  const help = async () => { hinted = true; ses.hints++; const b = row.querySelector(`[data-f="${want[i].pic}"]`); b && b.classList.add('glow'); await say(words[i]); arm(); };
  let stop = () => {}; const arm = () => { stop(); stop = nudge(me, 8, help); };
  const row = h('div', { class: 'picks' }, foods.map(f => h('button', { class: 'pick', 'data-f': f.pic, 'aria-label': f.say, onclick: async e => {
    if (busy) return; stop(); const b = e.currentTarget, r = b.getBoundingClientRect();
    if (f === want[i]) { busy = true; b.classList.remove('glow'); b.classList.add('gone'); fly = { pic: f.pic, x: r.left + r.width / 2, y: r.top + r.height / 2, k: 0 }; await wait(430); if (!alive(me)) return; FX.play('gulp'); slots.children[i].classList.add('ate'); i++; busy = false;
      if (i === n) { busy = true; scored('feed', !hinted); await wait(500); FX.play('burp'); spin = 1; cheer(); await wait(800); if (alive(me)) await say(any(['Delicious! Thank you!', 'Yum! I am so full!'])); await wait(300); if (alive(me)) feedGame(round + 1); } else arm(); }
    else { FX.play('spit'); open = .5; b.classList.add('wob'); setTimeout(() => b.classList.remove('wob'), 600); await say('Not that one yet.'); if (alive(me)) help(); }
  } }, pic(f.pic, 118))));
  layer({ title: 'Feed me', onExit: backToHub, again: async () => { busy = true; await tell(); busy = false; arm(); }, mid: [h('div', { class: 'spacer' }), slots, row] });
  if (round === 0) await say("I'm hungry! Feed me in the right order."); await tell(); if (alive(me)) { busy = false; arm(); }
}

// Game 3: mirror art. One slow drag makes a whole pattern, and every stroke plays notes.
function artGame() {
  const me = ++live; const { w, h: hh } = Stage.size(), d = Math.min(devicePixelRatio || 1, 2), N = Math.floor(Math.min(w * .92, hh * .66)), cv = document.createElement('canvas'); cv.width = cv.height = N * d; const q = cv.getContext('2d'); q.scale(d, d); q.translate(N / 2, N / 2); q.lineCap = 'round';
  let col = 0, prev = null, lastNote = -1, strokes = 0; const cy = hh * .44;
  const clear = () => { q.save(); q.beginPath(); q.arc(0, 0, N / 2, 0, TAU); q.fillStyle = '#060b1f'; q.fill(); q.restore(); }; clear();
  const seg = (a, b) => { const v = Math.hypot(a.x - b.x, a.y - b.y); q.lineWidth = Math.max(9, 24 - v * .5); q.strokeStyle = COLOURS[col].c; q.save(); q.beginPath(); q.arc(0, 0, N / 2 - 4, 0, TAU); q.clip(); for (let i = 0; i < 8; i++) for (const m of [1, -1]) { q.save(); q.rotate(i / 8 * TAU); q.scale(1, m); q.beginPath(); q.moveTo(a.x, a.y); q.lineTo(b.x + .1, b.y); q.stroke(); q.restore(); } q.restore(); };
  const pt = (x, y) => ({ x: x - innerWidth / 2, y: y - cy });
  Stage.setScene({
    down(x, y) { prev = pt(x, y); seg(prev, prev); strokes++; keep.classList.remove('hidden'); this.sing(prev); }, up() { prev = null; },
    move(x, y, pressed) { if (!prev || !pressed) return; const p = pt(x, y); if (Math.hypot(p.x - prev.x, p.y - prev.y) < 5) return; seg(prev, p); prev = p; this.sing(p); },
    sing(p) { const n = Math.floor((1 - Math.min(1, Math.hypot(p.x, p.y) / (N / 2))) * 11); if (n !== lastNote) { lastNote = n; FX.play('note', n); } },
    draw(g, W, H, t, dt) { Stage.cached('art', (k, a, b) => { k.fillStyle = '#0b1c46'; k.fillRect(0, 0, a, b); }); g.save(); g.translate(W / 2, cy); if (!prev) g.rotate(Math.sin(t * .3) * .12); g.drawImage(cv, -N / 2, -N / 2, N, N); g.beginPath(); g.arc(0, 0, N / 2, 0, TAU); g.lineWidth = 7; g.strokeStyle = COLOURS[col].c; g.stroke(); g.restore(); drawSparks(g, dt); },
  });
  const keep = big('Keep it ✓', async () => { stop(); const o = document.createElement('canvas'); o.width = o.height = 300; o.getContext('2d').drawImage(cv, 0, 0, 300, 300); const url = o.toDataURL('image/jpeg', .75); S.update(s => { s.adv.art.push(url); s.adv.art = s.adv.art.slice(-8); }); cheer(); await say('Beautiful! I hung it in your gallery.'); if (alive(me)) backToHub(); }, 'hidden');
  layer({ title: 'Make art', cls: 'arty', onExit: backToHub, again: () => say('Slide your finger slowly. Make a pattern.'), mid: null,
    foot: [h('div', { class: 'swatches' }, COLOURS.map((c, i) => h('button', { class: 'sw' + (i === 0 ? ' sel' : ''), 'aria-label': c.name, style: { background: c.c }, onclick: e => { col = i; FX.play('note', i); e.currentTarget.parentNode.querySelectorAll('.sw').forEach(x => x.classList.toggle('sel', x === e.currentTarget)); } }))), h('button', { class: 'btn-small', onclick: () => { clear(); FX.play('waves'); } }, 'New'), keep] });
  let stop = nudge(me, 9, () => { if (!strokes) { const a = { x: 40, y: 10 }; let k = 0; const demo = setInterval(() => { if (!alive(me) || strokes || k > 24) return clearInterval(demo); const b = { x: 40 + k * N * .016, y: 10 + Math.sin(k * .5) * 40 }; seg(a, b); a.x = b.x; a.y = b.y; k++; if (k % 3 === 0) FX.play('note', k / 3); }, 60); say('Like this. Now you try.'); } });
  say('Slide your finger slowly. Make a pattern.');
}

// Game 4: spin a silly story, watch it happen, say how it feels.
async function reelGame(round = 0) {
  const me = ++live; if (round >= 3 || (round && playOver())) return backToHub();
  const parts = K.approved(ses.world).map(p => p.reels).filter(Boolean), list = k => parts.flatMap(p => p[k] || []);
  const who = any(list('who')), does = any(list('does')), what = any(list('what')); let act = 0, stage = 0;
  const sc = reefScene({ calm: true, fish: false }); const base = sc.draw; sc.draw = (g, W, H, t, dt) => {
    base.call(sc, g, W, H, t, dt); if (!stage) return; act += dt; const cy = H * .34, s = Math.min(H * .32, W * .36), a = act, big = stage > 1; let x = W * .5 - s * .75, y = cy, o = { t: a }, tx = W * .5 + s * .75, ty = cy;
    if (stage > 2) { if (does.move === 'dance') { y -= Math.abs(Math.sin(a * 5)) * 60; o.rot = Math.sin(a * 5) * .3; ty -= Math.abs(Math.cos(a * 5)) * 60; } else if (does.move === 'spin') { x = W / 2 + Math.cos(a * 2.2) * s * .8; y = cy + Math.sin(a * 2.2) * s * .3; tx = W / 2 - Math.cos(a * 2.2) * s * .8; ty = cy - Math.sin(a * 2.2) * s * .3; } else if (does.move === 'hide') { x = W * .5 - s * (1.2 + Math.max(0, Math.sin(a * 1.6)) * -.5); y = cy + s * .25; tx += Math.sin(a * 3) * 30; } else if (does.move === 'fly') { x = W * .5 + Math.sin(a * 1.4) * W * .27; y = cy - s * .42 + Math.sin(a * 6) * 12; tx = W * .5; ty = cy + s * .4; o.rot = Math.cos(a * 1.4) * .2; } }
    if (big && stage > 2) draw(g, what.pic, tx, ty, s, { t: a }); draw(g, who.pic, x, y, s, o); if (does.move === 'hide' && stage > 2) draw(g, 'seaweed', W * .5 - s * 1.2, cy + s * .3, s * 1.1, { t: a });
  }; Stage.setScene(sc);
  const cell = p => h('span', { class: 'reel' }, pic(p, 110)); const reels = h('div', { class: 'reels' }, cell('star'), cell('shell'), cell('pearl'));
  const spin = async () => {
    if (btn.disabled) return; btn.disabled = true; btn.classList.add('hidden'); stop(); V.stopSpeaking(); const L = [list('who'), list('does'), list('what')], fin = [who, does, what];
    for (let k = 0; k < 16; k++) { if (!alive(me)) return; for (let r = 0; r < 3; r++) { const stopAt = 5 + r * 5; if (k < stopAt) reels.children[r].replaceChildren(pic(any(L[r]).pic, 110)); else if (k === stopAt) { reels.children[r].replaceChildren(pic(fin[r].pic, 110)); reels.children[r].classList.add('set'); FX.play('note', r * 2 + 2); } } FX.play('tick'); await wait(110); }
    await wait(250); for (let r = 0; r < 3; r++) { if (!alive(me)) return; reels.children[r].classList.add('on'); stage = r + 1; await say(fin[r].say); reels.children[r].classList.remove('on'); }
    FX.play('boing'); cheer(); await wait(1600); if (!alive(me)) return; reels.remove(); mid.append(h('div', { class: 'big-word' }, 'How do you feel?'), h('div', { class: 'picks faces' }, [['amazed', 'Wow! Me too.'], ['laughing', 'Ha ha! Me too.'], ['happy', 'That makes me happy too.'], ['sad', "Aw. That's okay. I'm here."], ['scared', "It's okay. I'll stay close."]].map(([f, r]) => h('button', { class: 'pick', 'aria-label': f, onclick: async e => { [...e.currentTarget.parentNode.children].forEach(b => { b.disabled = true; }); e.currentTarget.classList.add('right'); FX.buddySound(buddy().sound); await say(r); await wait(300); if (alive(me)) reelGame(round + 1); } }, pic(f, 104))))); say('How does that make you feel?');
  };
  const btn = big('SPIN', spin, 'spin'); const mid = h('div', { class: 'stack' }, reels, btn);
  layer({ title: 'Silly story', onExit: backToHub, mid: [h('div', { class: 'spacer' }), mid] });
  let stop = nudge(me, 9, () => { btn.classList.add('glow'); say('Tap spin!'); }); say(round ? 'Spin again!' : "Let's make a silly story. Tap spin!");
}

// ---------- calm break ----------
async function rest() {
  const me = ++live; endPlayLog(); FX.music(false); const T0 = Stage.now(); S.addLog({ kind: 'break', touchpoint: 'afternoon' });
  const sc = reefScene({ calm: true }); const base = sc.draw; sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); const k = .5 - .5 * Math.cos((t - T0) / 8 * TAU); g.beginPath(); g.arc(W / 2, H * .4, H * (.17 + k * .15), 0, TAU); g.fillStyle = 'rgba(127,220,255,.2)'; g.fill(); draw(g, 'jelly', W / 2, H * .41, H * (.27 + k * .2), { t: t * .4, color: buddy().color, asleep: true }); }; Stage.setScene(sc);
  const go = big('Quest ▶', () => quest(), 'hidden'); setTimeout(() => go.classList.remove('hidden'), 24000);
  layer({ title: 'Rest', mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, 'Breathe with me')], foot: go });
  await say('Rest time. Breathe with me.');
  for (let i = 0; i < 7 && alive(me); i++) { const next = Math.ceil((Stage.now() - T0 - .2) / 8) * 8; await wait((next - (Stage.now() - T0)) * 1000); if (alive(me)) say('Breathe in.'); await wait(4000); if (alive(me)) say('And out.'); }
  if (alive(me)) { go.classList.remove('hidden'); say('Ready for your quest? Tap the button.'); }
}

// ---------- quest ----------
function quest() {
  live++; endPlayLog(); FX.music(false); const q = P.adventureQuest(); const world = ses.world;
  if (!q) { say('No quest today.'); return surprise(world, () => map(false)); }
  ses.quest = q.id; backdrop();
  Kid.runQuest(q, { minutes: S.get().settings.questMinutes, before: next => surprise(world, next), after: () => { ses = null; } });
}
// Picture for each quest step. She can touch it: it copies the real job in front of her.
export function questScene(sc, onWash) {
  const st = sc.step, key = st.scene; let p = 0, washing = 0;
  const base = reefScene({ calm: true });
  const layers = ['spread', 'cheese', 'lid', 'table', 'tidy'].indexOf(key);
  const scene = { p: 0, resize: (W, H) => base.resize(W, H), demo: 0,
    down(x, y) { if (key === 'wash' && !washing) { washing = 20; FX.washSong(); onWash && onWash(); } spark(x, y, 8, key === 'wash' ? 'bubble' : 'glitter'); FX.play('pop'); p = Math.min(1, p + .12); },
    move(x, y, on) { if (on) { p = Math.min(1, p + .012); if (Math.random() < .3) spark(x, y, 1, key === 'wash' ? 'bubble' : 'glitter'); } }, up() {},
    draw(g, W, H, t, dt) {
      sea(g, W, H, t, { calm: true, growth: growth() }); if (this.demo > 0) { this.demo -= dt; p = 1 - Math.max(0, this.demo) / 3; }
      const x = W / 2, y = H * .37, s = H * .44; g.beginPath(); g.ellipse(x, y + s * .02, s * .82, s * .6, 0, 0, TAU); g.fillStyle = 'rgba(20,90,170,.55)'; g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(233,248,255,.75)'; g.stroke();
      if (key === 'wash') { draw(g, 'hands', x, y, s, { t: washing ? t : t * .3 }); if (washing) { washing = Math.max(0, washing - dt); if (Math.random() < .2) spark(x + rnd(-90, 90), y + rnd(-60, 60), 1); g.beginPath(); g.arc(x, y, s * .57, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - washing / 20)); g.lineWidth = 20; g.lineCap = 'round'; g.strokeStyle = '#ffd23f'; g.stroke(); if (!washing) { cheer(); say('Clean hands!'); } } }
      else if (layers < 0 || key === 'tidy') draw(g, st.icon, x, y + Math.sin(t * 1.5) * 6, s * .9, { t });
      else if (key === 'table') draw(g, 'table', x, y + Math.sin(t * 1.5) * 6, s, { t });
      else { // the sandwich builds up as she goes
        draw(g, 'bread', x, y, s); g.save(); g.beginPath(); g.ellipse(x, y, s * .3, s * .3, 0, 0, TAU); g.clip(); g.fillStyle = '#fff3b0'; g.fillRect(x - s * .3, y - s * .3, s * .6 * (layers === 0 ? p : 1), s * .6); g.restore();
        if (layers === 0) draw(g, 'knife', x - s * .3 + s * .6 * p, y + Math.sin(t * 5) * 10, s * .75, { t });
        if (layers === 1) draw(g, 'cheese', x, y - s * .42 * (1 - p), s * .72, { rot: (1 - p) * .3 }); if (layers === 2) { draw(g, 'cheese', x, y, s * .72); draw(g, 'bread', x + s * .08 * (1 - p), y - s * .4 * (1 - p), s, { rot: (1 - p) * .35 }); }
      }
      draw(g, buddy().kind, W * .13, H * .5 + Math.sin(t * 1.6) * 8, H * .25, { t, color: buddy().color, talk: V.isSpeaking(), look: Stage.look }); drawSparks(g, dt);
    } };
  Stage.setScene(scene); return scene;
}

// ---------- surprise: hold the chest, meet a creature, earn a pearl ----------
export function surprise(world, next) {
  const me = ++live; FX.music(S.get().settings.music); const got = S.get().adv.crew, all = K.content(world, 'creatures'); let c = all.find(x => !got.some(y => y.id === x.id));
  if (!c) { const b = any(all); c = { ...b, id: b.id + '-' + Date.now().toString(36), color: any(COLOURS.filter(k => k.c !== b.color)).c }; }
  let hold = 0, down = false, opened = false, rise = 0; const sc = reefScene({ calm: true }); const base = sc.draw;
  sc.down = (x, y) => { down = true; spark(x, y, 8, 'glitter'); FX.play('note', 0); }; sc.up = () => { down = false; }; sc.move = () => {};
  sc.draw = (g, W, H, t, dt) => { base.call(sc, g, W, H, t, dt); if (!opened) { const was = hold; hold = Math.max(0, Math.min(1, hold + (down ? dt / 1.6 : -dt / 6))); if (Math.floor(was * 8) < Math.floor(hold * 8)) FX.play('note', Math.floor(hold * 8)); if (hold >= 1) openIt(); } else rise = Math.min(1, rise + dt * .9);
    draw(g, 'chest', W / 2 + (down && !opened ? Math.sin(t * 34) * 5 : 0), H * .5, H * .34, { t, open: opened ? 1 : hold * .3 }); if (opened) draw(g, c.pic, W / 2, H * (.46 - .2 * rise), H * .34 * rise, { t, color: c.color }); drawSparks(g, 0); };
  Stage.setScene(sc);
  const holdBtn = h('button', { class: 'btn-big', onpointerdown: () => { down = true; }, onpointerup: () => { down = false; }, onpointerleave: () => { down = false; } }, 'Press and hold');
  layer({ title: 'Surprise!', mid: h('div', { class: 'spacer' }), foot: holdBtn }); say('A surprise! Press and hold to open it.');
  nudge(me, 12, () => { if (!opened) { hold = Math.max(hold, .6); down = true; say("Let me help."); } });
  async function openIt() {
    opened = true; down = false; FX.play('open'); cheer(); const n = K.addPearl(world); S.update(s => { s.adv.crew.push({ id: c.id, pic: c.pic, color: c.color, name: c.name, say: c.say }); });
    const i = K.WORLDS.findIndex(w => w.id === world), nx = K.WORLDS[i + 1], opens = nx && n === K.PEARLS_TO_OPEN;
    layer({ title: '', again: () => say(c.say), mid: [h('div', { class: 'spacer' }), h('div', { class: 'big-word' }, c.name), h('div', { class: 'pearls' }, Array.from({ length: K.PEARLS_TO_OPEN }, (_, k) => h('span', { class: k < n ? 'on' : '' })))], foot: big('Next ▶', () => freePlay(next)) });
    await wait(700); if (!alive(me)) return; await say(c.say); if (alive(me)) await say(opens ? 'Five pearls! You opened a new world!' : 'And you earned a pearl!');
  }
}
function freePlay(next) {
  const me = ++live, start = Date.now(), mins = S.get().settings.surpriseMinutes; const sc = reefScene(); sc.resize = (r => function (W, H) { r.call(this, W, H); this.buddyAt = { x: W * .5, y: H * .45, s: H * .32 }; })(sc.resize); Stage.setScene(sc);
  const url = videoId(S.get().settings.endVideo); const end = () => { clearInterval(iv); live++; backdrop(); next(); };
  const iv = setInterval(() => { if (!alive(me)) return clearInterval(iv); if (minutes(start) >= mins) { clearInterval(iv); say("All done for now. You were brilliant."); } }, 4000);
  layer({ title: 'Your reef', mid: null, foot: [url ? big('My video ▶', () => video(url, end, start, mins), 'secondary') : null, big('Finish ✓', end)] }); say('Look how your reef is growing! Touch anything.');
}
export function videoId(u) { const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(u || ''); return m ? m[1] : null; }
function video(id, end, start, mins) {
  const me = ++live; FX.music(false); V.stopSpeaking();
  layer({ title: '', mid: h('iframe', { class: 'video', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&modestbranding=1`, allow: 'autoplay; encrypted-media', sandbox: 'allow-scripts allow-same-origin', title: 'Video chosen by a parent' }), foot: big('Finish ✓', () => { live++; end(); }) });
  setTimeout(() => { if (alive(me)) { live++; end(); } }, Math.max(1, mins - minutes(start)) * 60000);
}

// ---------- my crew and gallery ----------
function crewPage() {
  live++; backdrop(); const s = S.get().adv; const text = 'Your crew! Tap one to hear about it.';
  mount(h('main', { class: 'kid' }, h('div', { class: 'kid-top' }, h('button', { class: 'home-btn', 'aria-label': 'Back', onclick: () => hub(ses.world, true) }, '✕'), h('div', { class: 'kid-top-title' }, 'My crew'), h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(text) }, soundIcon())),
    h('div', { class: 'crew' }, [...s.crew].reverse().map(c => h('button', { class: 'pick wide', onclick: () => { FX.play(c.pic in FX.LENGTH ? c.pic : 'boing'); wait(500).then(() => say(c.say)); } }, pic(c.pic, 140, { color: c.color }), h('span', {}, c.name))), [...s.art].reverse().map(a => h('img', { class: 'art', src: a, alt: 'Art she made' })))));
  say(text);
}
