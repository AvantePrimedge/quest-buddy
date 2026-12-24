// A parent tries her side on a copy of the data: any world, any everyday topic, approved or not. Nothing is saved.
import * as S from './store.js';
import * as K from './packs.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import * as E from './everyday.js';
import { hub, reset, leave } from './adventure.js';
import { h } from './ui.js';

let bar = null;
export function preview({ world, everyday }) {
  const back = location.hash; V.unlock(); S.startPreview();
  S.update(s => { // open everything in this world, in the longer sitting, with nothing done yet
    K.all().forEach(p => { if (p.world === world) s.adv.packs[p.id] = 'approved'; }); s.adv.open[world] = S.today(); Object.assign(s.settings, { playMinutes: 999, splitDay: false }); if (!s.settings.buddy.kind) s.settings.buddy.kind = 'manta';
    s.days[S.today()] = { energy: 'good', audible: null, sessions: {}, topic: { am: true, pm: true }, today: {}, sit: {} };
  });
  K.addQuests(); S.update(s => s.quests.forEach(q => { if (q.world === world && q.track === 'science') q.status = 'approved'; }));
  bar = h('div', { class: 'preview-bar' }, h('b', {}, 'Preview. Nothing is saved.'), h('button', { class: 'btn', onclick: () => stop(back) }, 'Back to parent view')); document.body.append(bar); document.body.classList.add('previewing');
  history.replaceState(null, '', '#/preview'); everyday ? E.play(everyday, () => stop(back), true) : hub(world);
}
export function stop(to) { if (!bar) return; bar.remove(); bar = null; document.body.classList.remove('previewing'); V.stopSpeaking(); FX.music(false); leave(); reset(); S.endPreview(); if (to) { history.replaceState(null, '', to); dispatchEvent(new HashChangeEvent('hashchange')); } }
