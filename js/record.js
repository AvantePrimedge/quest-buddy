// Lines recorded in a parent's own voice. They stay on this iPad and are used wherever that exact line is spoken.
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import { h, toast } from './ui.js';

// A record button for one line. text() gives the line as it is typed now. The recording is matched to the words, so changing them means recording again.
export function recorder(text) {
  let ctl = null; const has = () => !!S.get().plan.voice[V.norm(text() || ' ')], box = h('div', { class: 'row gap wrap' });
  const draw = () => box.replaceChildren(...[
    h('button', { class: 'btn sm' + (ctl ? ' danger' : ''), onclick: go }, ctl ? '■ Stop' : has() ? 'Record again' : '● Record in your voice'),
    has() && !ctl ? h('button', { class: 'btn sm', onclick: () => { FX.unlock(); V.speak(text()); } }, '▶ Play') : null,
    has() && !ctl ? h('button', { class: 'btn sm', onclick: () => { forget(text()); draw(); } }, 'Remove') : null,
    ctl ? h('span', { class: 'said' }, 'Recording. Read the line out loud.') : null].filter(Boolean));
  async function go() {
    if (ctl) return ctl.stop(); const line = V.norm(text() || ''); if (!line) return toast('Type the line first'); if (!V.canRecord) return toast('This iPad cannot record here');
    V.stopSpeaking(); FX.unlock(); ctl = V.listen({ forceRecording: true, maxMs: 30000, onDone: async r => { ctl = null; if (!r.audio) { draw(); return toast('Allow the microphone, then try again'); } const id = S.uid('own'); await S.putAudio(id, r.audio); forget(line); S.update(s => { s.plan.voice[line] = id; }); V.useOwn(); draw(); } }); draw();
  }
  box.refresh = draw; draw(); return box;
}
export function forget(text) { const k = V.norm(text || ''), id = S.get().plan.voice[k]; if (!id) return; S.dropAudio(id); S.update(s => { delete s.plan.voice[k]; }); V.useOwn(); }
