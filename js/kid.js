// Her side of the app: audio-first, one action per screen, big targets.
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import * as P from './planner.js';
import * as Lv from './levels.js';
import * as A from './adventure.js';
import * as T from './topics.js';
import * as E from './everyday.js';
import * as Today from './today.js';
import * as H from './holiday.js';
import * as L from './plan.js';
import { questScene, girlsPic, soundIcon } from './adventure.js';
import * as Stage from './stage.js';
import { pic } from './stage.js';
import { h, mount, toast } from './ui.js';
import { ENERGY, HELP, TOUCHPOINTS, WORLD_ITEMS } from './content.js';

const nick = () => S.get().settings.nickname;

function say(text) { return V.speak(text); }

function girlsFace(size = 'lg') { return h('div', { class: 'girls', 'aria-hidden': 'true' }, girlsPic({ md: 130, lg: 250, xl: 340 }[size])); }
const icon = (k, px = 200) => pic(k || 'more', px);

function againBtn(text) {
  return h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(text) }, soundIcon());
}

function frame({ top, body, actions, onHome, speakText, over }) {
  A.leave(); if (!over) A.backdrop();
  return h('main', { class: 'kid' + (over ? ' over' : ' veil') },
    h('div', { class: 'kid-top' },
      onHome ? h('button', { class: 'home-btn', 'aria-label': 'Stop', onclick: onHome }, '✕') : h('span'),
      h('div', { class: 'kid-top-title' }, top || ''),
      speakText ? againBtn(speakText) : h('span')),
    h('div', { class: 'kid-body' }, body),
    actions ? h('div', { class: 'kid-actions' }, actions) : null);
}

// ---------- first tap: unlock audio ----------
let unlocked = false;
export function splash(next) {
  if (unlocked) return next();
  A.backdrop();
  mount(h('main', { class: 'kid splash over', onclick: () => { if (unlocked) return; unlocked = true; V.unlock(); next(true); } },
    girlsFace('xl'), h('div', { class: 'big-word' }, 'Tap to start')));
}

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// ---------- first launch: a grown-up sets it up before she sees it ----------
function welcome() {
  Stage.show(false);
  mount(h('main', { class: 'adult gate' },
    h('h1', {}, 'Welcome to Quest Buddy'),
    !standalone() ? h('div', { class: 'card' },
      h('h2', {}, 'Step 1: add it to the Home Screen first'),
      h('p', {}, 'On the iPad, tap the Share button in Safari, then "Add to Home Screen". Open Quest Buddy from the new icon and set it up there.'),
      h('p', { class: 'muted small' }, 'Why: on iPad the Home Screen app keeps its own data, separate from Safari. Anything you set up here in Safari won\'t carry across, and Safari may clear it after a week without use.')) : null,
    h('p', {}, 'A grown-up sets this up first: choose a parent PIN, approve her first quests, and test the voice and microphone. It takes about 10 minutes.'),
    h('p', { class: 'muted small' }, 'Her data stays on this iPad. Nothing about her is sent anywhere unless you export it.'),
    h('a', { class: 'btn primary', href: '#/parent' }, 'Start setup')));
}

// ---------- home ----------
export function home() {
  if (!S.get().settings.pinHash) return welcome();
  splash(first => {
    const d = S.day();
    if (!S.get().settings.girls) return A.maker(() => home());
    if (H.resting()) return A.breakScreen(() => home()); if (H.dayDone()) return A.dayOver(); // holiday mode
    // The day opens with the day, date and weather. Each sitting then opens with the week's topic, and her energy if she hasn't said it yet.
    A.latePearl(() => { if (!d.today) return Today.start(() => home()); const sit = P.sitting(); if (sit === 'pm' && P.justFinished()) return A.map(first); if (!(d.topic || {})[sit]) return T.start(sit, () => (S.day().energy ? A.map(true) : checkin(true))); if (E.due(sit)) return E.start(sit, () => home()); if (!d.energy) return checkin(first); A.map(first); }); // an everyday topic added after the sitting began
  });
}

export function checkin(first) {
  const text = `Hi${nick() ? ' ' + nick() : ''}! How is your energy today?`;
  mount(frame({
    top: '', speakText: text,
    body: [girlsFace('lg'), h('div', { class: 'big-word' }, 'My energy?')],
    actions: h('div', { class: 'energy-row' }, ENERGY.map(e =>
      h('button', { class: `energy e-${e.id}`, onclick: () => pickEnergy(e) },
        pic({ good: 'full', ok: 'half', low: 'low' }[e.id], 130), h('span', {}, e.label)))),
  }));
  if (first !== false) say(text);
}

