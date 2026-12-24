import * as FX from './fx.js';
import * as S from './store.js';
// Voice layer. The rest of the app only calls speak(), stopSpeaking() and listen().
// To add a natural voice later, register a provider with the same speak() shape
// (e.g. one that fetches audio from a TTS service) and select it in settings.voice.provider.

const providers = {
  browser: {
    available: () => 'speechSynthesis' in window,
    speak(text, opts) {
      return new Promise(resolve => {
        const synth = window.speechSynthesis;
        const wasBusy = synth.speaking || synth.pending;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-AU';
        u.rate = opts.rate || 0.9;
        const v = pickVoice(opts.voiceURI);
        if (v) u.voice = v;
        u.onend = u.onerror = () => resolve();
        if (wasBusy) setTimeout(() => synth.speak(u), 80); else synth.speak(u);
        // iOS sometimes never fires onend; don't hang the UI
        setTimeout(resolve, Math.max(4000, text.length * 120));
      });
    },
    stop() { try { window.speechSynthesis.cancel(); } catch (e) {} },
  },
};

// Recorded natural voice. audio/manifest.json maps each line of text to a clip. Any line without a clip
// (her typed name, a quest a parent wrote) is spoken by the iPad voice instead.
let manifest = {}, token = 0, playing = null; const buffers = new Map();
export const norm = s => s.trim().replace(/\s+/g, ' ');
export async function loadManifest() { try { manifest = await (await fetch('audio/manifest.json')).json(); } catch (e) { manifest = {}; } }
export async function keepClipsOffline() {
  // Fetch every clip once in the background so she can use it offline. The service worker keeps them.
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); // or the first clips miss the cache
    for (const f of Object.values(manifest)) { try { await fetch('audio/' + f); } catch (e) { break; } }
  }
}
export const missing = new Set(); // lines with no clip, for the recording tool
// Lines a parent recorded come first, even in the middle of a longer line.
const ownClips = new Map(), own = () => S.get().plan.voice; export const useOwn = () => ownClips.clear();
function split(text) { // whole line first, then sentence by sentence
  const t = norm(text); if (!t) return []; const mine = Object.keys(own()).filter(k => t.includes(k)).sort((a, b) => b.length - a.length)[0];
  if (mine) { const i = t.indexOf(mine); return [...split(t.slice(0, i)), mine, ...split(t.slice(i + mine.length))]; }
  if (manifest[t]) return [t];
  return (t.match(/[^.!?…]+[.!?…]*/g) || []).map(norm).filter(Boolean);
}
const decode = b => new Promise((ok, no) => FX.ctx().decodeAudioData(b, ok, no));
async function clip(text) {
  const id = own()[text]; if (id && FX.ctx()) { if (!ownClips.has(text)) ownClips.set(text, S.getAudio(id).then(b => b && b.arrayBuffer()).then(b => b && decode(b)).catch(() => null)); const b = await ownClips.get(text); if (b) return b; }
  const f = manifest[text]; if (!f || !FX.ctx()) return null;
  if (!buffers.has(f)) buffers.set(f, fetch('audio/' + f).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(decode).catch(() => { buffers.delete(f); return null; }));
  return buffers.get(f);
}
providers.clips = {
  available: () => true,
  async speak(text, opts) {
    const me = ++token; stopClip(); providers.browser.available() && providers.browser.stop();
    for (const part of split(text)) {
      const buf = await clip(part); if (me !== token) return;
      if (!buf) { missing.add(part); if (providers.browser.available()) await providers.browser.speak(part, opts); if (me !== token) return; continue; }
      await new Promise(done => {
        const src = FX.ctx().createBufferSource(); src.buffer = buf; src.connect(FX.out()); let over = false; const end = () => { if (!over) { over = true; done(); } };
        src.onended = end; playing = { src, end }; src.start(); setTimeout(end, buf.duration * 1000 + 400);
      });
      if (me !== token) return;
    }
  },
  stop() { token++; stopClip(); },
};
function stopClip() { if (playing) { const p = playing; playing = null; try { p.src.stop(); } catch (e) {} p.end(); } }

export function registerProvider(id, p) { providers[id] = p; }

let cfg = { provider: 'browser', rate: 0.9, voiceURI: '' };
let muted = false, speaking = 0, turn = 0;
export const isSpeaking = () => speaking > 0;
export function configure(c) { cfg = { ...cfg, ...c }; }
export function setMuted(m) { muted = m; if (m) stopSpeaking(); }

