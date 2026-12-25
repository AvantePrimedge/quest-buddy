// Builds the list of screens for a touchpoint, given today's energy.
// Quest source seam: today only approved local quests are used. Generated activities
// later arrive as quests with source:'generated', status:'draft', and go through the
// same parent approval before they can appear here.
import * as S from './store.js';
import * as Lv from './levels.js';
import { TRACKS } from './content.js';
import * as H from './holiday.js';


function dayIndex(date = S.today()) { return Math.floor(new Date(date + 'T00:00:00') / 864e5); }

export function approved(tp) {
  return S.get().quests.filter(q => q.status === 'approved' && q.touchpoint === tp);
}

const pickAt = (list, n) => (list.length ? list[n % list.length] : null);
function rotate(list, salt = 0) { return pickAt(list, dayIndex() + salt); }

export function chooseAfternoon() {
  const s = S.get(); const d = S.day();
  const all = approved('afternoon');
  const pin = d.pin && all.find(q => q.id === d.pin);
  const core = pin && !pin.stretch ? pin : rotate(all.filter(q => !q.stretch && q.track === 'core'));
  const track = S.currentTrack();
  // Life-skill quests run every second day, so step on one quest every two days. Stepping daily would skip half of them.
  const trackQ = pickAt(all.filter(q => !q.stretch && q.track === track && q !== core), Math.floor(dayIndex() / 2));
  const stretch = pin && pin.stretch ? pin : rotate(all.filter(q => q.stretch), 2);
  return { core, trackQ, stretch, track };
}

// The one quest inside her world adventure. Anything else approved for the afternoon waits under "More".
// A quest she has started stays today's quest until it's done.
// The week's life-skill track takes every second day's quest. It isn't named to her as a second topic.
export function adventureQuest() {
  const d = S.day(), q = d.q, going = q && !q.done && S.get().quests.find(x => x.id === q.id && x.status === 'approved'); if (going) return going;
  const wd = new Date().getDay(), big = (wd === 0 || wd === 6 || H.on()) && d.energy !== 'low' && !d.pin && chooseBig(); if (big) return big; // weekends make room for the big quest
  const { core, trackQ } = chooseAfternoon(); return trackQ && !d.pin && d.energy !== 'low' && dayIndex() % 2 ? trackQ : core || trackQ;
}
// A science experiment for the world she's in, once a parent has approved it and she hasn't done it today. The one she did longest ago comes next.
export function experiment(world) {
  const last = q => S.get().log.filter(e => e.kind === 'quest' && e.questId === q.id).map(e => e.date).sort().at(-1) || '', all = S.get().quests.filter(q => q.world === world && q.track === 'science' && q.status === 'approved');
  if (S.day().energy === 'low' || all.some(q => last(q) === S.today())) return null; return all.sort((a, b) => (last(a) < last(b) ? -1 : 1))[0] || null;
}
export const questDone = () => !!(S.day().q && S.day().q.done);
// Which sitting this is. School days go by the clock: about 15 minutes before school and 35 after.
// Weekends and holidays have the same two sittings at any time, so the second one opens once the first is done.
export function sitting(now = new Date()) {
  const st = S.get().settings, done = !!(S.day().sit || {}).am; if (S.trial()) return S.trial().sit; if (!st.splitDay || H.on()) return 'pm'; // holiday mode: one long sitting
  if (isBigDay(now)) return done ? 'pm' : 'am'; return now.getHours() < st.afternoonFrom ? 'am' : 'pm';
}
// On a free day, leave her on the map for an hour after the first sitting unless she taps to carry on.
export const justFinished = () => !H.on() && isBigDay() && !!(S.day().sit || {}).am && !(S.day().topic || {}).pm && Date.now() - new Date(S.day().sit.am) < 36e5;
export const later = () => (isBigDay() ? 'later' : 'after school');
const doneToday = q => !!q && S.get().log.some(e => e.kind === 'quest' && e.questId === q.id && e.date === S.today());
export const moreAfter = () => { const c = chooseAfternoon(); return doneToday(c.core) || doneToday(c.trackQ) || (!c.core && !!(c.trackQ || c.stretch)); };

export function screensFor(q, energy) { return questScreens(q, energy); }

export function chooseBig() {
  const d = S.day(); const all = approved('big');
  return (d.pinBig && all.find(q => q.id === d.pinBig)) || rotate(all);
}

export function isBigDay(date = new Date()) {
  const wd = date.getDay();
  return wd === 0 || wd === 6 || H.on(date);
}