function pickEnergy(e) {
  S.update(s => { S.day().energy = e.id; S.day().energyAt = new Date().toISOString(); });
  S.addLog({ kind: 'checkin', value: e.id });
  const reply = { good: 'Great. A full day, with a stretch quest.', ok: 'Okay. A full quest day.', low: 'Thanks for telling me. Let\'s keep today light.' }[e.id];
  say(reply);
  A.map(false);
}

export function holdHandlers(fn) {
  let t;
  const start = e => { e.preventDefault(); t = setTimeout(fn, 1200); };
  const end = () => clearTimeout(t);
  return { onpointerdown: start, onpointerup: end, onpointerleave: end, onpointercancel: end };
}

// ---------- chores (same family roster, read out by the voice) ----------
export function chores() {
  const s = S.get();
  const mine = s.chores.filter(c => c.kidId === 'her');
  const ticks = s.choreTicks[S.today()] || {};
  const left = mine.filter(c => !ticks[c.id]);
  const text = mine.length ? (left.length ? `You have ${left.length} chore${left.length > 1 ? 's' : ''} left. ` + left.map(c => c.title).join('. ') : 'All your chores are done. Good work.') : 'No chores set yet.';
  mount(frame({
    top: 'My chores', onHome: () => home(), speakText: text,
    body: h('div', { class: 'chore-list' }, mine.map(c => h('button', {
      class: `chore${ticks[c.id] ? ' ticked' : ''}`,
      onclick: () => { tickChore(c, !ticks[c.id]); chores(); if (!ticks[c.id]) say('Ticked. ' + c.title); }
    }, h('span', { class: 'chore-icon' }, icon(c.icon || 'broom', 84)), h('span', { class: 'chore-title' }, c.title), h('span', { class: 'box' }, ticks[c.id] ? '✓' : '')))),
  }));
  say(text);
}

export function tickChore(c, on) {
  S.update(s => {
    const t = s.choreTicks[S.today()] = s.choreTicks[S.today()] || {};
    if (on) t[c.id] = true; else delete t[c.id];
  });
  if (c.kidId === 'her') S.addLog({ kind: 'chore', choreId: c.id, title: c.title, goalId: c.goalId || null, outcome: on ? 'done' : 'unticked' });
}

function growWorld(star) { S.update(st => st.world.push({ e: star ? 'star' : 'pearl', star: !!star, date: S.today() })); }

// ---------- session player ----------
let run = null;

// One quest from her world. before(next) runs before the grown-up check, after() once it is saved.
// extra: a science experiment she chose herself. It is logged, but it isn't the day's quest.
export function runQuest(q, { minutes, before, after, extra }) {
  run = { tp: q.touchpoint === 'big' ? 'big' : 'afternoon', screens: P.screensFor(q, S.day().energy), i: 0, meta: { quests: [q] }, results: new Map(), recall: [], start: Date.now(), lastBreak: Date.now(), minutes, before, after };
  // Stopped part-way earlier today? Carry on from that step, with the same record.
  const was = S.day().q; run.adventure = !extra; run.extra = extra;
  if (!extra && was && was.id === q.id && !was.done) {
    const at = run.screens.findIndex(x => x.step && q.steps.indexOf(x.step) >= was.step); run.i = at < 0 ? run.screens.length - 1 : at;
    if (was.r) run.results.set(q.id, { quest: q, ...was.r, outcome: null }); run.logId = was.logId; const wait = run.screens.find(x => x.type === 'step' && x.step.wait); // Mum comes back before a private quest carries on
    if (run.i > 1) run.screens.splice(run.i, 0, { type: 'resume', quest: q }, ...(wait ? [wait] : []));
  }
  show();
}
function keepPlace(done) { // so closing the app, or a flat battery, loses nothing
  if (!run || !run.adventure) return; const q = run.meta.quests[0], sc = run.screens[run.i], r = run.results.get(q.id);
  if (!done && !(sc && sc.step)) return; const { quest, ...rest } = r || {};
  S.update(() => { const d = S.day(); d.q = { ...(d.q && d.q.id === q.id ? d.q : {}), id: q.id, step: done ? q.steps.length : q.steps.indexOf(sc.step), r: r ? rest : null }; });
}

