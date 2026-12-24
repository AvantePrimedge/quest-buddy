// Sound engine. Every effect is made on the iPad with Web Audio, so there are no files and it works offline.
let ac = null, master = null, space = null, musicBus = null, musicTimer = null, noiseBuf = null;
export function ctx() { return ac; }
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); // no sudden loud peaks
    master = ac.createGain(); master.gain.value = .8; master.connect(comp);
    musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
    // A long, dark echo, so everything sounds like it is under water.
    const ir = ac.createBuffer(2, ac.sampleRate * 2.8, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < x.length; i++) { const k = i / x.length; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .42 * k); x[i] = lp * Math.pow(1 - k, 3); } }
    space = ac.createGain(); space.gain.value = .9; const rv = ac.createConvolver(); rv.buffer = ir; space.connect(rv).connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
export function out() { return master; }
export function duck(on) { if (ac) musicBus.gain.setTargetAtTime(on ? .15 : .5, ac.currentTime, .15); }

function env(peak, a, hold, r, at = 0, bus, wet = 0) { const g = ac.createGain(), t = ac.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + r); g.connect(bus || master); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(space); } return { g, t, end: t + a + hold + r + .05 }; }
function tone(freqs, { type = 'sine', peak = .2, a = .01, hold = .05, r = .2, at = 0, vib = 0, bus, wet = 0 } = {}) { // freqs: [[secs, hz]...]
  const e = env(peak, a, hold, r, at, bus, wet), o = ac.createOscillator(); o.type = type; freqs.forEach(([s, f], i) => i ? o.frequency.exponentialRampToValueAtTime(f, e.t + s) : o.frequency.setValueAtTime(f, e.t));
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(e.t); l.stop(e.end); }
  o.connect(e.g); o.start(e.t); o.stop(e.end);
}
function noise({ type = 'lowpass', f = 800, f2, q = 1, peak = .2, a = .05, hold = .2, r = .3, at = 0, wet = 0 } = {}) {
  const e = env(peak, a, hold, r, at, null, wet), s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, e.t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, e.end); s.connect(b).connect(e.g); s.start(e.t, Math.random()); s.stop(e.end);
}
const SCALE = [0, 2, 4, 7, 9];
export const pitch = i => 196 * Math.pow(2, (SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);

const S = {
  pop() { tone([[0, 300], [.05, 420]], { peak: .16, a: .004, hold: .01, r: .09, wet: .3 }); },
  note(i = 0) { const f = pitch(i); tone([[0, f]], { peak: .19, a: .012, r: .9, wet: .5 }); tone([[0, f * 3.01]], { peak: .025, r: .3, wet: .4 }); },
  win() { [0, 2, 4].forEach((n, i) => tone([[0, pitch(n)]], { peak: .1, a: .05, hold: .25, r: .9, at: i * .05, wet: .6 })); tone([[0, pitch(10)]], { peak: .13, r: 1.1, at: .16, wet: .8 }); tone([[0, pitch(12)]], { peak: .09, r: 1.3, at: .3, wet: .8 }); },
  soft() { tone([[0, 196], [.2, 165]], { peak: .18, r: .3, wet: .3 }); },
  tick() { tone([[0, 520]], { peak: .08, a: .003, r: .05, hold: 0 }); },
  open() { [0, 2, 4, 5, 7, 9].forEach((n, i) => tone([[0, pitch(n)]], { peak: .09, a: .08, hold: .3, r: 1.4, at: i * .14, wet: .7 })); tone([[0, 55], [1.4, 98]], { peak: .3, a: .4, hold: .7, r: .8 }); },
  swoosh() { noise({ type: 'bandpass', f: 260, f2: 1100, q: .8, peak: .3, a: .12, hold: .05, r: .35, wet: .4 }); },
  snap() { noise({ type: 'lowpass', f: 1600, f2: 200, peak: .5, a: .003, hold: .02, r: .09, wet: .3 }); tone([[0, 150], [.12, 60]], { peak: .4, a: .004, hold: .04, r: .14 }); },
  glow() { [82, 123, 165].forEach((f, i) => tone([[0, f], [1.2, f * 1.5]], { peak: .15 - i * .03, a: .3, hold: .6, r: .8, wet: .5 })); },
  // things to listen for
  whale() { tone([[0, 150], [.9, 330], [1.8, 190]], { peak: .34, a: .3, hold: 1.2, r: .7, vib: 7, wet: .6 }); tone([[0, 220], [.8, 160], [1.4, 300]], { peak: .3, a: .3, hold: .9, r: .7, at: 2.1, vib: 7, wet: .6 }); },
  dolphin() { for (let i = 0; i < 9; i++) tone([[0, 3200]], { type: 'square', peak: .05, hold: .005, r: .02, at: i * .055 }); [.65, 1.05].forEach(at => tone([[0, 1400], [.15, 2900], [.3, 1900]], { peak: .17, hold: .2, r: .1, at })); },
  bubbles() { for (let i = 0; i < 16; i++) { const f = 300 + Math.random() * 500; tone([[0, f], [.09, f * 2.1]], { peak: .17, hold: .03, r: .05, at: i * .13 + Math.random() * .06 }); } },
  waves() { for (const at of [0, 1.7]) noise({ f: 300, f2: 1500, peak: .4, a: .8, hold: .1, r: .9, at }); },
  thunder() { noise({ f: 180, f2: 60, peak: .75, a: .25, hold: .5, r: 1.8 }); noise({ f: 120, peak: .5, a: .3, hold: .4, r: 1, at: 1 }); },
  boat() { for (const at of [0, 1.3]) for (const f of [147, 185]) tone([[0, f]], { type: 'sawtooth', peak: .1, a: .08, hold: .7, r: .25, at }); },
  bell() { for (const at of [0, .8, 1.6]) for (const [f, p] of [[880, .16], [1320, .08], [2217, .06]]) tone([[0, f]], { peak: p, hold: 0, r: 1, at }); },
  crab() { for (const at of [0, .16, .5, .66, 1, 1.16, 1.5, 1.66]) noise({ type: 'bandpass', f: 2600, q: 4, peak: .55, a: .002, hold: .01, r: .04, at }); },
  rain() { noise({ type: 'highpass', f: 2500, peak: .13, a: .3, hold: 1.8, r: .5 }); for (let i = 0; i < 26; i++) tone([[0, 1500 + Math.random() * 2000]], { peak: .04, hold: 0, r: .03, at: Math.random() * 2.2 }); },
  tap() { noise({ type: 'bandpass', f: 1500, q: .6, peak: .4, a: .1, hold: 1.8, r: .2 }); for (let i = 0; i < 14; i++) tone([[0, 500 + Math.random() * 400], [.05, 1100]], { peak: .06, hold: .01, r: .04, at: .1 + i * .13 }); },
  // space
  rocket() { noise({ f: 90, f2: 900, q: .7, peak: .7, a: .9, hold: .8, r: 1.3 }); noise({ type: 'bandpass', f: 1400, f2: 500, q: .6, peak: .16, a: .5, hold: 1, r: 1.2 }); tone([[0, 38], [1.6, 70]], { type: 'sawtooth', peak: .16, a: .6, hold: 1, r: 1 }); },
  radio() { noise({ type: 'bandpass', f: 1900, q: 1.4, peak: .16, a: .01, hold: 1.7, r: .1 }); for (const at of [.1, .75, 1.4]) tone([[0, 1180]], { type: 'square', peak: .06, a: .004, hold: .16, r: .03, at }); },
  breath() { for (const at of [0, 1.7]) { noise({ type: 'bandpass', f: 500, f2: 1500, q: 1.1, peak: .5, a: .35, hold: .1, r: .25, at }); noise({ type: 'bandpass', f: 1100, f2: 320, q: 1.1, peak: .42, a: .15, hold: .15, r: .5, at: at + .8 }); } },
  marswind() { for (const [at, f] of [[0, 260], [1.2, 340]]) noise({ type: 'bandpass', f, f2: f * 1.9, q: 2.4, peak: .7, a: .8, hold: .3, r: .9, at }); },
  clang1() { for (const [f, p] of [[210, .2], [437, .13], [691, .08], [1130, .05]]) tone([[0, f]], { peak: p, a: .003, hold: 0, r: .7, wet: .5 }); noise({ type: 'lowpass', f: 1800, f2: 300, peak: .4, a: .002, hold: .01, r: .08 }); },
  crunch1() { for (let i = 0; i < 6; i++) noise({ type: 'bandpass', f: 1200 + Math.random() * 2200, q: 1.5, peak: .4, a: .002, hold: .012, r: .03, at: i * .035 }); },
  clang() { this.clang1(); setTimeout(() => this.clang1(), 900); },
  // earth
  volcano() { noise({ f: 70, f2: 240, q: 1.2, peak: .8, a: .5, hold: 1, r: 1.2 }); tone([[0, 34], [1.4, 52]], { type: 'sawtooth', peak: .2, a: .4, hold: 1, r: .9 }); for (const at of [.7, 1.2, 1.6, 2.1]) noise({ f: 900, f2: 120, peak: .45, a: .01, hold: .05, r: .35, at, wet: .3 }); },
  icecrack() { for (const at of [0, .5, .68, 1.3, 1.42, 1.5]) { noise({ type: 'highpass', f: 1800, peak: .34, a: .001, hold: .008, r: .07, at, wet: .5 }); tone([[0, 1900], [.12, 420]], { peak: .1, a: .002, hold: .02, r: .16, at, wet: .7 }); } noise({ f: 260, f2: 90, peak: .5, a: .05, hold: .3, r: .8, at: 1.5 }); },
  river() { noise({ type: 'bandpass', f: 700, f2: 950, q: .5, peak: .26, a: .4, hold: 1.9, r: .5 }); for (let i = 0; i < 30; i++) { const f = 350 + Math.random() * 700; tone([[0, f], [.05, f * 1.5]], { peak: .06, a: .008, hold: .02, r: .05, at: .1 + Math.random() * 2.3 }); } },
  // animals
  lion() { for (const [at, k] of [[0, 1], [1.5, .75]]) { tone([[0, 95], [.35, 165], [1.1, 70]], { type: 'sawtooth', peak: .24 * k, a: .15, hold: .6, r: .5, at, vib: 14 }); noise({ f: 300, f2: 700, q: 1.6, peak: .55 * k, a: .18, hold: .5, r: .6, at }); } },
  elephant() { for (const at of [0, 1.2]) for (const [m, p] of [[1, .13], [1.5, .07], [2.02, .05]]) tone([[0, 330 * m], [.18, 620 * m], [.6, 560 * m], [.85, 380 * m]], { type: 'sawtooth', peak: p, a: .05, hold: .55, r: .25, at, vib: 26 }); },
  frog() { for (const at of [0, .6, 1.2, 1.8]) for (let i = 0; i < 7; i++) tone([[0, 150 + i * 14], [.03, 110 + i * 14]], { type: 'square', peak: .13, a: .003, hold: .012, r: .018, at: at + i * .034 }); },
  eagle() { for (const at of [0, 1.1]) { tone([[0, 2100], [.12, 2900], [.7, 1750]], { peak: .15, a: .03, hold: .45, r: .2, at, vib: 60, wet: .6 }); tone([[0, 2130], [.12, 2960], [.7, 1770]], { type: 'triangle', peak: .06, a: .03, hold: .45, r: .2, at, wet: .6 }); } },
  snake() { for (const at of [0, 1.2]) noise({ type: 'highpass', f: 4200, peak: .2, a: .12, hold: .6, r: .25, at }); },
  // nature
  bee() { for (const [at, f] of [[0, 205], [1.1, 235]]) for (const d of [0, 3]) tone([[0, f + d], [.5, f * 1.16 + d], [1, f * .94 + d]], { type: 'sawtooth', peak: .1, a: .2, hold: .6, r: .3, at, vib: 9 }); },
  birds() { for (const [at, f, n] of [[0, 2300, 4], [.8, 3000, 3], [1.4, 2000, 5]]) for (let i = 0; i < n; i++) tone([[0, f], [.05, f * 1.35], [.1, f * 1.05]], { peak: .1, a: .008, hold: .06, r: .04, at: at + i * .14, wet: .4 }); },
  rustle() { for (let i = 0; i < 16; i++) noise({ type: 'bandpass', f: 2400 + Math.random() * 2600, q: .7, peak: .1 + Math.random() * .14, a: .03, hold: .03, r: .1, at: i * .13 + Math.random() * .05 }); },
  cricket() { for (const at of [0, .55, 1.1, 1.65]) for (let i = 0; i < 4; i++) tone([[0, 4300]], { peak: .08, a: .006, hold: .015, r: .015, at: at + i * .055 }); },
  // long ago
  drum() { for (const [at, k] of [[0, 1], [.5, .6], [.75, .6], [1, 1], [1.5, .6], [1.75, .6], [2, 1]]) { tone([[0, 130], [.12, 62]], { peak: .5 * k, a: .003, hold: .05, r: .28, at, wet: .2 }); noise({ f: 900, f2: 200, peak: .2 * k, a: .002, hold: .01, r: .06, at }); } },
  harp() { [0, 2, 4, 5, 7, 9, 7, 5].forEach((n, i) => { const f = pitch(n + 3); tone([[0, f]], { type: 'triangle', peak: .2, a: .003, hold: 0, r: .8, at: i * .24, wet: .4 }); tone([[0, f * 2]], { peak: .06, a: .003, hold: 0, r: .3, at: i * .24 }); }); },
  chisel() { for (const at of [0, .45, .9, 1.35, 1.8]) { tone([[0, 2650]], { peak: .14, a: .001, hold: 0, r: .12, at }); tone([[0, 1720]], { peak: .1, a: .001, hold: 0, r: .07, at }); noise({ type: 'bandpass', f: 1500, q: 1, peak: .3, a: .001, hold: .01, r: .04, at }); } },
  horn() { for (const [at, f] of [[0, 147], [1, 220]]) for (const [m, p] of [[1, .16], [2, .07], [3, .04]]) tone([[0, f * m * .94], [.12, f * m]], { type: 'sawtooth', peak: p, a: .09, hold: .65, r: .3, at, wet: .4 }); },
  fire() { noise({ f: 420, peak: .22, a: .3, hold: 1.8, r: .4 }); for (let i = 0; i < 24; i++) noise({ type: 'bandpass', f: 900 + Math.random() * 2600, q: 2, peak: .2 + Math.random() * .3, a: .001, hold: .006, r: .03, at: Math.random() * 2.3 }); },
  // money
  coins() { for (const at of [0, .32, .6, .84, 1.05, 1.2]) for (const [f, p] of [[3100, .09], [4350, .06], [5900, .03]]) tone([[0, f + at * 180]], { peak: p, a: .001, hold: 0, r: .28, at }); },
  beep() { for (const at of [0, .7, 1.4]) tone([[0, 1950]], { type: 'square', peak: .06, a: .003, hold: .09, r: .02, at }); },
  till() { for (const at of [0, .16]) noise({ type: 'bandpass', f: 1300, q: 1, peak: .4, a: .002, hold: .02, r: .05, at }); for (const [f, p] of [[2100, .16], [3150, .08], [4210, .05]]) tone([[0, f]], { peak: p, a: .002, hold: 0, r: 1, at: .4 }); noise({ f: 700, f2: 300, peak: .4, a: .04, hold: .14, r: .12, at: .5 }); },
  paper() { for (let i = 0; i < 9; i++) noise({ type: 'highpass', f: 2600, f2: 5200, peak: .2, a: .02, hold: .04, r: .07, at: i * .23 }); },
  doorbell() { for (const [at, f] of [[0, 1568], [.35, 1245]]) for (const [m, p] of [[1, .16], [2.4, .05]]) tone([[0, f * m]], { peak: p, a: .003, hold: 0, r: 1.1, at }); },
  crunch() { for (const at of [0, .6, 1.2]) for (let i = 0; i < 6; i++) noise({ type: 'bandpass', f: 1200 + Math.random() * 2200, q: 1.5, peak: .4, a: .002, hold: .012, r: .03, at: at + i * .035 + Math.random() * .01 }); },
};
export const LENGTH = { whale: 4400, dolphin: 1500, bubbles: 2300, waves: 3500, thunder: 2700, boat: 2400, bell: 2700, crab: 1800, rain: 2700, tap: 2200, crunch: 1600, rocket: 3200, radio: 2000, breath: 3200, marswind: 3300, clang: 1900, volcano: 3100, icecrack: 2700, river: 2900, lion: 2900, elephant: 2100, frog: 2200, eagle: 1900, snake: 2200, bee: 2200, birds: 2300, rustle: 2300, cricket: 2000, drum: 2400, harp: 2600, chisel: 2000, horn: 2100, fire: 2600, coins: 1600, beep: 1600, till: 1500, paper: 2100, doorbell: 1500 };
export function play(name, arg) { if (!unlock() || ac.state !== 'running' || !S[name]) return; S[name](arg); }

// The buddy's own voice: she picks one of these.
export const BUDDY_SOUNDS = [
  { id: 'sonar', name: 'Sonar', run: () => tone([[0, 740], [.5, 725]], { peak: .2, a: .004, hold: .05, r: .9, wet: 1 }) },
  { id: 'call', name: 'Call', run: () => tone([[0, 190], [.35, 370], [.8, 240]], { peak: .26, a: .1, hold: .5, r: .4, vib: 5, wet: .6 }) },
  { id: 'chime', name: 'Chime', run: () => [4, 7, 9].forEach((n, i) => tone([[0, pitch(n + 2)]], { peak: .12, r: .9, at: i * .1, wet: .7 })) },
  { id: 'pulse', name: 'Pulse', run: () => [0, .22].forEach(at => tone([[0, 110], [.15, 82]], { type: 'triangle', peak: .42, a: .01, hold: .06, r: .16, at, wet: .5 })) },
];
export function buddySound(id) { if (unlock() && ac.state === 'running') (BUDDY_SOUNDS.find(b => b.id === id) || BUDDY_SOUNDS[0]).run(); }

// Slow, quiet background: long low chords, with a far-off note now and then.
export function music(on) {
  clearInterval(musicTimer); musicTimer = null; if (!on || !unlock()) return;
  let step = 0; const beat = () => { if (!ac || ac.state !== 'running' || document.hidden) return;
    const c = [[98, 147, 233], [87, 131, 220], [78, 117, 196], [87, 131, 196]][step % 4]; c.forEach((f, i) => { for (const d of [-1.2, 1.2]) tone([[0, f + d * (i + 1) * .3]], { type: i ? 'sine' : 'triangle', peak: .055, a: 2.4, hold: 2.4, r: 3.2, bus: musicBus }); });
    if (step % 2) tone([[0, pitch([4, 7, 5, 9][Math.floor(Math.random() * 4)])]], { peak: .035, a: .02, r: 2.4, at: 1 + Math.random() * 3, bus: musicBus, wet: .5 }); step++; };
  beat(); musicTimer = setInterval(beat, 6000);
}
// 20-second hand-washing tune.
export function washSong() { if (!unlock()) return; const m = [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 5, 3, 4, 2, 1, 0]; for (let i = 0; i < 48; i++) tone([[0, pitch(m[i % 16] + (i >= 32 ? 5 : 0))]], { peak: .18, a: .02, r: .5, at: i * .41, wet: .4 }); }
