// Her weekly topic: named at the start of both sittings, one new idea a day, and a page that shows how far she's been.
// Nothing here is scored in front of her. How well she remembered is rated by the adult and shown to parents only.
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import * as L from './plan.js';
import * as K from './packs.js';
import * as Lv from './levels.js';
import * as E from './everyday.js';
import * as Sheets from './sheets.js';
import { layer, big, leave, backdrop, girlsPic, soundIcon } from './adventure.js';
import { askScreen } from './kid.js';
import { pic, show as stage } from './stage.js';
import { h, mount, toast, deliverFile } from './ui.js';

const say = t => V.speak(t);
const known = t => L.progress(t).filter(p => p.heardOn.length).length;
const lights = (t, cur) => h('div', { class: 'pearls', role: 'img', 'aria-label': `${known(t)} of ${t.ideas.length} ideas` }, L.progress(t).map(p => h('span', { class: p.heardOn.length ? 'on' : cur && p.idea === cur ? 'next' : '' })));
const so_far = n => `You know ${n} thing${n === 1 ? '' : 's'} so far.`;

// ---------- the start of a sitting ----------
export function start(sit, next) {
  const t = L.settle(), done = () => E.start(sit, finish), finish = () => { S.update(() => { const d = S.day(); d.topic = { ...d.topic, [sit]: true }; }); next(); };
  if (!t) return done();
  const idea = L.ideaToday(t), n = known(t), morning = L.heard(t.id).some(e => e.date === S.today() && idea && e.ideaId === idea.id);
  const back = sit === 'pm' && !!(S.day().sit || {}).am, text = `${back ? 'Welcome back. ' : ''}${t.intro || `This week's topic is ${t.name}.`}${n ? ' ' + so_far(n) : ''}`;
  leave(); backdrop();
  const go = () => { if (!idea) return done(); if (sit === 'pm' && morning && S.day().energy !== 'low') { const more = L.earlier(Lv.level('topic') - 1, idea.id), then = () => { const m = more.shift(); return m ? question(m.t, m.idea, () => tell(m.t, m.idea, null, then, true), true) : done(); }; return question(t, idea, () => tell(t, idea, sit, then, true)); } tell(t, idea, sit, done, morning); };
  layer({ title: 'This week', cls: 'veil', again: () => say(text), mid: [pic(t.pic, 250), h('div', { class: 'big-word' }, t.name), lights(t)], foot: big('Next', go) });
  say(text);
}
function tell(t, idea, sit, done, again) {
  if (sit) L.hear(t, idea, sit === 'am' ? 'morning' : 'afternoon'); leave(); backdrop();
  const text = `${again ? 'Here it is again. ' : "Today's idea. "}${idea.say}`;
  layer({ title: t.name, cls: 'veil', again: () => say(idea.say), mid: [pic(idea.pic, 270), h('div', { class: 'big-word' }, idea.show), lights(t)], foot: big('Got it', () => { FX.play('win'); done(); }) });
  say(text);
}
// Her idea first: she answers out loud before the voice says it again.
function question(t, idea, next, before) {
  leave(); const log = extra => S.addLog({ kind: 'topic', topicId: t.id, ideaId: idea.id, title: `${t.name}: ${idea.show}`, question: idea.ask, touchpoint: 'afternoon', recall: null, level: Lv.set('topic').l, ...(before ? { earlier: true } : {}), ...extra });
  askScreen({ title: t.name, prompt: `${before ? 'This one is from another day.' : 'Your sister wants to know.'} ${idea.ask}`, show: before ? 'From another day' : 'What do you remember?', icon: idea.pic, alone: true,
    onAnswer: a => { log({ answers: [{ text: a.text || '', audioId: a.audioId || null }], outcome: 'answered' }); next(); }, onSkip: () => { log({ skipped: true, outcome: 'skipped' }); next(); } });
}