export function play(tp) {
  const d = S.day();
  if (!d.energy) return checkin(true);
  const { screens, meta } = P.build(tp);
  run = { tp, screens, i: 0, meta, results: new Map(), recall: [], start: Date.now(), lastBreak: Date.now(), askedToStart: null };
  if (!screens.length || (tp !== 'evening' && !meta.quests.length && !meta.recall && !screens.some(x => x.type === 'chore'))) {
    const text = 'No quests are ready yet. Ask a grown-up to set them up.';
    mount(frame({ top: TOUCHPOINTS.find(t => t.id === tp).name, onHome: () => home(), speakText: text, body: [girlsFace('lg'), h('div', { class: 'big-word' }, 'Not ready yet')] }));
    return say(text);
  }
  show();
}

function result(q) {
  if (!run.results.has(q.id)) run.results.set(q.id, { quest: q, outcome: null, answers: [], skipped: 0, steps: 0, hints: 0, stretch: false });
  return run.results.get(q.id);
}

function next() {
  V.stopSpeaking();
  run.i++;
  if (run.minutes && !run.timeAsked && run.i < run.screens.length - 1 && (Date.now() - run.start) / 60000 >= run.minutes) { run.timeAsked = true; run.screens.splice(run.i, 0, { type: 'timeCheck' }); }
  const mins = (Date.now() - run.lastBreak) / 60000;
  if (run.i < run.screens.length && mins >= S.get().settings.breakMinutes && run.screens[run.i].type !== 'break') {
    run.screens.splice(run.i, 0, { type: 'break' });
  }
  show();
}

function show() {
  if (run.i >= run.screens.length) return finish();
  const sc = run.screens[run.i];
  keepPlace();
  const fn = SCREENS[sc.type];
  fn(sc);
}

function stopAsk() {
  V.stopSpeaking();
  const text = 'Stop for now? That\'s okay.';
  mount(frame({
    top: 'Stop?', speakText: text,
    body: [girlsFace('lg'), h('div', { class: 'big-word' }, 'Stop for now?')],
    actions: [h('button', { class: 'btn-big', onclick: () => show() }, 'Keep going'),
      h('button', { class: 'btn-big secondary', onclick: () => finish(true) }, 'Stop')],
  }));
  say(text);
}

const progress = () => h('div', { class: 'dots' }, run.screens.map((_, j) => h('span', { class: j < run.i ? 'on' : j === run.i ? 'cur' : '' })));

