// Parent view: the learning plan, usage, writing pages and updates.
import * as S from './store.js';
import * as V from './voice.js';
import * as K from './packs.js';
import * as P from './planner.js';
import * as L from './plan.js';
import * as Sheets from './sheets.js';
import * as Lv from './levels.js';
import * as E from './everyday.js';
import { recorder, forget } from './record.js';
import { pagesFor, share, printPages, markWritten, setWords, levelToday } from './topics.js';
import { h, toast, fmtDate } from './ui.js';
import { preview } from './preview.js';
import { TRACKS, ENERGY, HELP } from './content.js';
import { card, field, select, badge, route } from './parent.js';

const RECALL = [['yes', 'Remembered'], ['hint', 'With a hint'], ['no', 'Not yet']];
const PICTURES = ['happy', 'calm', 'amazed', 'sad', 'scared', 'hands', 'umbrella', 'hat', 'drink', 'cart', 'bag', 'list', 'card', 'coin', 'sunrise', 'moon', 'eye', 'listen', 'speak', 'idea', 'angler', 'manta', 'octopus', 'turtle', 'jelly', 'whale', 'crab', 'fish', 'squid', 'seahorse', 'star', 'ship', 'boat', 'bell', 'storm', 'rain', 'wave', 'bubbles', 'note', 'bread', 'cheese', 'sandwich', 'bowl', 'shirt', 'shoe', 'brush', 'story', 'create', 'more'];
const GAMES = { listen: 'Listen', feed: 'Feed', art: 'Create', reels: 'Story', explore: 'Explore' };
const mins = n => (n < 1 ? (n ? 'under 1 min' : '0 min') : `${Math.round(n)} min`), week = w => 'Week of ' + fmtDate(w);
const said = a => (a.answers[0] || {}).text || 'Voice saved';
let draft = null; // an everyday topic being typed, kept while a parent looks at it as she will
let printing = { topic: null }, range = 14;

function rater(e, sub) { return h('div', { class: 'chips' }, RECALL.map(([v, l]) => h('button', { class: `chip${e.recall === v ? ' sel' : ''}`, onclick: () => { L.rate(e, v); route(sub); } }, l))); }