// ---------- my topics ----------
function screen(title, text, onBack, ...body) {
  leave(); backdrop();
  mount(h('main', { class: 'kid veil' }, h('div', { class: 'kid-top' }, h('button', { class: 'home-btn', 'aria-label': 'Back', onclick: () => { V.stopSpeaking(); onBack(); } }, '✕'), h('div', { class: 'kid-top-title' }, title), h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(text) }, soundIcon())), h('div', { class: 'topics' }, body)));
  say(text);
}
export function page(onBack) {
  const now = L.topicFor(), past = L.history().map(x => x.topic).filter(t => !now || t.id !== now.id), me = () => page(onBack);
  const mon = L.weekOf(), days = 'MTWTFSS'.split('').map((c, i) => { const d = S.get().days[L.addDays(mon, i)] || {}; return h('div', { class: 'wk' + (d.pearl || (d.sit && d.sit.am) ? ' on' : '') + (L.addDays(mon, i) === S.today() ? ' today' : '') }, h('span', {}), c); });
  const did = [...new Map(S.get().log.filter(e => e.kind === 'quest' && e.outcome === 'done').map(e => [e.questId || e.title, e])).values()].slice(-8).reverse(), icon = e => (S.get().quests.find(q => q.id === e.questId) || {}).icon || 'tick';
  const card = (t, cls) => h('button', { class: 'pick topic ' + cls, onclick: () => { FX.play('pop'); one(t, me); } }, pic(t.pic, cls === 'now' ? 150 : 110), h('span', {}, t.name), lights(t));
  screen('My topics', now ? `These are your topics. This week is ${now.name.toLowerCase()}.` : 'These are your topics.', onBack,
    now ? card(now, 'now') : null, h('div', { class: 'week', role: 'img', 'aria-label': 'Days you dived this week' }, days),
    past.length ? h('div', { class: 'picks' }, past.map(t => card(t, ''))) : null,
    E.heard().length ? h('div', { class: 'picks' }, E.heard().map(t => h('button', { class: 'pick topic', onclick: () => { FX.play('pop'); E.play(t, me); } }, pic(t.pic, 110), h('span', {}, t.name)))) : null,
    did.length ? [h('div', { class: 'mid-word' }, 'I did this'), h('div', { class: 'picks' }, did.map(e => h('button', { class: 'pick', onclick: () => say((e.cover || e.title) + '.') }, pic(icon(e), 92), h('span', {}, e.cover || e.title))))] : null);
}
function one(t, onBack) {
  const me = () => one(t, onBack);
  screen(t.name, 'Tap one to hear it.', onBack,
    h('div', { class: 'picks' }, L.progress(t).map(p => p.heardOn.length ? h('button', { class: 'pick wide', onclick: () => say(p.idea.say) }, pic(p.idea.pic, 110), h('span', {}, p.idea.show)) : h('div', { class: 'pick wide soon' }, pic('lock', 80), h('span', {}, 'Soon')))),
    t.sheets ? h('button', { class: 'btn-big', onclick: () => write(t, me) }, 'Write') : null);
}

