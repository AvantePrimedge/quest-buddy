// Her side of the app: audio-first, one action per screen, big targets.
import * as S from './store.js';
import * as V from './voice.js';
import * as P from './planner.js';
import { h, mount, toast } from './ui.js';
import { ENERGY, HELP, TOUCHPOINTS, WORLD_ITEMS, TRACKS } from './content.js';

const buddy = () => S.get().settings.buddy;
const nick = () => S.get().settings.nickname;

function say(text) { return V.speak(text); }

function buddyFace(size = 'lg', talking = false) {
  return h('div', { class: `buddy ${size}${talking ? ' talking' : ''}`, 'aria-hidden': 'true' }, buddy().face || '🙂');
}

function againBtn(text) {
  return h('button', { class: 'again', 'aria-label': 'Say it again', onclick: () => say(text) }, '🔊');
}

function frame({ top, body, actions, onHome, speakText }) {
  return h('main', { class: 'kid' },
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
  const b = buddy();
  mount(h('main', { class: 'kid splash', onclick: () => { unlocked = true; V.unlock(); next(true); } },
    buddyFace('xl'),
    h('div', { class: 'big-word' }, 'Tap me!'),
    b.placeholder ? h('div', { class: 'muted small' }, 'Placeholder buddy until she designs hers') : null));
}

const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// ---------- first launch: a grown-up sets it up before she sees it ----------
function welcome() {
  mount(h('main', { class: 'adult gate' },
    h('div', { class: 'home-buddy' }, buddyFace('md')),
    h('h1', {}, 'Welcome to Quest Buddy'),
    !standalone() ? h('div', { class: 'card' },
      h('h2', {}, 'Step 1: add it to the Home Screen first'),
      h('p', {}, 'On the iPad, tap the Share button in Safari, then "Add to Home Screen". Open Quest Buddy from the new icon and set it up there.'),
      h('p', { class: 'muted small' }, 'Why: on iPad the Home Screen app keeps its own data, separate from Safari. Anything you set up here in Safari won\'t carry across, and Safari may clear it after a week without use.')) : null,
    h('p', {}, 'A grown-up sets this up first: choose a parent PIN, approve her first quests, and test the voice and microphone. It takes about 10 minutes.'),
    h('p', { class: 'muted small' }, 'Everything stays on this iPad. Nothing is sent anywhere unless you export it.'),
    h('a', { class: 'btn primary', href: '#/parent' }, 'Start setup')));
}

// ---------- home ----------
export function home() {
  if (!S.get().settings.pinHash) return welcome();
  splash(first => {
    const d = S.day();
    if (!d.energy) return checkin(first);
    renderHome(first);
  });
}

function checkin(first) {
  const text = `Hi${nick() ? ' ' + nick() : ''}! How is your energy today?`;
  mount(frame({
    top: buddy().name, speakText: text,
    body: [buddyFace('lg'), h('div', { class: 'big-word' }, 'My energy?')],
    actions: h('div', { class: 'energy-row' }, ENERGY.map(e =>
      h('button', { class: `energy e-${e.id}`, onclick: () => pickEnergy(e) },
        h('span', { class: 'face' }, e.face), h('span', {}, e.label)))),
  }));
  if (first !== false) say(text);
}

function pickEnergy(e) {
  S.update(s => { S.day().energy = e.id; S.day().energyAt = new Date().toISOString(); });
  S.addLog({ kind: 'checkin', value: e.id });
  const reply = { good: 'Great! A full quest day, with a stretch quest!', ok: 'Okay! A full quest day.', low: 'Thanks for telling me. Let\'s keep today light.' }[e.id];
  say(reply);
  renderHome(false);
}

function renderHome(first) {
  const d = S.day();
  const sug = P.suggestedTouchpoint();
  const tps = TOUCHPOINTS.filter(t => t.id !== 'big' || P.isBigDay());
  const e = ENERGY.find(x => x.id === d.energy);
  const greet = `Hi${nick() ? ' ' + nick() : ''}! Tap ${TOUCHPOINTS.find(t => t.id === sug).name} to start.`;
  mount(h('main', { class: 'kid' },
    h('div', { class: 'kid-top' },
      h('button', { class: 'energy-chip', 'aria-label': 'Change energy', onclick: () => checkin(true) }, e ? e.face : '❔'),
      h('div', { class: 'kid-top-title' }, buddy().name),
      againBtn(greet)),
    h('div', { class: 'home-buddy' }, buddyFace('md')),
    h('div', { class: 'tiles' },
      tps.map(t => {
        const done = P.sessionDone(t.id);
        return h('button', { class: `tile${t.id === sug ? ' suggested' : ''}${done ? ' done' : ''}`, onclick: () => play(t.id) },
          h('span', { class: 'tile-icon' }, t.icon), h('span', { class: 'tile-label' }, t.name), done ? h('span', { class: 'tick' }, '✓') : null);
      }),
      h('button', { class: 'tile', onclick: () => chores() }, h('span', { class: 'tile-icon' }, '🧹'), h('span', { class: 'tile-label' }, 'Chores')),
      h('button', { class: 'tile', onclick: () => world() }, h('span', { class: 'tile-icon' }, '🌍'), h('span', { class: 'tile-label' }, 'My world'))),
    h('button', { class: 'grownup', 'aria-label': 'Grown-ups: press and hold', ...holdHandlers(() => { location.hash = '#/parent'; }) }, '🔒 Hold')));
  if (first) say(greet);
}

function holdHandlers(fn) {
  let t;
  const start = e => { e.preventDefault(); t = setTimeout(fn, 1200); };
  const end = () => clearTimeout(t);
  return { onpointerdown: start, onpointerup: end, onpointerleave: end, onpointercancel: end };
}

// ---------- chores (same family roster, delivered by buddy) ----------
export function chores() {
  const s = S.get();
  const mine = s.chores.filter(c => c.kidId === 'her');
  const ticks = s.choreTicks[S.today()] || {};
  const left = mine.filter(c => !ticks[c.id]);
  const text = mine.length ? (left.length ? `You have ${left.length} chore${left.length > 1 ? 's' : ''} left. ` + left.map(c => c.title).join('. ') : 'All your chores are done! Brilliant.') : 'No chores set yet.';
  mount(frame({
    top: 'My chores', onHome: () => home(), speakText: text,
    body: h('div', { class: 'chore-list' }, mine.map(c => h('button', {
      class: `chore${ticks[c.id] ? ' ticked' : ''}`,
      onclick: () => { tickChore(c, !ticks[c.id]); chores(); if (!ticks[c.id]) say('Ticked! ' + c.title); }
    }, h('span', { class: 'chore-icon' }, c.icon || '✅'), h('span', { class: 'chore-title' }, c.title), h('span', { class: 'box' }, ticks[c.id] ? '✓' : '')))),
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

// ---------- my world ----------
export function world() {
  const items = S.get().world;
  const text = items.length ? `Your world has ${items.length} thing${items.length > 1 ? 's' : ''} in it!` : 'Your world is waiting. Finish a quest to grow it.';
  mount(frame({
    top: 'My world', onHome: () => home(), speakText: text,
    body: [buddyFace('md'), h('div', { class: 'world' }, items.length ? items.map(i => h('span', { class: `w-item${i.star ? ' star' : ''}` }, i.e)) : h('div', { class: 'big-word' }, '🌱'))],
  }));
  say(text);
}

function growWorld(star) {
  const s = S.get();
  const e = star ? '⭐' : WORLD_ITEMS[s.world.length % (WORLD_ITEMS.length - 1)];
  S.update(st => st.world.push({ e, star: !!star, date: S.today() }));
  return e;
}

// ---------- session player ----------
let run = null;

export function play(tp) {
  const d = S.day();
  if (!d.energy) return checkin(true);
  const { screens, meta } = P.build(tp);
  run = { tp, screens, i: 0, meta, results: new Map(), recall: [], start: Date.now(), lastBreak: Date.now(), askedToStart: null };
  if (!screens.length || (tp !== 'evening' && !meta.quests.length && !meta.recall && !screens.some(x => x.type === 'chore'))) {
    const text = 'No quests are ready yet. Ask a grown-up to set them up.';
    mount(frame({ top: TOUCHPOINTS.find(t => t.id === tp).name, onHome: () => home(), speakText: text, body: [buddyFace('lg'), h('div', { class: 'big-word' }, 'Not ready yet')] }));
    return say(text);
  }
  show();
}

function result(q) {
  if (!run.results.has(q.id)) run.results.set(q.id, { quest: q, outcome: null, answers: [], skipped: 0, steps: 0, stretch: false });
  return run.results.get(q.id);
}

function next() {
  V.stopSpeaking();
  run.i++;
  const mins = (Date.now() - run.lastBreak) / 60000;
  if (run.i < run.screens.length && mins >= S.get().settings.breakMinutes && run.screens[run.i].type !== 'break') {
    run.screens.splice(run.i, 0, { type: 'break' });
  }
  show();
}

function show() {
  if (run.i >= run.screens.length) return finish();
  const sc = run.screens[run.i];
  const fn = SCREENS[sc.type];
  fn(sc);
}

function stopAsk() {
  V.stopSpeaking();
  const text = 'Stop for now? That\'s okay.';
  mount(frame({
    top: 'Stop?', speakText: text,
    body: [buddyFace('lg'), h('div', { class: 'big-word' }, 'Stop for now?')],
    actions: [h('button', { class: 'btn-big', onclick: () => show() }, '▶ Keep going'),
      h('button', { class: 'btn-big secondary', onclick: () => finish(true) }, '⏹ Stop')],
  }));
  say(text);
}

const progress = () => h('div', { class: 'dots' }, run.screens.map((_, j) => h('span', { class: j < run.i ? 'on' : j === run.i ? 'cur' : '' })));

const SCREENS = {
  intro(sc) {
    const q = sc.quest;
    const text = q.intro || q.title;
    mount(frame({
      top: q.title, onHome: stopAsk, speakText: text,
      body: [progress(), buddyFace('lg', true), h('div', { class: 'quest-icon' }, q.icon || '⭐'), h('div', { class: 'big-word' }, q.title),
        sc.stretch ? h('div', { class: 'badge-stretch' }, '⭐ Stretch: trying wins') : null,
        q.safety === 'adult-kitchen' ? h('div', { class: 'badge-safety' }, '👩‍🍳 Grown-up with me') : null],
      actions: h('button', { class: 'btn-big', onclick: () => { result(q).stretch = sc.stretch; next(); } }, "Let's go ▶"),
    }));
    say(text);
  },

  step(sc) {
    const st = sc.step;
    const r = result(sc.quest);
    mount(frame({
      top: sc.quest.title, onHome: stopAsk, speakText: st.say,
      body: [progress(), h('div', { class: 'step-icon' }, st.icon || '👉'), h('div', { class: 'big-word' }, st.show)],
      actions: [h('button', { class: 'btn-big', onclick: () => { r.steps++; say(pick(['Nice!', 'Great job!', 'You did it!', 'Awesome!'])); next(); } }, '✓ Done'),
        h('button', { class: 'btn-small', onclick: () => { r.skipped++; next(); } }, 'Skip')],
    }));
    say(st.say);
  },

  ask(sc) { askScreen({ title: sc.quest.title, prompt: sc.step.say, show: sc.step.show, icon: sc.step.icon, ideas: sc.step.ideas,
    onAnswer: a => { const r = result(sc.quest); r.steps++; r.answers.push({ prompt: sc.step.show, ...a }); next(); },
    onSkip: () => { result(sc.quest).skipped++; next(); } }); },

  recall(sc) {
    const b = S.get().book;
    askScreen({ title: b.title || 'Last night\'s story', prompt: (sc.i === 0 ? 'Remember last night\'s story? ' : '') + sc.question, show: sc.i === 0 ? 'Remember the story?' : 'One more!', icon: '📖',
      onAnswer: a => { run.recall.push({ question: sc.question, goalId: sc.goalId, ...a }); next(); },
      onSkip: () => { run.recall.push({ question: sc.question, goalId: sc.goalId, text: '', skipped: true }); next(); } });
  },

  questDone(sc) {
    const q = sc.quest; const r = result(q);
    if (sc.stretch) {
      const text = 'Stretch quest! Did you do it, or did you try? Trying is the win!';
      mount(frame({ top: q.title, speakText: text,
        body: [buddyFace('lg', true), h('div', { class: 'big-word' }, 'You tried it!')],
        actions: [h('button', { class: 'btn-big', onclick: () => { r.outcome = 'done'; celebrate(q, true); } }, '🏆 I did it'),
          h('button', { class: 'btn-big', onclick: () => { r.outcome = 'tried'; celebrate(q, true); } }, '⭐ I tried')] }));
      return say(text);
    }
    r.outcome = r.steps === 0 ? 'partial' : 'done';
    celebrate(q, false);
  },

  stretchOffer(sc) {
    const text = 'Want to try a stretch quest? ' + sc.quest.title + '. Trying is the win.';
    mount(frame({ top: 'Stretch?', onHome: stopAsk, speakText: text,
      body: [buddyFace('lg'), h('div', { class: 'quest-icon' }, sc.quest.icon || '⭐'), h('div', { class: 'big-word' }, 'Try a stretch?')],
      actions: [h('button', { class: 'btn-big', onclick: () => { run.screens.splice(run.i + 1, 0, ...sc.then); next(); } }, '⭐ Yes!'),
        h('button', { class: 'btn-big secondary', onclick: () => { run.meta.quests = run.meta.quests.filter(x => x !== sc.quest); next(); } }, 'Not today')] }));
    say(text);
  },

  chore(sc) {
    const c = sc.chore; const text = 'Chore time. ' + c.title;
    mount(frame({ top: 'Chore', onHome: stopAsk, speakText: text,
      body: [progress(), h('div', { class: 'step-icon' }, c.icon || '🧹'), h('div', { class: 'big-word' }, c.title)],
      actions: [h('button', { class: 'btn-big', onclick: () => { tickChore(c, true); say('Ticked!'); next(); } }, '✓ Done'),
        h('button', { class: 'btn-small', onclick: () => next() }, 'Later')] }));
    say(text);
  },

  break() {
    const text = 'Break time! Have a rest or listen to your story for a bit.';
    S.addLog({ kind: 'break', touchpoint: run.tp });
    mount(frame({ top: 'Break', speakText: text,
      body: [buddyFace('lg'), h('div', { class: 'big-word' }, 'Break time')],
      actions: [h('button', { class: 'btn-big', onclick: () => { openAudible(); } }, '🎧 Listen'),
        h('button', { class: 'btn-big', onclick: () => { run.lastBreak = Date.now(); next(); } }, '▶ Back to quest')] }));
    say(text);
  },

  recap() {
    const s = S.get();
    const doneToday = s.log.filter(e => e.date === S.today() && e.kind === 'quest' && (e.outcome === 'done' || e.outcome === 'tried'));
    const choresToday = Object.keys(s.choreTicks[S.today()] || {}).filter(id => (s.chores.find(c => c.id === id) || {}).kidId === 'her').length;
    const wins = [...new Set(doneToday.map(e => e.title))];
    const text = wins.length || choresToday
      ? `What a day! You did ${wins.join(', ')}${wins.length && choresToday ? ', and ' : ''}${choresToday ? choresToday + ' chore' + (choresToday > 1 ? 's' : '') : ''}. I'm proud of you.`
      : 'Every day counts, even quiet ones. I\'m proud of you.';
    mount(frame({ top: 'My day', onHome: stopAsk, speakText: text,
      body: [buddyFace('lg', true), h('div', { class: 'wins' }, wins.length ? wins.map(w => h('div', { class: 'win' }, '✓ ' + w)) : h('div', { class: 'big-word' }, '💛')),
        choresToday ? h('div', { class: 'win' }, `🧹 ${choresToday} chore${choresToday > 1 ? 's' : ''}`) : null],
      actions: h('button', { class: 'btn-big', onclick: next }, 'Story time ▶') }));
    say(text);
  },

  showFamily() {
    const s = S.get();
    const since = new Date(); since.setDate(since.getDate() - 6);
    const wk = s.log.filter(e => e.kind === 'quest' && (e.outcome === 'done' || e.outcome === 'tried') && e.date >= S.today(since));
    const text = `It's show the family night! This week you did ${wk.length} quest${wk.length === 1 ? '' : 's'}. Show everyone your world!`;
    mount(frame({ top: 'Show the family', onHome: stopAsk, speakText: text,
      body: [h('div', { class: 'big-word' }, '🎉 Show the family'), h('div', { class: 'world' }, s.world.slice(-24).map(i => h('span', { class: 'w-item' }, i.e)))],
      actions: h('button', { class: 'btn-big', onclick: next }, 'Next ▶') }));
    say(text);
  },

  story() {
    const b = S.get().book;
    const text = b.title ? `Story time. Tonight it's ${b.title}${b.chapter ? ', ' + b.chapter : ''}. Tap Listen, then come back and tap I listened.` : 'Story time. Tap Listen, then come back and tap I listened.';
    mount(frame({ top: 'Story', onHome: stopAsk, speakText: text,
      body: [buddyFace('lg'), h('div', { class: 'big-word' }, b.title || 'Story time'), b.chapter ? h('div', { class: 'mid-word' }, b.chapter) : null,
        h('div', { class: 'muted small' }, 'Grown-up: set the Audible sleep timer')],
      actions: [h('button', { class: 'btn-big', onclick: openAudible }, '🎧 Listen'),
        h('button', { class: 'btn-big', onclick: () => {
          S.update(() => { S.day().audible = { at: new Date().toISOString(), title: b.title, chapter: b.chapter }; });
          S.addLog({ kind: 'story', title: b.title, chapter: b.chapter, touchpoint: 'evening' });
          say('Sweet dreams! I\'ll ask you about it in the morning.'); next();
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
function askScreen({ title, prompt, show, icon, ideas, onAnswer, onSkip }) {
  const st = S.get().settings;
  let ctl = null, text = '', audio = null, method = null, empties = 0;
  const live = h('div', { class: 'live' });
  const mic = h('button', { class: 'mic', 'aria-label': 'Tap and talk' }, '🎤');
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
        if (r.method === 'recording' && audio) { hint.textContent = 'Saved your voice ✓'; live.textContent = '🎙️'; }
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
        say(text ? 'Got it!' : 'Thanks!');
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
    } }, '💡 Ideas'));
    items.push(h('button', { class: 'btn-small', onclick: () => { stopListening(); onSkip(); } }, 'Skip'));
    extra.replaceChildren(...items);
  }, st.thinkSeconds * 1000);

  mount(frame({ top: title, onHome: () => { stopListening(); stopAsk(); }, speakText: prompt,
    body: [run ? progress() : null, h('div', { class: 'step-icon sm' }, icon || '🤔'), h('div', { class: 'big-word' }, show), hint, mic, live, extra],
    actions: doneRow }));
  say(prompt);
}

function celebrate(q, star) {
  const e = growWorld(star);
  const text = star ? 'A star for your world! Trying is brave.' : pick(['Quest complete! Something new grew in your world.', 'You did it! Your world is growing.']);
  mount(frame({ top: q.title, speakText: text,
    body: [h('div', { class: 'celebrate' }, e), h('div', { class: 'big-word' }, star ? 'Star!' : 'Quest done!')],
    actions: h('button', { class: 'btn-big', onclick: next }, 'Next ▶') }));
  say(text);
}

// ---------- end of session ----------
function finish(stopped) {
  V.stopSpeaking();
  const cur = run.screens[run.i];
  if (stopped && cur && cur.quest) { const r = result(cur.quest); if (!r.outcome) r.outcome = 'partial'; }
  for (const r of run.results.values()) if (!r.outcome) r.outcome = r.steps ? 'partial' : 'skipped';
  // drop quests she never reached
  for (const [id, r] of run.results) if (r.outcome === 'skipped' && r.steps === 0 && r.answers.length === 0 && !stopped) run.results.delete(id);
  if (run.results.size || run.recall.length) return adultLog();
  closeSession();
}

function closeSession() {
  S.update(() => { S.day().sessions[run.tp] = new Date().toISOString(); });
  const text = run.tp === 'evening' ? 'Goodnight!' : 'All done! See you soon.';
  mount(frame({ top: buddy().name, speakText: text, body: [buddyFace('lg', true), h('div', { class: 'big-word' }, run.tp === 'evening' ? 'Goodnight 🌙' : 'All done!')],
    actions: h('button', { class: 'btn-big', onclick: () => home() }, '🏠 Home') }));
  say(text);
  run = null;
}

// 2-tap grown-up log. Help level per quest is the core NDIS evidence.
function adultLog() {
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
    rows.push(h('div', { class: 'log-row' }, h('div', { class: 'log-q' }, `${r.quest.icon || ''} ${r.quest.title}`, h('span', { class: 'muted small' }, ` · ${r.outcome}${r.stretch ? ' (stretch)' : ''}`)),
      h('div', { class: 'muted small' }, 'How much help did she need?'), chips(HELP, 'help', r.quest.id)));
  }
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
  for (const r of run.results.values()) {
    const q = r.quest;
    S.addLog({ kind: 'quest', questId: q.id, title: q.title, goalId: q.goalId, supportId: q.supportId, track: q.track, touchpoint: run.tp,
      deliveredBy: a.by, help: a.help[q.id] || null, outcome: r.outcome, stretch: r.stretch, askedToStart: a.asked,
      answers: r.answers.map(x => ({ prompt: x.prompt, text: x.text, audioId: x.audioId || null, chosenIdea: !!x.chosenIdea })), stepsDone: r.steps, stepsSkipped: r.skipped, note: a.note });
  }
  run.recall.forEach((rc, i) => S.addLog({ kind: 'recall', goalId: rc.goalId, touchpoint: run.tp, title: S.get().book.title, question: rc.question,
    answers: [{ text: rc.text || '', audioId: rc.audioId || null }], recall: a.recall[i] || null, outcome: rc.skipped ? 'skipped' : 'done', deliveredBy: a.by, askedToStart: a.asked }));
  closeSession();
}
