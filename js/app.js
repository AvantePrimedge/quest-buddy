import * as S from './store.js';
import * as V from './voice.js';
import * as Kid from './kid.js';
import * as Parent from './parent.js';
import { report, fridge } from './report.js';

S.load();
V.configure(S.get().settings.voice);
S.pruneAudio(S.get().settings.audioKeepDays);

function router() {
  V.stopSpeaking();
  const [, a, b, c] = (location.hash || '#/').split('/');
  if (a === 'parent') return Parent.route(b || 'today', c);
  if (a === 'report') return Parent.guard(report);
  if (a === 'roster') return Parent.guard(fridge);
  return Kid.home();
}

window.addEventListener('hashchange', router);
// iOS loads voices asynchronously
if ('speechSynthesis' in window) speechSynthesis.onvoiceschanged = () => {};
router();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