export const PLAN_VIEWS = {
  // ---------------- LEARNING PLAN ----------------
  plan() {
    const now = L.weekOf(), t = L.topicFor(now), all = L.topics(), w = S.get().plan.weeks, pending = L.unrated(), quest = P.adventureQuest(), past = L.history().filter(x => x.week !== now);
    const opts = [['', 'Auto: next new topic'], ...all.map(x => [x.id, x.name])], pick = wk => select(opts, (w[wk] || {}).id || '', v => { L.setTopic(wk, v); route('plan'); });
    const track = trackOf, tid = S.currentTrack(), skill = S.get().quests.filter(q => q.track === tid && q.touchpoint === 'afternoon' && q.status !== 'archived'), ok = skill.filter(q => q.status === 'approved');
    return [
      card(h('h2', {}, `This week: ${t ? t.name : 'no topic yet'}`), h('p', { class: 'muted' }, 'The voice names the topic at the start of both sittings. The morning gives her one idea. After school it asks her about that idea before saying it again.'),
        t ? L.progress(t).map(p => h('div', { class: 'idea-row' }, h('div', {}, h('b', {}, p.idea.show), h('div', { class: 'muted small' }, p.idea.say)), h('div', {}, badge(p.heardOn.length ? 'Heard ' + fmtDate(p.heardOn.at(-1)) : 'To come', p.heardOn.length ? 'good' : '')),
          p.answers.map(a => h('div', { class: 'said' }, `${fmtDate(a.date)}: “${said(a)}” `, badge(a.recall ? RECALL.find(r => r[0] === a.recall)[1] : 'Not rated'))))) : null,
        field('Change this week\'s topic', pick(now)),
        h('div', { class: 'row gap wrap' }, t ? h('a', { class: 'btn', href: `#/parent/topic/${t.id}` }, 'Edit this topic') : null, t && t.sheets ? h('a', { class: 'btn', href: '#/parent/print' }, 'Print writing pages') : null, h('a', { class: 'btn', href: '#/parent/topic/new' }, '+ New topic')),
        h('p', { class: 'small' }, h('b', {}, 'Today\'s quest: '), quest ? quest.title : 'none approved')),
      card(h('h2', {}, `Life skill this week: ${track(now)}`), h('p', { class: 'muted' }, 'It sits inside her after-school quest, on every second day. The other days keep practising daily living. The app never announces it as a topic.'),
        ok.length ? h('p', {}, h('b', {}, 'Quests: '), ok.map(q => q.title).join(', ')) : h('p', {}, h('b', {}, 'No approved quest for this skill yet. '), skill.length ? `Waiting for you: ${skill.map(q => q.title).join(', ')}.` : 'Until there is one, every day uses a daily-living quest.'), h('a', { class: 'btn', href: '#/parent/quests' }, 'Open quests')),
      pending.length ? card(h('h2', {}, `Answers to rate (${pending.length})`), pending.slice().reverse().map(e => h('div', { class: 'log-row' }, h('b', {}, e.question), h('div', { class: 'said' }, said(e)), rater(e, 'plan')))) : null,
      card(h('h2', {}, 'Coming up'), [1, 2, 3, 4].map(n => { const wk = L.addDays(now, n * 7), x = L.topicFor(wk); return h('div', { class: 'idea-row' }, h('div', {}, h('b', {}, week(wk)), h('div', { class: 'muted small' }, `${x ? x.name : 'No topic'} · Life skill: ${track(wk)}`)), pick(wk)); }),
        all.filter(x => !Object.values(w).some(y => y.id === x.id)).length ? null : h('p', { class: 'gap' }, 'After these, topics she has had come back, longest ago first. Approve another pack under Worlds, or write your own, to keep them new.')),
      K.waiting().filter(p => p.topic).length ? card(h('h2', {}, 'Waiting for you'), K.waiting().filter(p => p.topic).map(p => h('p', {}, p.topic.name)), h('a', { class: 'btn primary', href: '#/parent/worlds' }, 'Review under Worlds')) : null,
      past.length ? card(h('h2', {}, 'Topics so far'), past.map(x => { const a = L.answers(x.topic.id); return h('div', { class: 'idea-row' }, h('div', {}, h('b', {}, x.topic.name), h('div', { class: 'muted small' }, `${week(x.week)} · ${L.progress(x.topic).filter(p => p.heardOn.length).length} of ${x.topic.ideas.length} ideas heard · ${a.length} answers, ${a.filter(e => e.recall === 'yes').length} remembered · ${L.written(x.topic.id).length} writing pages`))); })) : null,
    ];
  },

  topic(id) {
    const isNew = id === 'new', src = isNew ? null : L.topicById(id); if (!isNew && !src) return card(h('p', {}, 'Topic not found.'));
    const t = src ? JSON.parse(JSON.stringify(src)) : { id: S.uid('t'), name: '', pic: 'more', world: 'underwater', ideas: [{}, {}, {}, {}, {}].map((_, i) => ({ id: 'i' + (i + 1), show: '', pic: 'more', say: '', ask: '' })), sheets: { tell: '', pictures: [] } };
    t.sheets = t.sheets || { tell: '', pictures: [] };
    const inp = (o, k, attrs = {}) => h('input', { value: o[k] || '', oninput: e => { o[k] = e.target.value; }, ...attrs }), pics = (o, k = 'pic') => select(PICTURES.concat(PICTURES.includes(o[k]) ? [] : [o[k]]).map(x => [x, x]), o[k], v => { o[k] = v; });
    return [
      card(h('div', { class: 'row between' }, h('h2', {}, isNew ? 'New topic' : 'Edit topic'), h('a', { class: 'btn', href: '#/parent/plan' }, 'Cancel')),
        field('Topic name', inp(t, 'name', { maxlength: 24 })), field('Picture', pics(t)), field('World', select(K.WORLDS.map(w => [w.id, w.name]), t.world, v => { t.world = v; })),
        h('p', { class: 'muted small' }, 'Lines you write or change are spoken by the iPad voice, unless you record them here in yours.')),
      t.ideas.map((x, i) => card(h('h3', {}, `Idea ${i + 1}`), field('On screen (max 5 words)', inp(x, 'show', { maxlength: 34 })), field('Picture', pics(x)), (() => { const rec = recorder(() => x.say); return [field('The voice says', h('textarea', { rows: 2, oninput: e => { x.say = e.target.value; rec.refresh(); } }, x.say || '')), rec]; })(), field('Her sister asks after school', inp(x, 'ask')))),
      card(h('h3', {}, 'Writing pages'), field('Open question for "My idea"', inp(t.sheets, 'tell', { placeholder: 'What would you do down there?' })), h('b', {}, 'Name it: picture and word'), [0, 1, 2, 3].map(i => { const p = t.sheets.pictures[i] || (t.sheets.pictures[i] = { pic: 'star', word: '' }); return h('div', { class: 'row gap' }, pics(p), field('', inp(p, 'word', { placeholder: 'word' }))); })),
      card(h('button', { class: 'btn primary', onclick: () => {
        t.name = t.name.trim(); t.ideas = t.ideas.filter(x => (x.say || '').trim()).map(x => ({ ...x, show: (x.show || x.say).trim().split(/\s+/).slice(0, 5).join(' '), ask: (x.ask || '').trim() || 'What do you remember about it?' }));
        if (!t.name) return toast('Give it a name'); if (!t.ideas.length) return toast('Add at least one idea');
        t.sheets.pictures = t.sheets.pictures.filter(p => p.word.trim()); if (t.name !== (src || {}).name) t.intro = `This week's topic is ${t.name}.`;
        S.update(s => { s.plan.topics[t.id] = { ...t, editedAt: new Date().toISOString() }; }); toast('Saved'); location.hash = '#/parent/plan';
      } }, 'Save'), !isNew && S.get().plan.topics[t.id] ? h('button', { class: 'btn', onclick: () => { S.update(s => { if (K.all().some(p => p.topic && p.topic.id === t.id)) delete s.plan.topics[t.id]; else s.plan.topics[t.id].archived = true; }); location.hash = '#/parent/plan'; } }, K.all().some(p => p.topic && p.topic.id === t.id) ? 'Undo my changes' : 'Remove topic') : null),
    ];
  },

  // ---------------- CHALLENGE ----------------
  challenge() {
    const all = d => { Lv.SKILLS.forEach(k => Lv.move(k.id, d)); toast(d > 0 ? 'One step harder everywhere' : 'One step easier everywhere'); route('challenge'); };
    return [
      card(h('h2', {}, 'Challenge'), h('p', { class: 'muted' }, 'Each activity has its own level. It climbs when she does well without help and drops one step when she needs help twice in a row. Help still comes after a few seconds at every level, a miss is never called wrong, and tired days sit one step lower.'),
        h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => all(1) }, 'Everything one step harder'), h('button', { class: 'btn', onclick: () => all(-1) }, 'Everything one step easier'))),
      Lv.SKILLS.map(k => { const x = Lv.set(k.id), top = k.steps.length;
        return card(h('div', { class: 'row between wrap' }, h('h3', {}, k.name), h('div', { class: 'row gap' }, h('button', { class: 'btn', 'aria-label': `${k.name}: easier`, disabled: x.l === 1, onclick: () => { Lv.move(k.id, -1); route('challenge'); } }, '−'), h('b', {}, `Level ${x.l} of ${top}`), h('button', { class: 'btn', 'aria-label': `${k.name}: harder`, disabled: x.l === top, onclick: () => { Lv.move(k.id, 1); route('challenge'); } }, '+'))),
          h('p', {}, h('b', {}, 'Now: '), k.steps[x.l - 1]), x.l < top ? h('p', { class: 'muted small' }, `Next: ${k.steps[x.l]}${x.lock ? '' : ', ' + k.up}`) : h('p', { class: 'muted small' }, 'This is the top step. New packs keep the content fresh.'),
          h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.lock ? true : null, onchange: e => { Lv.save(k.id, { lock: e.target.checked }); route('challenge'); } }), 'Keep it at this level')); }),
    ];
  },

  // ---------------- EVERYDAY ----------------
  everyday(id) {
    const today = S.today(), list = E.all(), src = id && id !== 'new' && list.find(x => x.id === id);
    if (!id) return [
      card(h('div', { class: 'row between' }, h('h2', {}, 'Everyday topics'), h('a', { class: 'btn primary', href: '#/parent/everyday/new' }, '+ Add one')),
        h('p', { class: 'muted' }, 'For something coming up in real life, like a dentist visit or a new teacher. Type a few lines, record them in your voice if you like, and she hears them the next time she opens the app. It all stays on this iPad.'),
        list.length ? list.slice().reverse().map(t => h('div', { class: 'quest-row' }, h('div', { class: 'q-main' }, h('div', { class: 'q-title' }, t.name), h('div', { class: 'muted small' }, `${fmtDate(t.from)}${t.days > 1 ? ` to ${fmtDate(E.last(t))}` : ''} · ${t.lines.length} line${t.lines.length === 1 ? '' : 's'}`), S.get().log.filter(e => e.kind === 'everyday' && e.topicId === t.id && e.answers).map(e => h('div', { class: 'said' }, `${fmtDate(e.date)}: “${said(e)}”`))), h('div', { class: 'q-act' }, E.on().includes(t) ? badge('On today', 'good') : t.from > today ? badge('Coming up') : null, h('a', { class: 'btn', href: `#/parent/everyday/${t.id}` }, 'Edit or repeat')))) : h('p', {}, 'None yet.')),
      requestCard()];
    const t = draft && draft.key === id ? draft.t : src ? JSON.parse(JSON.stringify(src)) : { id: S.uid('e'), name: '', pic: 'happy', lines: [], ask: '', from: today, days: 1 }; draft = null; while (t.lines.length < 4) t.lines.push({ say: '', show: '', pic: '' });
    const recs = [], line = (get, set, label, ph) => { const rec = recorder(get); recs.push(rec); return [field(label, h('textarea', { rows: 2, placeholder: ph, oninput: e => { set(e.target.value); rec.refresh(); } }, get())), rec]; };
    const clean = () => ({ ...t, name: t.name.trim(), ask: V.norm(t.ask || ''), lines: t.lines.filter(l => l.say.trim()).map(l => ({ ...l, say: V.norm(l.say), pic: l.pic || t.pic, show: (l.show || (l.say.trim().split(/\s+/).length > 5 ? t.name : l.say)).trim().split(/\s+/).slice(0, 5).join(' ').replace(/[.,!?]$/, '') })) });
    const keep = () => { const x = clean(); if (!x.name) return toast('Give it a name'); if (!x.lines.length) return toast('Add at least one line'); S.update(s => { const i = s.plan.everyday.findIndex(y => y.id === x.id); if (i < 0) s.plan.everyday.push(x); else s.plan.everyday[i] = x; Object.values(s.days).forEach(d => { if (d.every && x.from >= today) delete d.every[x.id]; }); }); toast('Saved. She hears it the next time she opens the app.'); location.hash = '#/parent/everyday'; };
    return [
      card(h('div', { class: 'row between' }, h('h2', {}, src ? 'Edit everyday topic' : 'New everyday topic'), h('a', { class: 'btn', href: '#/parent/everyday' }, 'Cancel')),
        field('What is it?', h('input', { value: t.name, maxlength: 24, placeholder: 'Visiting the dentist', oninput: e => { t.name = e.target.value; } })), field('Picture', select(PICTURES.map(x => [x, x]), t.pic, v => { t.pic = v; })),
        field('First day', h('input', { type: 'date', value: t.from < today ? today : t.from, min: today, onchange: e => { t.from = e.target.value || today; } })), field('For how long', select([[1, '1 day'], [2, '2 days'], [3, '3 days'], [7, 'A week']], t.days, v => { t.days = +v; }))),
      card(h('h3', {}, 'What the voice says'), h('p', { class: 'muted small' }, 'One short line each. Say what will happen, in order. Use as few as you need.'), t.lines.map((l, i) => [line(() => l.say, v => { l.say = v; }, `Line ${i + 1}`, ['Tomorrow you are going to the dentist.', 'You sit in a big chair that moves.', 'The dentist counts your teeth.', 'You can put your hand up to stop.'][i]), field('Words on screen (optional, 5 at most)', h('input', { value: l.show || '', maxlength: 34, oninput: e => { l.show = e.target.value; } }))])),
      card(h('h3', {}, 'A question at the end (optional)'), line(() => t.ask, v => { t.ask = v; }, 'The voice asks', 'What would you like to ask the dentist?')),
      card(h('div', { class: 'row gap wrap' }, h('button', { class: 'btn primary', onclick: keep }, 'Save'), h('button', { class: 'btn', onclick: () => { const x = clean(); draft = { key: id, t }; x.lines.length ? preview({ everyday: x }) : toast('Add at least one line'); } }, 'See it as she will'),
        src ? h('button', { class: 'btn', onclick: () => { [...src.lines.map(l => l.say), src.ask].forEach(forget); S.update(s => { s.plan.everyday.find(y => y.id === src.id).archived = true; }); location.hash = '#/parent/everyday'; } }, 'Remove') : null), h('p', { class: 'muted small' }, 'Recordings are matched to the exact words, so record after you finish typing. They are not part of the backup file.'))];
  },

  // ---------------- USAGE ----------------
  usage() {
    const to = S.today(), rows = L.usage(L.addDays(to, 1 - range), to), t = L.totals(rows), prev = L.totals(L.usage(L.addDays(to, 1 - 2 * range), L.addDays(to, -range))), en = r => (ENERGY.find(e => e.id === r.energy) || {}).label || '';
    const stat = (v, l, sub) => h('div', { class: 'stat' }, h('b', {}, v), l, sub ? h('div', { class: 'muted small' }, sub) : null), games = Object.entries(t.games).sort((a, b) => b[1] - a[1]);
    return [
      summaryCard(),
      card(h('div', { class: 'row between' }, h('h2', {}, 'Usage'), h('div', { class: 'row gap' }, [7, 14, 28].map(n => h('button', { class: `chip${range === n ? ' sel' : ''}`, onclick: () => { range = n; route('usage'); } }, `${n} days`)))),
        h('div', { class: 'stats' }, stat(`${t.days} of ${range}`, 'days used', `Before that: ${prev.days}`), stat(mins(t.perDay), 'on a day she used it', `${mins(t.minutes)} in total`), stat(t.mornings, 'mornings finished'), stat(t.afternoons, 'after-school sittings finished'), stat(`${t.questsDone} of ${t.quests}`, 'quests completed'), stat(t.asked, 'days she asked to start')),
        h('p', { class: 'muted small' }, 'On weekends and holidays, "after school" means the second sitting. Minutes count only while her side is open and in use. Time doing a quest away from the screen can be missed.')),
      card(h('h2', {}, 'Minutes a day'), bars(rows)),
      card(h('h2', {}, 'What she did'), h('p', {}, h('b', {}, 'Games started: '), games.length ? games.map(([k, n]) => `${GAMES[k] || k} ${n}`).join(', ') : 'none yet'),
        h('p', {}, h('b', {}, 'Day and date: '), t.opened ? `asked on ${t.opened} day${t.opened > 1 ? 's' : ''}. ${[['Day', t.day], ['Date', t.date]].map(([l, x]) => `${l}: said it herself ${x.own}, picked from three ${x.choices}, after a clue ${x.hint}, told ${x.told}, skipped ${x.skipped}.`).join(' ')} The app records this, and it can mishear her.` : 'not asked yet'),
        h('p', {}, h('b', {}, 'Topic questions: '), t.topic.all ? `${t.topic.all} answered. Remembered ${t.topic.yes}, with a hint ${t.topic.hint}, not yet ${t.topic.no}, not rated ${t.topic.unrated}.` : 'none answered yet'), h('p', {}, h('b', {}, 'Writing pages done: '), t.writing)),
      card(h('h2', {}, 'Day by day'), h('div', { class: 'scroll-x' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Day', 'Energy', 'Morning', 'After school', 'Quest', 'Help needed'].map(x => h('th', {}, x)))),
        h('tbody', {}, rows.slice().reverse().filter(r => r.total || r.energy || r.quests.length).map(r => h('tr', {}, [fmtDate(r.date), en(r), mins(r.am), mins(r.pm), r.quests.map(q => q.title).join(', '), r.quests.map(q => (HELP.find(x => x.id === q.help) || {}).label || 'Not logged').join(', ')].map(x => h('td', {}, x)))))))),
    ];
  },

  // ---------------- PRINT ----------------
  print() {
    const s = S.get().plan, all = L.topics().filter(t => t.sheets), t = all.find(x => x.id === printing.topic) || L.topicFor() || all[0]; if (!t) return card(h('p', {}, 'No topic yet.'));
    const set = (k, v) => { S.update(() => { s.writing[k] = v; }); route('print'); }, box = h('div', { class: 'sheets' }, 'Drawing the pages…'); let pages = []; const lv = Sheets.LEVELS.find(l => l.id === Lv.set('writing').l), own = h('div', {});
    Sheets.fonts().then(() => { pages = pagesFor(t); const redraw = () => { pages = pagesFor(t); box.querySelectorAll('canvas').forEach((c, i) => c.replaceWith(pages[i].canvas)); };
      own.replaceChildren(...pages.filter(p => p.speak).map(p => field(`${p.name}: ${p.ask}`, h('textarea', { rows: 2, placeholder: 'She hasn\'t said this one yet. She can say it on her Write page, or type what she tells you.', onchange: e => { setWords(t, p, e.target.value); redraw(); } }, L.wordsOf(p.entry)))));
      box.replaceChildren(...pages.map((p, i) => h('div', { class: 'sheet' }, h('b', {}, p.name), p.canvas, h('div', { class: 'row gap wrap' }, h('button', { class: 'btn sm', onclick: () => printPages([pages[i]]) }, 'Print this one'), h('button', { class: 'btn sm', onclick: () => { markWritten(t, p, { by: 'parent' }); toast('Added to her log'); route('print'); } }, 'She wrote it'))))); });
    const done = L.written(t.id).slice().reverse();
    return [
      card(h('h2', {}, 'Writing pages'), field('Topic', select(all.map(x => [x.id, x.name]), t.id, v => { printing.topic = v; route('print'); })),
        h('span', { class: 'f-label' }, 'How much she writes'), h('div', { class: 'chips' }, Sheets.LEVELS.map(l => h('button', { class: `chip${l.id === lv.id ? ' sel' : ''}`, onclick: () => { Lv.save('writing', { l: l.id }); route('print'); } }, l.name))), h('p', { class: 'muted small' }, lv.about + (levelToday() !== lv.id ? ' Today is a tired day, so these pages are for tracing.' : '')),
        h('h3', {}, 'Her words'), h('p', { class: 'muted small' }, `She says it out loud, then writes it. Check what the iPad heard before you print. Up to ${Sheets.maxWords(levelToday())} words fit on a page.`), own,
        h('span', { class: 'f-label' }, 'Pictures on "Name it"'), h('div', { class: 'chips' }, [2, 3, 4].map(n => h('button', { class: `chip${n === s.writing.count ? ' sel' : ''}`, onclick: () => set('count', n) }, n))),
        field('Count writing toward this goal (optional)', select([['', 'No goal'], ...S.get().goals.filter(g => g.status === 'current' || g.status === 'placeholder').map(g => [g.id, g.text])], s.writing.goalId || '', v => set('goalId', v || null))),
        h('div', { class: 'row gap wrap' }, h('button', { class: 'btn primary', onclick: () => pages.length && printPages(pages) }, 'Print all'), h('button', { class: 'btn', onclick: () => pages.length && share(t, pages) }, 'Share as PDF')),
        h('p', { class: 'muted small' }, 'If Print does nothing on the iPad, tap Share as PDF and choose Print there. Ask her OT which level fits. It moves up after 3 pages she writes on her own or with supervision only, and down after 2 that needed a lot of help, unless you lock it under Challenge.')),
      card(box),
      done.length ? card(h('h2', {}, 'Done on paper'), done.map(e => h('div', { class: 'log-row' }, h('div', {}, h('b', {}, e.title), h('span', { class: 'muted small' }, ` · ${fmtDate(e.date)} · ${(Sheets.LEVELS.find(l => l.id === e.level) || {}).name || ''}`)), h('div', { class: 'chips' }, HELP.map(x => h('button', { class: `chip${e.help === x.id ? ' sel' : ''}`, onclick: () => { if (!e.help) { if (x.score >= 3) Lv.scored('writing', true); else if (x.score < 2) Lv.scored('writing', false); } S.update(() => { e.help = x.id; e.edited = new Date().toISOString(); }); route('print'); } }, x.label)))))) : null,
    ];
  },
};