const SCREENS = {
  intro(sc) {
    const q = sc.quest;
    const text = q.intro || (q.cover || q.title);
    mount(frame({
      top: (q.cover || q.title), onHome: stopAsk, speakText: text,
      body: [progress(), h('div', { class: 'pair' }, girlsFace('lg'), icon(q.icon, 230)), h('div', { class: 'big-word' }, (q.cover || q.title)),
        sc.stretch ? h('div', { class: 'badge-stretch' }, 'Stretch: trying wins') : null,
        q.safety === 'adult-kitchen' ? h('div', { class: 'badge-safety' }, 'Grown-up with me') : null],
      actions: h('button', { class: 'btn-big', onclick: () => { result(q).stretch = sc.stretch; next(); } }, "Let's go"),
    }));
    say(text);
  },

  step(sc) {
    const st = sc.step;
    const r = result(sc.quest);
    let timer = null, helped = false;
    const quit = f => () => { clearTimeout(timer); f(); };
    const scene = st.scene ? questScene(sc) : null;
    const help = () => { clearTimeout(timer); r.hints++; if (scene) scene.demo = 3; say(st.hint || st.say); };
    // If she goes quiet, the voice offers a hand before she gives up.
    const wait = () => { timer = setTimeout(() => { if (!body.isConnected || helped) return; helped = true; help(); }, 45000); };
    const body = h('div', { class: 'big-word' }, st.show);
    mount(frame({
      over: !!scene, top: '', onHome: quit(stopAsk), speakText: st.say,
      body: [progress(), scene ? h('div', { class: 'spacer' }) : icon(st.icon, 240), body],
      actions: [st.hint ? h('button', { class: 'btn-big secondary', onclick: help }, 'Help me') : null,
        h('button', { class: 'btn-big', onclick: quit(() => { r.steps++; if (st.wait) run.start = run.lastBreak = Date.now(); FX.play('win'); say(pick(['Nice work.', 'Done.', 'You did that.', 'Good one.'])).then(() => { if (body.isConnected) next(); }); }) }, st.wait ? 'Mum is here ✓' : 'I did it ✓'),
        // A step that waits for Mum can't be skipped. The X still stops the quest.
        st.wait ? null : h('button', { class: 'btn-small', onclick: quit(() => { r.skipped++; next(); }) }, 'Skip')],
    }));
    say(st.say); wait();
  },

  // Her idea first: she works out the next step before the voice says it.
  whatNext(sc) {
    const r = result(sc.quest), text = 'What comes next?'; let clean = true, over = false, timer = 0;
    const go = () => { clearTimeout(timer); r.nextAsked = (r.nextAsked || 0) + 1; if (clean) r.nextOwn = (r.nextOwn || 0) + 1; Lv.scored('quest', clean); next(); };
    const row = h('div', { class: 'picks' }, sc.opts.map(s => h('button', { class: 'pick wide', 'data-ok': s === sc.step ? '1' : null, onclick: async e => { const b = e.currentTarget; if (over) return;
      if (s === sc.step) { over = true; clearTimeout(timer); b.classList.add('right'); FX.play('win'); await say("That's it."); if (b.isConnected) go(); } else { clean = false; b.classList.add('away'); FX.play('soft'); say('Not yet. What comes next?'); } } }, icon(s.icon, 130), h('span', {}, s.show))));
    mount(frame({ top: '', onHome: () => { clearTimeout(timer); stopAsk(); }, speakText: text, body: [progress(), h('div', { class: 'big-word' }, text), row] }));
    say(text); timer = setTimeout(() => { if (!row.isConnected || over) return; clean = false; row.querySelector('[data-ok]').classList.add('glow'); say(sc.step.show + '.'); }, 9000);
  },

  resume(sc) {
    const text = "Let's carry on where you stopped.";
    mount(frame({ top: sc.quest.cover || sc.quest.title, onHome: stopAsk, speakText: text, body: [progress(), h('div', { class: 'pair' }, girlsFace('lg'), icon(sc.quest.icon, 230)), h('div', { class: 'big-word' }, 'Carry on')], actions: h('button', { class: 'btn-big', onclick: next }, "Let's go") }));
    say(text);
  },

  timeCheck() {
    const text = 'You have worked hard. Keep going, or finish here?';
    mount(frame({ top: '', speakText: text, body: [girlsFace('lg'), h('div', { class: 'big-word' }, 'Keep going?')],
      actions: [h('button', { class: 'btn-big', onclick: next }, 'Keep going'), h('button', { class: 'btn-big secondary', onclick: () => finish(true) }, 'Finish')] }));
    say(text);
  },

  ask(sc) { askScreen({ title: sc.quest.title, prompt: sc.step.say, show: sc.step.show, icon: sc.step.icon, ideas: sc.step.ideas,
    onAnswer: a => { const r = result(sc.quest); r.steps++; r.answers.push({ prompt: sc.step.show, ...a }); next(); },
    onSkip: () => { result(sc.quest).skipped++; next(); } }); },

  recall(sc) {
    const b = S.get().book;
    askScreen({ title: b.title || 'Last night\'s story', prompt: (sc.i === 0 ? 'Remember last night\'s story? ' : '') + sc.question, show: sc.i === 0 ? 'Remember the story?' : 'One more', icon: '📖',
      onAnswer: a => { run.recall.push({ question: sc.question, goalId: sc.goalId, ...a }); next(); },
      onSkip: () => { run.recall.push({ question: sc.question, goalId: sc.goalId, text: '', skipped: true }); next(); } });
  },

  questDone(sc) {
    const q = sc.quest; const r = result(q);
    if (sc.stretch) {
      const text = 'Stretch quest. Did you do it, or did you try? Trying is the win.';
      mount(frame({ top: q.title, speakText: text,
        body: [girlsFace('lg', true), h('div', { class: 'big-word' }, 'You tried it')],
        actions: [h('button', { class: 'btn-big', onclick: () => { r.outcome = 'done'; celebrate(q, true); } }, 'I did it'),
          h('button', { class: 'btn-big', onclick: () => { r.outcome = 'tried'; celebrate(q, true); } }, 'I tried')] }));
      return say(text);
    }
    r.outcome = r.steps === 0 ? 'partial' : 'done';
    celebrate(q, false);
  },

  stretchOffer(sc) {
    const text = 'Want to try a stretch quest? ' + sc.quest.title + '. Trying is the win.';
    mount(frame({ top: 'Stretch?', onHome: stopAsk, speakText: text,
      body: [girlsFace('lg'), icon(sc.quest.icon), h('div', { class: 'big-word' }, 'Try a stretch?')],
      actions: [h('button', { class: 'btn-big', onclick: () => { run.screens.splice(run.i + 1, 0, ...sc.then); next(); } }, 'Yes'),
        h('button', { class: 'btn-big secondary', onclick: () => { run.meta.quests = run.meta.quests.filter(x => x !== sc.quest); next(); } }, 'Not today')] }));
    say(text);
  },

  chore(sc) {
    const c = sc.chore; const text = 'Chore time. ' + c.title;
    mount(frame({ top: 'Chore', onHome: stopAsk, speakText: text,
      body: [progress(), icon(c.icon || 'broom'), h('div', { class: 'big-word' }, c.title)],
      actions: [h('button', { class: 'btn-big', onclick: () => { tickChore(c, true); say('Ticked.'); next(); } }, '✓ Done'),
        h('button', { class: 'btn-small', onclick: () => next() }, 'Later')] }));
    say(text);
  },

  break() {
    const text = 'Break time. Have a rest, or listen to your story for a bit.';
    S.addLog({ kind: 'break', touchpoint: run.tp });
    mount(frame({ top: 'Break', speakText: text,
      body: [girlsFace('lg'), h('div', { class: 'big-word' }, 'Break time')],
      actions: [h('button', { class: 'btn-big', onclick: () => { openAudible(); } }, 'Listen'),
        h('button', { class: 'btn-big', onclick: () => { run.lastBreak = Date.now(); next(); } }, 'Back to quest')] }));
    say(text);
  },

  recap() {
    const s = S.get();
    const doneToday = s.log.filter(e => e.date === S.today() && e.kind === 'quest' && (e.outcome === 'done' || e.outcome === 'tried'));
    const choresToday = Object.keys(s.choreTicks[S.today()] || {}).filter(id => (s.chores.find(c => c.id === id) || {}).kidId === 'her').length;
    const wins = [...new Set(doneToday.map(e => e.cover || e.title))];
    const text = wins.length || choresToday
      ? `Good day. Here is what you did. ${wins.map(w => w + '.').join(' ')} ${choresToday ? `And ${choresToday} chore${choresToday > 1 ? 's' : ''}.` : ''} I'm proud of you.`
      : 'Every day counts, even quiet ones. I\'m proud of you.';
    mount(frame({ top: 'My day', onHome: stopAsk, speakText: text,
      body: [girlsFace('lg', true), h('div', { class: 'wins' }, wins.length ? wins.map(w => h('div', { class: 'win' }, '✓ ' + w)) : null),
        choresToday ? h('div', { class: 'win' }, `✓ ${choresToday} chore${choresToday > 1 ? 's' : ''}`) : null],
      actions: h('button', { class: 'btn-big', onclick: next }, 'Story time') }));
    say(text);
  },

  showFamily() {
    const s = S.get();
    const since = new Date(); since.setDate(since.getDate() - 6);
    const wk = s.log.filter(e => e.kind === 'quest' && (e.outcome === 'done' || e.outcome === 'tried') && e.date >= S.today(since));
    const text = `It's show the family night. This week you did ${wk.length} quest${wk.length === 1 ? '' : 's'}. Show everyone your finds.`;
    mount(frame({ top: 'Show the family', onHome: stopAsk, speakText: text,
      body: [h('div', { class: 'big-word' }, 'Show the family'), h('div', { class: 'row gap wrap center' }, s.adv.crew.slice(-6).map(c => pic(c.pic, 130, { color: c.color })), s.adv.art.slice(-2).map(a => h('img', { class: 'art', src: a, alt: 'Art she made' })))],
      actions: h('button', { class: 'btn-big', onclick: next }, 'Next') }));
    say(text);
  },

  story() {
    const b = S.get().book;
    const text = b.title ? `Story time. Tonight it's ${b.title}${b.chapter ? ', ' + b.chapter : ''}. Tap Listen, then come back and tap I listened.` : 'Story time. Tap Listen, then come back and tap I listened.';
    mount(frame({ top: 'Story', onHome: stopAsk, speakText: text,
      body: [girlsFace('lg'), h('div', { class: 'big-word' }, b.title || 'Story time'), b.chapter ? h('div', { class: 'mid-word' }, b.chapter) : null,
        h('div', { class: 'muted small' }, 'Grown-up: set the Audible sleep timer')],
      actions: [h('button', { class: 'btn-big', onclick: openAudible }, 'Listen'),
        h('button', { class: 'btn-big', onclick: () => {
          S.update(() => { S.day().audible = { at: new Date().toISOString(), title: b.title, chapter: b.chapter }; });
          S.addLog({ kind: 'story', title: b.title, chapter: b.chapter, touchpoint: 'evening' });
          say('Sleep well. I\'ll ask you about it in the morning.'); next();
        } }, '✓ I listened')] }));
    say(text);
  },
};

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

