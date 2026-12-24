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

S.load();
V.configure(S.get().settings.voice);
S.pruneAudio(S.get().settings.audioKeepDays);

function router() {
  V.stopSpeaking(); leave(); stopPreview();
  const [, a, b, c] = (location.hash || '#/').split('/');
  if (a) { Stage.show(false); FX.music(false); }
  if (a === 'preview') { location.replace('#/parent/worlds'); return; } // reloaded during a preview: nothing to keep
  if (a === 'parent') return Parent.route(b || 'today', c);
  if (a === 'report') return Parent.guard(report);
  if (a === 'roster') return Parent.guard(fridge);
  return Kid.home();
}

window.addEventListener('hashchange', router);
// How long her side is in use, per sitting. Only counts while it's open and she's touched it, or it has spoken, in the last 2 minutes.
let active = 0; addEventListener('pointerdown', () => { active = Date.now(); }, true);
setInterval(() => { if (document.hidden || location.hash.length > 2 || !S.get().settings.pinHash) return; if (V.isSpeaking()) active = Date.now(); if (Date.now() - active > 120000) return; S.update(() => { const d = S.day(), k = P.sitting(); d.use = { ...d.use, [k]: ((d.use || {})[k] || 0) + .25 }; }); }, 15000);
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

V.keepClipsOffline();