// Ask the project for a full topic. It opens the share sheet, and nothing is sent until a parent chooses where.
function requestCard() {
  const name = h('input', { maxlength: 40, placeholder: 'Going to the dentist', oninput: () => draw() }), pts = h('textarea', { rows: 3, placeholder: 'What happens, what to say, how to ask for a break', oninput: () => draw() }), out = h('pre', { class: 'summary' }), draw = () => { out.textContent = E.request(name.value, pts.value); };
  const copy = async () => { try { await navigator.clipboard.writeText(out.textContent); toast('Copied. Paste it into the Quest Buddy project.'); } catch (e) { toast('Press and hold the text to copy it'); } }; draw();
  return card(h('h2', {}, 'Ask for a full topic'), h('p', { class: 'muted' }, 'For a topic worth a whole week, with daily ideas, questions, writing pages and the app\'s own voice. Send this text to the Quest Buddy project. It comes back as a pack under Worlds for you to approve.'),
    h('p', { class: 'gap' }, 'Leave out names, places, dates and anything about her health or your family. Full topics are published with the app, and anyone can see them.'), field('Topic', name), field('What it should cover', pts), out,
    h('div', { class: 'row gap wrap' }, h('button', { class: 'btn primary', onclick: async () => { if (!navigator.share) return copy(); try { await navigator.share({ text: out.textContent }); } catch (e) { if (e.name !== 'AbortError') copy(); } } }, 'Send'), h('button', { class: 'btn', onclick: copy }, 'Copy')));
}
export const trackOf = d => (TRACKS.find(x => x.id === S.currentTrack(new Date(d + 'T12:00:00'))) || {}).name;
// ---------------- WEEKLY SUMMARY ----------------
// Sent from the iPad by a parent, through Messages, Mail or anything else in the share sheet. Nothing is sent by itself.
let sumWeek = 0;
export function summaryCard() {
  const wk = L.addDays(L.weekOf(), sumWeek * 7), todo = [K.waiting().length && `Approve new activities: ${K.waiting().map(p => p.title).join(', ')}`, L.unrated().length && `Rate ${L.unrated().length} topic answer${L.unrated().length > 1 ? 's' : ''}`].filter(Boolean);
  const text = L.summary(wk, { help: HELP, track: trackOf(wk), todo: sumWeek ? [] : todo }), copy = async () => { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch (e) { toast('Press and hold the text to copy it'); } };
  const el = card(h('div', { class: 'row between' }, h('h2', {}, 'Weekly summary'), h('div', { class: 'row gap' }, [[0, 'This week'], [-1, 'Last week']].map(([n, l]) => h('button', { class: `chip${sumWeek === n ? ' sel' : ''}`, onclick: () => { sumWeek = n; el.replaceWith(summaryCard()); } }, l)))),
    h('pre', { class: 'summary' }, text), h('div', { class: 'row gap wrap' }, h('button', { class: 'btn primary', onclick: async () => { if (!navigator.share) return copy(); try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') copy(); } } }, 'Send to a phone'), h('button', { class: 'btn', onclick: copy }, 'Copy')),
    h('p', { class: 'muted small' }, 'You choose who gets it. It leaves out her name, her energy and her exact words.'));
  return el;
}

// Stacked minutes per day. Tap or hover a day for its numbers; the table below holds the same data.
function bars(rows) {
  const top = Math.max(10, Math.ceil(Math.max(...rows.map(r => r.total)) / 10) * 10), read = h('p', { class: 'readout', role: 'status' }, 'Tap a day for its numbers.'), pc = n => `${n / top * 100}%`;
  const show = (r, el) => { read.textContent = `${fmtDate(r.date)}: morning ${mins(r.am)}, after school ${mins(r.pm)}`; el.parentNode.querySelectorAll('.bar').forEach(b => b.classList.toggle('sel', b === el)); };
  return h('div', {}, h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'c-am' }), 'Morning'), h('span', {}, h('i', { class: 'c-pm' }), 'After school')),
    h('div', { class: 'bars' }, [0, .5, 1].map(k => h('div', { class: 'grid', style: { bottom: k * 100 + '%' } }, h('span', {}, top * k))),
      rows.map(r => h('button', { class: 'bar', 'aria-label': `${fmtDate(r.date)}: morning ${mins(r.am)}, after school ${mins(r.pm)}`, onclick: e => show(r, e.currentTarget), onpointerenter: e => show(r, e.currentTarget) }, r.pm ? h('i', { class: 'c-pm', style: { height: pc(r.pm) } }) : null, r.am ? h('i', { class: 'c-am' + (r.pm ? '' : ' top'), style: { height: pc(r.am) } }) : null))),
    h('div', { class: 'xs' }, rows.map((r, i) => h('span', {}, rows.length > 14 && i % 4 ? '' : +r.date.slice(8)))), read);
}