// ---------- writing pages ----------
// Tired days drop to tracing.
export const levelToday = () => Lv.level('writing');
// What each page asks. "My answer" uses the last idea she answered out loud, or the newest one she has heard.
function prompts(t) {
  const p = L.progress(t).map(x => ({ ...x, said: L.spoken(t.id, x.idea.id) })), idea = (p.filter(x => x.said).sort((a, b) => a.said.ts < b.said.ts ? -1 : 1).at(-1) || p.filter(x => x.heardOn.length).at(-1) || p[0] || {}).idea;
  return { own: idea && { ideaId: idea.id, ask: idea.ask, pic: idea.pic }, tell: { ideaId: 'tell', ask: (t.sheets && t.sheets.tell) || 'What did you like best this week?', pic: t.pic } };
}
export function pagesFor(t, o = {}) {
  const w = { ...S.get().plan.writing, level: levelToday(), ...o }, ps = prompts(t);
  return Sheets.KINDS.filter(k => k.speak ? ps[k.id] : t.sheets && (t.sheets.pictures || []).length).map(k => { const p = ps[k.id], entry = p ? L.spoken(t.id, p.ideaId) : null; return { ...k, ...p, entry, level: w.level, ready: !k.speak || !!entry, canvas: Sheets.page(k.id, t, { level: w.level, count: w.count, ask: p && p.ask, words: L.wordsOf(entry) }) }; });
}
// A grown-up types what she said when speech-to-text got it wrong, or when only her voice was saved.
export function setWords(t, p, text) { if (p.entry) L.fixWords(p.entry, text); else if (text.trim()) logSaid(t, p, { answers: [{ text: text.trim() }], outcome: 'answered', typedBy: 'adult' }); }
// Words said for a page aren't a memory check, so they're marked open and never counted as recall.
const logSaid = (t, p, extra) => S.addLog({ kind: 'topic', topicId: t.id, ideaId: p.ideaId, open: true, title: `${t.name}: ${p.name}`, question: p.ask, touchpoint: 'writing', recall: null, ...extra });
export async function share(t, pages) { const r = await deliverFile(`${t.name}.pdf`, await Sheets.pdf(pages.map(p => p.canvas)), 'application/pdf'); if (r === 'downloaded') toast('Saved as a PDF. Open it to print.'); return r; }
export function printPages(pages) { // the browser's own print window
  document.querySelectorAll('.print-pages').forEach(x => x.remove()); const box = h('div', { class: 'print-pages' }, pages.map(p => h('img', { src: p.canvas.toDataURL('image/png'), alt: '' }))); document.body.append(box);
  Promise.all([...box.children].map(i => i.decode())).then(() => { document.body.classList.add('printing'); addEventListener('afterprint', () => { document.body.classList.remove('printing'); box.remove(); }, { once: true }); window.print(); });
}
export function markWritten(t, k, extra) { S.addLog({ kind: 'writing', topicId: t.id, sheet: k.id, level: k.level || levelToday(), goalId: S.get().plan.writing.goalId || null, title: `${t.name}: ${k.name}`, outcome: 'done', ...extra }); }
export async function write(t, onBack) {
  await Sheets.fonts(); const pages = pagesFor(t), done = k => L.written(t.id).some(e => e.sheet === k.id), again = () => write(t, onBack), text = 'Say it to me. Then print it, and write it.';
  screen('Write', text, onBack,
    h('div', { class: 'picks' }, pages.map(p => h('div', { class: 'paper' }, p.canvas,
      p.ready ? h('button', { class: 'btn-big', onclick: () => { FX.play('pop'); V.stopSpeaking(); p.speak ? check(t, p, again) : printPages([p]); } }, 'Print') : h('button', { class: 'btn-big', onclick: () => { FX.play('pop'); tellIt(t, p, again); } }, 'Say it'),
      p.ready ? h('button', { class: 'btn-small' + (done(p) ? ' on' : ''), onclick: e => { if (done(p)) return say('You wrote this one.'); markWritten(t, p); e.currentTarget.classList.add('on'); e.currentTarget.textContent = 'Done ✓'; FX.play('win'); say('Nice work.'); } }, done(p) ? 'Done ✓' : 'I wrote it') : null,
      p.ready && p.speak && !done(p) ? h('button', { class: 'btn-small', onclick: () => { FX.play('pop'); tellIt(t, p, again); } }, 'Say it again') : null))));
}
function tellIt(t, p, next) {
  leave(); askScreen({ title: 'Write', prompt: p.ask, show: 'Tell me', icon: p.pic, alone: true, onAnswer: a => { logSaid(t, p, { answers: [{ text: a.text || '', audioId: a.audioId || null }], outcome: 'answered' }); next(); }, onSkip: next });
}
// Speech-to-text can mishear her, so an adult checks the words before anything is printed.
function check(t, p, onBack) {
  leave(); stage(false); const box = h('div', { class: 'sheets one' }); let page = p; const ta = h('textarea', { rows: 2, 'aria-label': 'Her words', oninput: () => { setWords(t, page, ta.value); draw(); } }, L.wordsOf(p.entry)), draw = () => { page = pagesFor(t).find(x => x.id === p.id); box.replaceChildren(h('div', { class: 'sheet' }, page.canvas)); };
  mount(h('main', { class: 'adult' }, h('h1', {}, 'Grown-up: check her words'), h('p', { class: 'muted' }, `Fix anything the iPad misheard. Keep it in her words. Up to ${Sheets.maxWords(levelToday())} words fit on the page.`), h('p', {}, h('b', {}, p.ask)), h('div', { class: 'field' }, ta),
    h('div', { class: 'row gap wrap' }, h('button', { class: 'btn primary', onclick: () => printPages([page]) }, 'Print'), h('button', { class: 'btn', onclick: () => share(t, [page]) }, 'Share as PDF'), h('button', { class: 'btn', onclick: onBack }, 'Back')), box)); draw();
}
