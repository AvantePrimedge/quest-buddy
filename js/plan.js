// The learning plan: one topic a week, one idea a day, and what the log says about each.
// Everything here works from the saved state and returns plain data. No screens and no drawing, so another
// device could show the same plan and numbers later from a synced copy.
import * as S from './store.js';
import * as K from './packs.js';
import * as Lv from './levels.js';

export const iso = d => S.today(d);
export function weekOf(d = new Date()) { const m = typeof d === 'string' ? new Date(d + 'T12:00:00') : new Date(d); m.setDate(m.getDate() - (m.getDay() + 6) % 7); return iso(m); }
export function addDays(date, n) { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); }

// ---------- topics ----------
// The week's topic is a world. Every world gets its first week before any world gets a second one.
// Topics arrive in approved packs. A parent's edited copy wins, and topics a parent wrote come last.
export function topics() {
  const s = S.get(), own = s.plan.topics, seen = new Set(), visits = {}, place = id => K.WORLDS.findIndex(w => w.id === id);
  const list = K.all().filter(p => p.topic && K.statusOf(p) === 'approved').map(p => { seen.add(p.topic.id); const visit = visits[p.world] = (visits[p.world] || 0) + 1; return { visit, world: p.world, topic: own[p.topic.id] || { ...p.topic, world: p.world } }; })
    .sort((a, b) => a.visit - b.visit || place(a.world) - place(b.world)).map(x => x.topic);
  return [...list, ...Object.values(own).filter(t => !seen.has(t.id) && !t.archived)];
}
export const topicById = id => topics().find(t => t.id === id);

// The topic for a week: the one that was set, or the next one she hasn't had. With nothing new left, the one she had longest ago comes back.
export function topicFor(week = weekOf()) {
  const all = topics(), weeks = S.get().plan.weeks, now = weekOf(); if (!all.length) return null;
  const set = w => weeks[w] && all.find(t => t.id === weeks[w].id); if (week <= now && set(week)) return set(week); if (week < now) return null;
  const past = Object.keys(weeks).filter(w => w < now).sort(), used = new Set(past.map(w => weeks[w].id)); const lastHad = Object.fromEntries(past.map(w => [weeks[w].id, w])), oldest = w => { const t = all.slice().sort((a, b) => ((lastHad[a.id] || '') < (lastHad[b.id] || '') ? -1 : 1))[0]; lastHad[t.id] = w; return t; };
  const later = new Set(Object.keys(weeks).filter(w => w >= now).map(w => weeks[w].id)); // already promised to a week
  for (let w = now; ; w = addDays(w, 7)) { const t = set(w) || all.find(x => !used.has(x.id) && !later.has(x.id)) || oldest(w); if (w >= week) return t; used.add(t.id); lastHad[t.id] = w; }
}
export function setTopic(week, id) { S.update(s => { if (id) s.plan.weeks[week] = { id, world: (topicById(id) || {}).world, at: new Date().toISOString() }; else delete s.plan.weeks[week]; }); }
// Called when she starts, so the week keeps its topic even if a new pack arrives on Wednesday.
export function settle() { const w = weekOf(), t = topicFor(w); if (t && !(S.get().plan.weeks[w] || {}).id) setTopic(w, t.id); return t; }

// ---------- ideas ----------
export const heard = id => S.get().log.filter(e => e.kind === 'idea' && e.topicId === id);
export const answers = id => S.get().log.filter(e => e.kind === 'topic' && e.topicId === id && !e.skipped && !e.open);
// What she said out loud for a writing page. A grown-up's correction wins; her original stays in the log.
export const spoken = (id, ideaId) => S.get().log.filter(e => e.kind === 'topic' && e.topicId === id && e.ideaId === ideaId && !e.skipped).at(-1) || null;
export const wordsOf = e => (e && (e.fixed || (e.answers[0] || {}).text)) || '';
export function fixWords(e, text) { S.update(() => { e.fixed = text.trim(); }); }
export function progress(t) {
  const h = heard(t.id), a = answers(t.id);
  return t.ideas.map(idea => ({ idea, heardOn: h.filter(e => e.ideaId === idea.id).map(e => e.date), answers: a.filter(e => e.ideaId === idea.id) }));
}
// Today's idea: the next one she hasn't heard, or the one she heard longest ago.
export function ideaToday(t, d = S.day()) {
  const have = d.idea && d.idea.topicId === t.id && t.ideas.find(i => i.id === d.idea.id); if (have) return have;
  const p = progress(t); const next = p.find(x => !x.heardOn.length) || p.slice().sort((a, b) => a.heardOn.at(-1) < b.heardOn.at(-1) ? -1 : 1)[0];
  if (!next) return null; S.update(() => { d.idea = { topicId: t.id, id: next.idea.id }; }); return next.idea;
}
// Ideas from earlier days, any topic, to bring back as a question. The one asked longest ago comes first.
export function earlier(n, skip) {
  const log = S.get().log, asked = i => log.filter(e => e.kind === 'topic' && !e.open && e.ideaId === i.idea.id && e.topicId === i.t.id).map(e => e.ts).at(-1) || '';
  return history().flatMap(x => x.topic.ideas.map(idea => ({ t: x.topic, idea }))).filter(i => i.idea.id !== skip && heard(i.t.id).some(e => e.ideaId === i.idea.id && e.date < S.today())).sort((a, b) => (asked(a) < asked(b) ? -1 : 1)).slice(0, n);
}
export function hear(t, idea, touchpoint) { if (!heard(t.id).some(e => e.ideaId === idea.id && e.date === S.today() && e.touchpoint === touchpoint)) S.addLog({ kind: 'idea', topicId: t.id, ideaId: idea.id, title: `${t.name}: ${idea.show}`, touchpoint, outcome: 'heard' }); }
export const unrated = () => S.get().log.filter(e => e.kind === 'topic' && !e.skipped && !e.open && !e.recall);
export function rate(entry, recall) { if (!entry.recall) Lv.scored('topic', recall === 'yes'); S.update(() => { entry.recall = recall; entry.edited = new Date().toISOString(); }); }

