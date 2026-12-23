// Sound engine. Every effect is made on the iPad with Web Audio, so there are no files and it works offline.
let ac = null, master = null, musicBus = null, musicTimer = null, noiseBuf = null;
export function ctx() { return ac; }
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    ac = new AC();
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination); // no sudden loud peaks
    master = ac.createGain(); master.gain.value = .8; master.connect(comp);
    musicBus = ac.createGain(); musicBus.gain.value = .5; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
export function out() { return master; }
export function duck(on) { if (ac) musicBus.gain.setTargetAtTime(on ? .15 : .5, ac.currentTime, .15); }

function env(peak, a, hold, r, at = 0, bus) { const g = ac.createGain(), t = ac.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + a + hold); g.gain.exponentialRampToValueAtTime(.0001, t + a + hold + r); g.connect(bus || master); return { g, t, end: t + a + hold + r + .05 }; }
function tone(freqs, { type = 'sine', peak = .2, a = .01, hold = .05, r = .2, at = 0, vib = 0, bus } = {}) { // freqs: [[secs, hz]...]
  const e = env(peak, a, hold, r, at, bus), o = ac.createOscillator(); o.type = type; freqs.forEach(([s, f], i) => i ? o.frequency.exponentialRampToValueAtTime(f, e.t + s) : o.frequency.setValueAtTime(f, e.t));
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5; lg.gain.value = vib; l.connect(lg).connect(o.frequency); l.start(e.t); l.stop(e.end); }
  o.connect(e.g); o.start(e.t); o.stop(e.end);
}
function noise({ type = 'lowpass', f = 800, f2, q = 1, peak = .2, a = .05, hold = .2, r = .3, at = 0 } = {}) {
  const e = env(peak, a, hold, r, at), s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, e.t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, e.end); s.connect(b).connect(e.g); s.start(e.t, Math.random()); s.stop(e.end);
}
const SCALE = [0, 2, 4, 7, 9];
export const pitch = i => 262 * Math.pow(2, (SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);

const S = {
  pop() { tone([[0, 500 + Math.random() * 400], [.08, 1300]], { peak: .16, r: .07, hold: .01 }); },
  note(i = 0) { const f = pitch(i); tone([[0, f]], { type: 'triangle', peak: .2, r: .6 }); tone([[0, f * 2]], { peak: .07, r: .4 }); },
  win() { [0, 2, 4, 5, 7].forEach((n, i) => tone([[0, pitch(n + 5)]], { type: 'triangle', peak: .17, r: .5, at: i * .09 })); },
  soft() { tone([[0, 330], [.2, 262]], { type: 'triangle', peak: .14, r: .25 }); },
  tick() { tone([[0, 900]], { type: 'triangle', peak: .09, r: .04, hold: 0 }); },
  open() { [0, 1, 2, 3, 4, 5, 6, 7, 9].forEach((n, i) => tone([[0, pitch(n + 5)]], { peak: .11, r: .9, at: i * .11 })); },
  burp() { tone([[0, 130], [.25, 95], [.6, 60]], { type: 'sawtooth', peak: .2, a: .03, hold: .45, r: .15, vib: 22 }); },
  spit() { noise({ type: 'bandpass', f: 1800, f2: 500, peak: .22, a: .01, hold: .12, r: .15 }); },
  gulp() { tone([[0, 180], [.12, 420]], { peak: .3, hold: .06, r: .08 }); },
  boing() { tone([[0, 180], [.1, 520], [.25, 240], [.4, 400]], { type: 'triangle', peak: .22, hold: .3, r: .2 }); },
  // things to listen for
  whale() { tone([[0, 150], [.9, 330], [1.8, 190]], { peak: .34, a: .3, hold: 1.2, r: .7, vib: 7 }); tone([[0, 220], [.8, 160], [1.4, 300]], { peak: .3, a: .3, hold: .9, r: .7, at: 2.1, vib: 7 }); },
  dolphin() { for (let i = 0; i < 9; i++) tone([[0, 3200]], { type: 'square', peak: .05, hold: .005, r: .02, at: i * .055 }); [.65, 1.05].forEach(at => tone([[0, 1400], [.15, 2900], [.3, 1900]], { peak: .17, hold: .2, r: .1, at })); },
  bubbles() { for (let i = 0; i < 16; i++) { const f = 300 + Math.random() * 500; tone([[0, f], [.09, f * 2.1]], { peak: .17, hold: .03, r: .05, at: i * .13 + Math.random() * .06 }); } },
  waves() { for (const at of [0, 1.7]) noise({ f: 300, f2: 1500, peak: .4, a: .8, hold: .1, r: .9, at }); },
  thunder() { noise({ f: 180, f2: 60, peak: .75, a: .25, hold: .5, r: 1.8 }); noise({ f: 120, peak: .5, a: .3, hold: .4, r: 1, at: 1 }); },
  boat() { for (const at of [0, 1.3]) for (const f of [147, 185]) tone([[0, f]], { type: 'sawtooth', peak: .1, a: .08, hold: .7, r: .25, at }); },
  bell() { for (const at of [0, .8, 1.6]) for (const [f, p] of [[880, .16], [1320, .08], [2217, .06]]) tone([[0, f]], { peak: p, hold: 0, r: 1, at }); },
  crab() { for (const at of [0, .16, .5, .66, 1, 1.16, 1.5, 1.66]) noise({ type: 'bandpass', f: 2600, q: 4, peak: .55, a: .002, hold: .01, r: .04, at }); },
  rain() { noise({ type: 'highpass', f: 2500, peak: .13, a: .3, hold: 1.8, r: .5 }); for (let i = 0; i < 26; i++) tone([[0, 1500 + Math.random() * 2000]], { peak: .04, hold: 0, r: .03, at: Math.random() * 2.2 }); },
  tap() { noise({ type: 'bandpass', f: 1500, q: .6, peak: .4, a: .1, hold: 1.8, r: .2 }); for (let i = 0; i < 14; i++) tone([[0, 500 + Math.random() * 400], [.05, 1100]], { peak: .06, hold: .01, r: .04, at: .1 + i * .13 }); },
  crunch() { for (const at of [0, .6, 1.2]) for (let i = 0; i < 6; i++) noise({ type: 'bandpass', f: 1200 + Math.random() * 2200, q: 1.5, peak: .4, a: .002, hold: .012, r: .03, at: at + i * .035 + Math.random() * .01 }); },
};
export const LENGTH = { whale: 4400, dolphin: 1500, bubbles: 2300, waves: 3500, thunder: 2700, boat: 2400, bell: 2700, crab: 1800, rain: 2700, tap: 2200, crunch: 1600 };
export function play(name, arg) { if (!unlock() || ac.state !== 'running' || !S[name]) return; S[name](arg); }

// The buddy's own voice: she picks one of these.
export const BUDDY_SOUNDS = [
  { id: 'chirp', name: 'Chirp', run: () => [0, .12, .24].forEach((at, i) => tone([[0, 900 + i * 220], [.08, 1500 + i * 200]], { peak: .15, r: .06, at })) },
  { id: 'boing', name: 'Boing', run: () => S.boing() },
  { id: 'blub', name: 'Blub', run: () => [0, .15, .3].forEach(at => tone([[0, 260], [.1, 560]], { peak: .26, r: .07, at })) },
  { id: 'twinkle', name: 'Twinkle', run: () => [5, 7, 9, 10].forEach((n, i) => tone([[0, pitch(n + 2)]], { type: 'triangle', peak: .14, r: .4, at: i * .08 })) },
];
export function buddySound(id) { if (unlock() && ac.state === 'running') (BUDDY_SOUNDS.find(b => b.id === id) || BUDDY_SOUNDS[0]).run(); }

// Slow, quiet, never-repeating background notes.
export function music(on) {
  clearInterval(musicTimer); musicTimer = null; if (!on || !unlock()) return;
  let step = 0; const beat = () => { if (!ac || ac.state !== 'running' || document.hidden) return;
    if (step % 8 === 0) for (const n of [[-5, -3], [-4, -1], [-6, -3], [-5, -2]][(step / 8) % 4]) tone([[0, pitch(n)]], { peak: .07, a: 1, hold: 2, r: 2, bus: musicBus });
    if (Math.random() < .45) tone([[0, pitch(Math.floor(Math.random() * 8))]], { type: 'triangle', peak: .06, r: 1.2, bus: musicBus }); step++; };
  beat(); musicTimer = setInterval(beat, 620);
}
// 20-second hand-washing tune.
export function washSong() { if (!unlock()) return; const m = [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 5, 3, 4, 2, 1, 0]; for (let i = 0; i < 48; i++) tone([[0, pitch(m[i % 16] + (i >= 32 ? 5 : 0))]], { type: 'triangle', peak: .18, r: .3, at: i * .41 }); }