const mixed = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
function questScreens(q, energy, { stretch = false } = {}) {
  const light = energy === 'low';
  const steps = q.steps.filter(st => !light || st.core !== false);
  // How often she picks the next step herself. Never the first step, and never on tired days.
  const can = q.order !== false && steps.length > 3 ? steps.filter((st, i) => i > 0 && !st.ask) : [], L = light ? 1 : Lv.level('quest'), asks = L === 1 ? [] : L === 2 ? [can[1], can.at(-2)] : L === 3 ? can.filter((_, i) => i % 2) : can;
  return [
    { type: 'intro', quest: q, stretch },
    ...steps.flatMap((st, i) => [...(asks.includes(st) ? [{ type: 'whatNext', quest: q, step: st, opts: mixed([st, ...steps.filter((x, k) => k > i && !x.ask && x.icon !== st.icon).slice(0, 2), ...steps.filter((x, k) => k < i - 1 && !x.ask && x.icon !== st.icon).reverse()].slice(0, 3)) }] : []), { type: st.ask ? 'ask' : 'step', quest: q, step: st, i, n: steps.length }]),
    { type: 'questDone', quest: q, stretch },
  ];
}

function choreScreens(when) {
  const s = S.get();
  const ticks = s.choreTicks[S.today()] || {};
  return s.chores
    .filter(c => c.kidId === 'her' && (c.when === when || c.when === 'any') && !ticks[c.id])
    .map(c => ({ type: 'chore', chore: c }));
}

function needsRecall() {
  const s = S.get();
  if (!s.book.title) return false;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yd = s.days[S.today(y)];
  const listened = yd && yd.audible;
  const done = s.log.some(e => e.kind === 'recall' && e.date === S.today());
  return !!listened && !done;
}

export function recallQuestions() {
  const qs = (S.get().book.questions || []).filter(Boolean).slice(0, 2);
  // Generic fallback when the parent hasn't written chapter questions.
  return qs.length ? qs : ['What happened in last night\'s story?', 'Who was in the story?'];
}

export function build(tp) {
  const s = S.get(); const d = S.day(); const energy = d.energy;
  const screens = [];
  const meta = { quests: [], recall: false, gaps: [] };

  if (tp === 'morning') {
    if (needsRecall()) {
      meta.recall = true;
      recallQuestions().forEach((q, i) => screens.push({ type: 'recall', question: q, i, goalId: s.settings.recallGoalId || 'g4' }));
    }
    approved('morning').forEach(q => { screens.push(...questScreens(q, energy)); meta.quests.push(q); });
    screens.push(...choreScreens('morning'));
    if (!approved('morning').length) meta.gaps.push('No approved morning quest yet.');
  }

  if (tp === 'afternoon') {
    const { core, trackQ, stretch, track } = chooseAfternoon();
    if (doneToday(core)) { /* already done in her world today */ }
    else if (core) { screens.push(...questScreens(core, energy)); meta.quests.push(core); }
    else meta.gaps.push('No approved daily-living quest yet.');
    if (doneToday(trackQ)) { /* already done */ }
    else if (energy !== 'low' && trackQ) { screens.push(...questScreens(trackQ, energy)); meta.quests.push(trackQ); }
    else if (!trackQ) meta.gaps.push(`No approved ${TRACKS.find(t => t.id === track).name} quest for this week's track.`);
    if (stretch && energy === 'good') { screens.push(...questScreens(stretch, energy, { stretch: true })); meta.quests.push(stretch); }
    else if (stretch && energy === 'ok') { screens.push({ type: 'stretchOffer', quest: stretch, then: questScreens(stretch, energy, { stretch: true }) }); meta.quests.push(stretch); }
    screens.push(...choreScreens('afternoon'));
  }

  if (tp === 'evening') {
    screens.push({ type: 'recap' });
    if (new Date().getDay() === 0) screens.push({ type: 'showFamily' });
    screens.push({ type: 'story' });
  }

  if (tp === 'big') {
    const q = chooseBig();
    if (q) { screens.push(...questScreens(q, energy, { stretch: q.stretch && energy !== 'low' })); meta.quests.push(q); }
    else meta.gaps.push('No approved big quest yet.');
  }

  return { screens, meta };
}

export function sessionDone(tp, date = S.today()) {
  const d = S.get().days[date];
  return !!(d && d.sessions && d.sessions[tp]);
}

export function suggestedTouchpoint(now = new Date()) {
  const hr = now.getHours();
  if (hr < 10 && !sessionDone('morning')) return 'morning';
  if (hr >= 18) return 'evening';
  if (isBigDay(now) && !sessionDone('big')) return 'big';
  if (hr >= 12 && !sessionDone('afternoon')) return 'afternoon';
  return hr < 12 ? 'morning' : 'afternoon';
}