// ---------- writing pages ----------
export const written = id => S.get().log.filter(e => e.kind === 'writing' && e.topicId === id);

// ---------- topics she has had, newest first ----------
export function history() {
  const w = S.get().plan.weeks, now = weekOf(), out = [];
  for (const k of Object.keys(w).filter(k => k <= now).sort().reverse()) { const t = topicById(w[k].id); if (t && !out.some(x => x.topic.id === t.id)) out.push({ week: k, topic: t }); }
  return out;
}

// ---------- usage ----------
// One row per day from `from` to `to`. Minutes count only while her side is open and being used.
export function usage(from, to) {
  const s = S.get(), rows = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const day = s.days[d] || {}, log = s.log.filter(e => e.date === d), use = day.use || {}, sit = day.sit || {};
    const quests = log.filter(e => e.kind === 'quest');
    rows.push({ date: d, am: use.am || 0, pm: use.pm || 0, total: (use.am || 0) + (use.pm || 0), amDone: !!sit.am, pmDone: !!day.pearl && !day.pearlLate, energy: day.energy || null,
      games: day.games || {}, quests, topic: log.filter(e => e.kind === 'topic' && !e.skipped && !e.open), writing: log.filter(e => e.kind === 'writing'), today: log.find(e => e.kind === 'today') || null, asked: quests.some(q => q.askedToStart === 'yes') });
  }
  return rows;
}
export function totals(rows) {
  const used = rows.filter(r => r.total >= .5 || r.amDone || r.pmDone), games = {};
  rows.forEach(r => Object.entries(r.games).forEach(([k, n]) => { games[k] = (games[k] || 0) + n; }));
  const opened = rows.map(r => r.today).filter(Boolean), helped = k => Object.fromEntries(['own', 'choices', 'hint', 'told', 'skipped'].map(v => [v, opened.filter(e => e[k] === v).length]));
  const t = rows.flatMap(r => r.topic), q = rows.flatMap(r => r.quests);
  return { days: used.length, minutes: rows.reduce((n, r) => n + r.total, 0), perDay: used.length ? rows.reduce((n, r) => n + r.total, 0) / used.length : 0, mornings: rows.filter(r => r.amDone).length, afternoons: rows.filter(r => r.pmDone).length,
    opened: opened.length, day: helped('dayHelp'), date: helped('dateHelp'), quests: q.length, questsDone: q.filter(e => e.outcome === 'done').length, writing: rows.flatMap(r => r.writing).length, games, asked: rows.filter(r => r.asked).length,
    topic: { all: t.length, yes: t.filter(e => e.recall === 'yes').length, hint: t.filter(e => e.recall === 'hint').length, no: t.filter(e => e.recall === 'no').length, unrated: t.filter(e => !e.recall).length } };
}

// ---------- weekly summary ----------
// Plain text a parent can send to a phone. No name, no health notes and nothing she said word for word.
export function summary(week, { help = [], track, todo = [] } = {}) {
  const to = addDays(week, 6), rows = usage(week, to), t = totals(rows), topic = topicFor(week), next = topicFor(addDays(week, 7)), d = x => new Date(x + 'T12:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'short' });
  const p = topic ? progress(topic) : [], inWeek = x => x >= week && x <= to, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, quests = new Map();
  rows.flatMap(r => r.quests).forEach(q => { const k = q.title; quests.set(k, [...(quests.get(k) || []), (help.find(x => x.id === q.help) || {}).label || 'help not logged']); });
  const count = xs => [...new Set(xs)].map(x => `${x.toLowerCase()} ${xs.filter(y => y === x).length}`).join(', ');
  return [`Quest Buddy, ${d(week)} to ${d(to)}`, '', topic ? `Topic: ${topic.name}. Heard ${p.filter(x => x.heardOn.some(inWeek)).length} of ${topic.ideas.length} ideas.` : 'Topic: none', track ? `Life skill: ${track}.` : null,
    `Used on ${t.days} of 7 days. Mornings finished: ${t.mornings}. After school: ${t.afternoons}.`, t.days ? `About ${Math.round(t.perDay)} min a day on screen.` : null, `Asked to start: ${plural(t.asked, 'day')}.`, t.opened ? `Said the day herself: ${t.day.own} of ${t.opened}. Said the date herself: ${t.date.own} of ${t.opened}.` : null, '',
    quests.size ? 'Quests and help needed' : 'Quests: none logged', ...[...quests].map(([k, v]) => `- ${k}: ${count(v)}`), '',
    t.topic.all ? `Topic questions answered: ${t.topic.all}. Remembered ${t.topic.yes}, with a hint ${t.topic.hint}, not yet ${t.topic.no}, not rated ${t.topic.unrated}.` : 'Topic questions answered: none', `Writing pages done: ${t.writing}.`,
    next && (!topic || next.id !== topic.id) ? `\nNext week: ${next.name}.` : null, ...(todo.length ? ['', 'To do on the iPad', ...todo.map(x => '- ' + x)] : [])].filter(x => x !== null).join('\n');
}