// ---------------- UPDATES ----------------
export function updatesCard() {
  const v = h('span', {}, '…'), list = h('div', {}, h('p', { class: 'muted' }, 'Loading…'));
  fetch('sw.js').then(r => r.text()).then(t => { v.textContent = (/qb-v([\d.]+)/.exec(t) || [])[1] || 'unknown'; }).catch(() => { v.textContent = 'unknown (offline)'; });
  fetch('changes.json').then(r => r.json()).then(c => list.replaceChildren(...c.map(x => h('div', { class: 'log-row' }, h('b', {}, x.title), h('span', { class: 'muted small' }, ' · ' + fmtDate(x.date)), h('ul', {}, x.items.map(i => h('li', {}, i))))))).catch(() => list.replaceChildren(h('p', { class: 'muted' }, 'Connect to the internet to see what changed.')));
  return card(h('h2', {}, 'App updates'), h('p', {}, h('b', {}, 'Version: '), v), h('button', { class: 'btn primary', onclick: async () => {
    if (!navigator.onLine) return toast('The iPad is offline'); const before = K.all().length; await K.load();
    const reg = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration(); if (reg) await reg.update().catch(() => {}); const n = K.all().length - before; S.update(s => { s.settings.checkedAt = new Date().toISOString(); });
    if (reg && (reg.installing || reg.waiting)) { toast('New version found. Reloading.'); return setTimeout(() => location.reload(), 1500); } toast(n > 0 ? `${n} new pack${n > 1 ? 's' : ''}` : 'Everything is up to date'); route('worlds');
  } }, 'Check for updates'), S.get().settings.checkedAt ? h('p', { class: 'muted small' }, `Last checked ${fmtDate(S.get().settings.checkedAt)}`) : null, h('details', {}, h('summary', {}, 'What changed'), list));
}