export function voices() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
}

function pickVoice(uri) {
  const vs = voices();
  if (uri) { const v = vs.find(x => x.voiceURI === uri); if (v) return v; }
  return vs.find(v => v.lang === 'en-AU') || vs.find(v => /en-GB/.test(v.lang)) || vs[0] || null;
}

export function speak(text) {
  if (muted || !text) return Promise.resolve();
  const mine = Object.keys(S.get().plan.voice).some(k => norm(text).includes(k)); // a parent's recording is used whichever voice is picked
  const p = mine ? providers.clips : providers[cfg.provider] && providers[cfg.provider].available() ? providers[cfg.provider] : providers.browser;
  if (!p.available()) return Promise.resolve();
  const me = speaking = ++turn; FX.duck(true);
  return Promise.resolve(p.speak(text, cfg)).finally(() => { if (me === speaking) { speaking = 0; FX.duck(false); } });
}
export function stopSpeaking() { speaking = 0; FX.duck(false); Object.values(providers).forEach(p => p.stop && p.stop()); }

// iOS needs the first utterance inside a user gesture.
export function unlock() {
  FX.unlock();
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(' ');
      u.volume = 0; speechSynthesis.speak(u);
    }
  } catch (e) {}
}

// ---------- listening ----------
// Returns a controller: { stop(), onresult(text, final), onend(result) }.
// result = { text, audio: Blob|null, method: 'speech'|'recording'|'none', error }
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canTranscribe = !!SR;
export const canRecord = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

export function listen({ onPartial, onDone, allowRecording = true, forceRecording = false, maxMs = 60000 }) {
  let finished = false;
  const finish = r => { if (finished) return; finished = true; onDone(r); };

  if (forceRecording && allowRecording && canRecord) return record({ onDone, maxMs });
  if (SR) {
    const rec = new SR();
    rec.lang = 'en-AU'; rec.interimResults = true; rec.continuous = true;
    let finalText = '', interim = '';
    rec.onresult = e => {
      interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t + ' '; else interim += t;
      }
      onPartial && onPartial((finalText + interim).trim());
    };
    rec.onerror = ev => {
      if (finished) return;
      const fatal = ['not-allowed', 'service-not-allowed', 'audio-capture', 'network'].includes(ev.error);
      if (fatal && allowRecording && canRecord && !(finalText + interim).trim()) {
        finished = true; // hand over to recorder
        const c = record({ onDone, maxMs }); ctl.stop = c.stop; ctl.method = 'recording';
        onPartial && onPartial('');
      } else if (fatal) {
        finish({ text: (finalText + interim).trim(), audio: null, method: 'none', error: ev.error });
      }
    };
    rec.onend = () => finish({ text: (finalText + interim).trim(), audio: null, method: 'speech' });
    const ctl = { method: 'speech', stop() { try { rec.stop(); } catch (e) { finish({ text: (finalText + interim).trim(), audio: null, method: 'speech' }); } } };
    try { rec.start(); } catch (e) { finish({ text: '', audio: null, method: 'none', error: String(e) }); }
    setTimeout(() => ctl.stop(), maxMs);
    return ctl;
  }
  if (allowRecording && canRecord) return record({ onDone, maxMs });
  setTimeout(() => finish({ text: '', audio: null, method: 'none', error: 'unsupported' }), 0);
  return { method: 'none', stop() {} };
}

function record({ onDone, maxMs }) {
  let mr, chunks = [], stream, done = false;
  const ctl = { method: 'recording', stop() { if (mr && mr.state === 'recording') mr.stop(); } };
  navigator.mediaDevices.getUserMedia({ audio: true }).then(s => {
    stream = s;
    mr = new MediaRecorder(s);
    mr.ondataavailable = e => e.data.size && chunks.push(e.data);
    mr.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      if (done) return; done = true;
      onDone({ text: '', audio: new Blob(chunks, { type: mr.mimeType || 'audio/mp4' }), method: 'recording' });
    };
    mr.start();
    setTimeout(() => ctl.stop(), maxMs);
  }).catch(err => { if (!done) { done = true; onDone({ text: '', audio: null, method: 'none', error: String(err) }); } });
  return ctl;
}