export function openAudible() {
  // Audible doesn't allow other apps to control playback, so we open it and she taps back.
  const t = Date.now();
  location.href = 'audible://';
  setTimeout(() => { if (Date.now() - t < 1800 && document.visibilityState === 'visible') toast('If Audible didn\'t open, open it from the home screen.'); }, 1500);
}

// ---------- ask: her idea first ----------
// alone: used outside a quest, so there is no quest to stop
export const MIC = '<svg viewBox="0 0 24 24" width="92" height="92" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><rect x="9" y="2.5" width="6" height="11" rx="3" fill="#fff"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
export function askScreen({ title, prompt, show, icon: glyph, ideas, onAnswer, onSkip, alone }) {
  const st = S.get().settings;
  let ctl = null, text = '', audio = null, method = null, empties = 0;
  const live = h('div', { class: 'live' });
  const mic = h('button', { class: 'mic', 'aria-label': 'Tap and talk', html: MIC });
  const hint = h('div', { class: 'mid-word' }, 'Tap and talk');
  const extra = h('div', { class: 'ask-extra' });
  const doneRow = h('div', { class: 'kid-actions hidden' });

  const stopListening = () => { if (ctl) { ctl.stop(); } };
  mic.onclick = () => {
    if (ctl) return stopListening();
    V.stopSpeaking();
    mic.classList.add('listening'); hint.textContent = 'I\'m listening… tap to stop';
    live.textContent = '';
    ctl = V.listen({
      allowRecording: st.saveAudio !== 'never',
      forceRecording: empties >= 1 && st.saveAudio !== 'never',
      onPartial: t => { live.textContent = t; },
      onDone: r => {
        ctl = null; mic.classList.remove('listening');
        method = r.method; text = r.text || ''; audio = r.audio;
        if (r.method === 'recording' && audio) { hint.textContent = 'Saved your voice ✓'; live.textContent = 'Got your voice'; }
        else if (text) { hint.textContent = 'You said:'; live.textContent = text; }
        else if (r.method === 'none') { hint.textContent = 'Tell your helper'; showHelperBox(); }
        else {
          empties++;
          hint.textContent = 'I didn\'t hear that. Tap and try again';
          say('I didn\'t hear that. Tap the microphone and try again.');
          if (empties >= 2 && st.saveAudio === 'never') showHelperBox();
          return;
        }
        doneRow.classList.remove('hidden');
        say(text ? 'Got it.' : 'Thanks.');
      },
    });
  };

  function showHelperBox() {
    const ta = h('textarea', { class: 'helper-box', rows: 2, placeholder: 'Helper: type or dictate what she said' });
    ta.oninput = () => { text = ta.value; };
    extra.replaceChildren(ta);
  }

  doneRow.append(
    h('button', { class: 'btn-big', onclick: async () => {
      let audioId = null;
      if (audio) { audioId = S.uid('a'); try { await S.putAudio(audioId, audio); } catch (e) { audioId = null; } }
      onAnswer({ text: text.trim(), audioId, method });
    } }, "✓ That's it"),
    h('button', { class: 'btn-big secondary', onclick: () => { doneRow.classList.add('hidden'); live.textContent = ''; hint.textContent = 'Tap and talk'; text = ''; audio = null; mic.click(); } }, '↺ Again'));

  // Her idea first: no options until she's had time to think.
  setTimeout(() => {
    if (!document.body.contains(extra) || !doneRow.classList.contains('hidden')) return;
    const items = [];
    if (ideas && ideas.length) items.push(h('button', { class: 'btn-small', onclick: () => {
      extra.replaceChildren(...ideas.map(i => h('button', { class: 'idea', onclick: () => { stopListening(); onAnswer({ text: i, chosenIdea: true, method: 'tap' }); } }, i)));
      say('Here are some ideas. ' + ideas.join('. '));
    } }, 'Ideas'));
    items.push(h('button', { class: 'btn-small', onclick: () => { stopListening(); onSkip(); } }, 'Skip'));
    extra.replaceChildren(...items);
  }, st.thinkSeconds * 1000);

  mount(frame({ top: title, onHome: alone ? null : () => { stopListening(); stopAsk(); }, speakText: prompt,
    body: [run && !alone ? progress() : null, pic(glyph || 'idea', 120), h('div', { class: 'big-word' }, show), hint, mic, live, extra],
    actions: doneRow }));
  say(prompt);
}

