import * as S from './store.js';
import * as V from './voice.js';
import * as Kid from './kid.js';
import * as Parent from './parent.js';
import * as K from './packs.js';
import * as P from './planner.js';
import * as FX from './fx.js';
import * as Stage from './stage.js';
import { leave } from './adventure.js';
import { forecast } from './weather.js';
import { stop as stopPreview } from './preview.js';
import { report, fridge } from './report.js';
import * as Girls from './girls.js';
import * as H from './holiday.js';
import * as A from './adventure.js';
import { h } from './ui.js';

S.load();
V.configure(S.get().settings.voice);
S.pruneAudio(S.get().settings.audioKeepDays);

function router() {
  if (S.trial() && (S.trialOver() || /^#\/(parent|report|roster|preview)/.test(location.hash))) return endTrial();
  V.stopSpeaking(); leave(); stopPreview();
  const [, a, b, c] = (location.hash || '#/').split('/');
  if (a) { Stage.show(false); FX.music(false); }
  if (a === 'preview') { location.replace('#/parent/worlds'); return; } // reloaded during a preview: nothing to keep
  if (a === 'parent') return Parent.route(b || 'today', c);
  if (a === 'report') return Parent.guard(report);
  if (a === 'roster') return Parent.guard(fridge);
  Parent.lock(); // leaving the parent view locks it straight away
  return Kid.home();
}

// While a parent tries a session, every screen says so. Opening the parent view ends it.
function endTrial() { S.endTrial(); location.reload(); }
if (S.trial()) {
  document.body.append(h('div', { class: 'preview-bar trial-bar' }, h('b', {}, 'Trial. Nothing goes in her log.'), h('button', { class: 'btn', onclick: () => { location.hash = '#/parent'; } }, 'End trial'))); document.body.classList.add('previewing');
  setInterval(() => { if (S.trialOver()) endTrial(); }, 60000);
}

window.addEventListener('hashchange', router);
// How long her side is in use, per sitting. Only counts while it's open and she's touched it, or it has spoken, in the last 2 minutes.
let active = 0; addEventListener('pointerdown', () => { active = Date.now(); }, true);
setInterval(() => { if (document.hidden || location.hash.length > 2 || !S.get().settings.pinHash) return; if (V.isSpeaking()) active = Date.now(); if (Date.now() - active > 120000) return; S.update(() => { const d = S.day(), k = P.sitting(); d.use = { ...d.use, [k]: ((d.use || {})[k] || 0) + .25 }; });
  // Holiday mode: count the play block, warn five minutes before a move break, and start it once she is somewhere it can.
  const warn = H.tick(.25); if (warn && !V.isSpeaking()) V.speak(warn); if ((H.moveDue() || H.dayDone()) && A.safeNow()) H.dayDone() ? A.dayOver() : A.moveNow(); }, 15000);
// iOS loads voices asynchronously
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
forecast(); // ask early, so it's there when she gets to the weather
await Promise.all([K.load(), V.loadManifest()]);
router();
// iOS pauses audio when the app goes to the background; wake it on her next touch.
addEventListener('pointerdown', () => { if (FX.ctx()) FX.unlock(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) V.stopSpeaking(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

V.keepClipsOffline().then(Girls.keepOffline);
