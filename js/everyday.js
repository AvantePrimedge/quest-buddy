// Everyday topics: something coming up in real life, added by a parent the same day. A few lines, in the parent's own voice if they like.
// It comes after the week's topic, for the days the parent picks, and stays in My topics afterwards. All of it stays on this iPad.
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import { layer, big, leave, backdrop, soundIcon } from './adventure.js';
import { askScreen } from './kid.js';
import { addDays } from './plan.js';
import { pic } from './stage.js';
import { h } from './ui.js';

const say = t => V.speak(t);
export const all = () => S.get().plan.everyday.filter(t => !t.archived);
export const last = t => addDays(t.from, t.days - 1);
export const on = (date = S.today()) => all().filter(t => t.lines.length && t.from <= date && last(t) >= date);
export const heard = () => all().filter(t => S.get().log.some(e => e.kind === 'everyday' && e.topicId === t.id));

export const due = sit => on().some(x => !((S.day().every || {})[x.id] || []).includes(sit));
// Plays each one due today that this sitting hasn't had yet.
export function start(sit, next) {
  const d = S.day(), t = on().find(x => !((d.every || {})[x.id] || []).includes(sit)); if (!t) return next();
  play(t, () => { S.update(() => { const y = S.day(); y.every = { ...y.every, [t.id]: [...((y.every || {})[t.id] || []), sit] }; }); S.addLog({ kind: 'everyday', topicId: t.id, title: t.name, touchpoint: sit === 'am' ? 'morning' : 'afternoon', outcome: 'heard' }); start(sit, next); }, true);
}
export function play(t, done, ask) {
  let i = -1; const me = () => { if (++i >= t.lines.length) return ask && t.ask ? question(t, done) : done(); const l = t.lines[i]; leave(); backdrop();
    layer({ title: t.name, cls: 'veil', onExit: ask ? null : done, again: () => say(l.say), mid: [pic(l.pic || t.pic, 260), h('div', { class: 'big-word' }, l.show), t.lines.length > 1 ? h('div', { class: 'dots' }, t.lines.map((_, k) => h('span', { class: k < i ? 'on' : k === i ? 'cur' : '' }))) : null], foot: big('Next', () => { V.stopSpeaking(); FX.play('pop'); me(); }) }); say(l.say); };
  me();
}
function question(t, done) {
  askScreen({ title: t.name, prompt: t.ask, show: 'What do you think?', icon: t.pic, alone: true, onSkip: done,
    onAnswer: a => { S.addLog({ kind: 'everyday', topicId: t.id, title: t.name, question: t.ask, touchpoint: new Date().getHours() < 12 ? 'morning' : 'afternoon', answers: [{ text: a.text || '', audioId: a.audioId || null }], outcome: 'answered' }); done(); } });
}
// What a parent sends to the project when a topic deserves the full treatment. They see it before it goes, and it carries nothing recorded.
export const request = (name, points) => `Quest Buddy topic request: ${name.trim() || 'a new topic'}\n\n${points.trim() ? `Please cover:\n${points.trim()}\n\n` : ''}Please build it as a full topic: ideas for each day, Explore questions and writing pages, in the buddy's voice. Send it to the iPad as a pack for me to approve.`;