function celebrate(q, star) {
  growWorld(star);
  const text = star ? 'That took guts.' : pick(['Quest complete.', 'You did it yourself.']);
  FX.play('open');
  mount(frame({ top: '', speakText: text,
    body: [h('div', { class: 'pair celebrate' }, girlsFace('lg'), icon(q.icon, 230)), h('div', { class: 'big-word' }, star ? 'You tried' : 'Quest done')],
    actions: h('button', { class: 'btn-big', onclick: next }, 'Next') }));
  say(text);
}

// ---------- end of session ----------
function finish(stopped) {
  V.stopSpeaking();
  if (!stopped) keepPlace(true);
  const cur = run.screens[run.i];
  if (stopped && cur && cur.quest) { const r = result(cur.quest); if (!r.outcome) r.outcome = 'partial'; }
  for (const r of run.results.values()) if (!r.outcome) r.outcome = r.steps ? 'partial' : 'skipped';
  // drop quests she never reached
  for (const [id, r] of run.results) if (r.outcome === 'skipped' && r.steps === 0 && r.answers.length === 0 && !stopped) run.results.delete(id);
  const wrap = () => (run.results.size || run.recall.length ? adultLog() : closeSession());
  if (run.before) return run.before(wrap);
  wrap();
}

function closeSession() {
  if (run.extra) { const { after } = run; run = null; return after(); }
  S.update(() => { const d = S.day(); d.sessions[run.tp] = new Date().toISOString(); });
  const text = run.tp === 'evening' ? 'Goodnight.' : 'All done. See you soon.';
  mount(frame({ top: '', speakText: text, body: [girlsFace('lg', true), h('div', { class: 'big-word' }, run.tp === 'evening' ? 'Goodnight' : 'All done')],
    actions: h('button', { class: 'btn-big', onclick: () => home() }, 'Home') }));
  say(text);
  if (run.after) run.after();
  run = null;
}

