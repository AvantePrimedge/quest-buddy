import * as S from './store.js';
import * as V from './voice.js';
import * as Kid from './kid.js';
import * as Parent from './parent.js';
import * as K from './packs.js';
import * as FX from './fx.js';
import * as Stage from './stage.js';
import { leave } from './adventure.js';
import { report, fridge } from './report.js';

S.load();
V.configure(S.get().settings.voice);
S.pruneAudio(S.get().settings.audioKeepDays);

function router() {
  V.stopSpeaking(); leave();
  const [, a, b, c] = (location.hash || '#/').split('/');
  if (a) { Stage.show(false); FX.music(false); }
  if (a === 'parent') return Parent.route(b || 'today', c);
  if (a === 'report') return Parent.guard(report);
  if (a === 'roster') return Parent.guard(fridge);
  return Kid.home();
}

window.addEventListener('hashchange', router);
// iOS loads voices asynchronously
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
await Promise.all([K.load(), V.loadManifest()]);
router();
// iOS pauses audio when the app goes to the background; wake it on her next touch.
addEventListener('pointerdown', () => { if (FX.ctx()) FX.unlock(); }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) V.stopSpeaking(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

V.keepClipsOffline();