// 2-tap grown-up log. Help level per quest is the core evidence in the report.
function adultLog() {
  A.leave(); FX.music(false); Stage.show(false);
  say('Pass me to your helper, please.');
  const tp = TOUCHPOINTS.find(t => t.id === run.tp);
  const answers = { help: {}, recall: {}, asked: null, by: tp.by, note: '' };
  const rows = [];
  const chips = (opts, key, sub) => {
    const wrap = h('div', { class: 'chips' });
    opts.forEach(o => wrap.append(h('button', { class: 'chip', 'data-v': o.id, onclick: ev => {
      if (sub !== undefined) answers[key][sub] = o.id; else answers[key] = o.id;
      wrap.querySelectorAll('.chip').forEach(c => c.classList.toggle('sel', c === ev.currentTarget));
    } }, o.label)));
    return wrap;
  };
  for (const r of run.results.values()) {
    rows.push(h('div', { class: 'log-row' }, h('div', { class: 'log-q' }, r.quest.title, h('span', { class: 'muted small' }, ` · ${r.outcome}${r.stretch ? ' (stretch)' : ''}`)),
      h('div', { class: 'muted small' }, 'How much help from a person?'), chips(HELP, 'help', r.quest.id)));
  }
  const said = L.unrated().filter(e => e.date === S.today()), topicRate = {}; // what she said about the topic
  said.forEach(e => { const c = h('div', { class: 'chips' }); [['yes', 'Remembered'], ['hint', 'With a hint'], ['no', 'Not yet']].forEach(([v, l]) => c.append(h('button', { class: 'chip', onclick: ev => { topicRate[e.id] = v; c.querySelectorAll('.chip').forEach(b => b.classList.toggle('sel', b === ev.currentTarget)); } }, l))); rows.push(h('div', { class: 'log-row' }, h('div', { class: 'log-q' }, 'Topic: ', e.question), e.answers[0].text ? h('div', { class: 'said' }, '“' + e.answers[0].text + '”') : h('div', { class: 'muted small' }, 'Voice saved'), c)); });
  answers.topic = topicRate;
  run.recall.forEach((rc, i) => rows.push(h('div', { class: 'log-row' }, h('div', { class: 'log-q' }, '📖 Recall: ', rc.question),
    rc.text ? h('div', { class: 'said' }, '“' + rc.text + '”') : rc.audioId ? h('div', { class: 'muted small' }, 'Voice saved') : h('div', { class: 'muted small' }, 'No answer'),
    chips([{ id: 'yes', label: 'Remembered' }, { id: 'hint', label: 'With a hint' }, { id: 'no', label: 'Not yet' }], 'recall', i))));

  const note = h('textarea', { class: 'note', rows: 2, placeholder: 'Optional note (tap the mic on the keyboard to dictate)' });
  mount(h('main', { class: 'adult' },
    h('h1', {}, 'Grown-up check'), h('p', { class: 'muted' }, 'One tap per row. Under a minute.'),
    rows,
    h('div', { class: 'log-row' }, h('div', { class: 'log-q' }, 'Did she ask to start?'), chips([{ id: 'yes', label: 'Yes, she asked' }, { id: 'no', label: 'We prompted' }], 'asked')),
    h('div', { class: 'log-row' }, h('div', { class: 'log-q' }, 'Who ran it?'), (() => { const c = chips([{ id: 'sw', label: 'Support worker' }, { id: 'parent', label: 'Mum or Dad' }, { id: 'ot', label: 'OT' }, { id: 'ep', label: 'Exercise phys' }, { id: 'physio', label: 'Play physio' }, { id: 'psych', label: 'Psychology' }, { id: 'music', label: 'Music therapy' }], 'by'); c.querySelector(`[data-v="${answers.by}"]`)?.classList.add('sel'); return c; })()),
    note,
    h('div', { class: 'row gap' },
      h('button', { class: 'btn primary', onclick: () => { answers.note = note.value.trim(); saveLog(answers); } }, 'Save'),
      h('button', { class: 'btn', onclick: () => saveLog({ ...answers, note: note.value.trim(), skippedLog: true }) }, 'Skip'))));
}

function saveLog(a) {
  const missing = [...run.results.keys()].filter(id => !a.help[id]).length + run.recall.filter((rc, i) => !rc.skipped && !a.recall[i]).length;
  if (missing && !a.skippedLog) { toast(`Tap a help level for ${missing} more row${missing > 1 ? 's' : ''}, or tap Skip.`); return; }
  for (const [id, v] of Object.entries(a.topic || {})) L.rate(S.get().log.find(e => e.id === id), v);
  for (const r of run.results.values()) {
    const q = r.quest, entry = { kind: 'quest', questId: q.id, title: q.title, cover: q.cover, goalId: q.goalId, supportId: q.supportId, track: q.track, touchpoint: run.tp,
      deliveredBy: a.by, help: a.help[q.id] || null, outcome: r.outcome, stretch: r.stretch, askedToStart: a.asked,
      answers: r.answers.map(x => ({ prompt: x.prompt, text: x.text, audioId: x.audioId || null, chosenIdea: !!x.chosenIdea })), buddyHints: r.hints, nextAsked: r.nextAsked || 0, nextOwn: r.nextOwn || 0, level: Lv.set('quest').l, stepsDone: r.steps, stepsSkipped: r.skipped, note: a.note };
    const old = run.logId && S.get().log.find(e => e.id === run.logId); // finishing a quest she stopped earlier today updates that entry
    if (old) S.update(() => Object.assign(old, entry, { help: entry.help || old.help, note: [old.note, a.note].filter(Boolean).join(' ') || '', edited: new Date().toISOString() }));
    const saved = old || S.addLog(entry); if (run.adventure) S.update(() => { const d = S.day(); if (d.q) Object.assign(d.q, { logId: saved.id, done: r.outcome === 'done' || r.outcome === 'tried' }); });
  }
  run.recall.forEach((rc, i) => S.addLog({ kind: 'recall', goalId: rc.goalId, touchpoint: run.tp, title: S.get().book.title, question: rc.question,
    answers: [{ text: rc.text || '', audioId: rc.audioId || null }], recall: a.recall[i] || null, outcome: rc.skipped ? 'skipped' : 'done', deliveredBy: a.by, askedToStart: a.asked }));
  closeSession();
}
