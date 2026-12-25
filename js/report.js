// Evidence exports. Counts only what was logged; no interpretation, no overstating.
import * as S from './store.js';
import { h, mount, fmtDate } from './ui.js';
import * as Start from './start.js';
import { SUPPORTS, HELP, ENERGY, TRACKS } from './content.js';

const goalText = id => (S.get().goals.find(g => g.id === id) || {}).text || '';
const supName = id => (SUPPORTS.find(x => x.id === id) || {}).name || id || '';

function csvCell(v) {
  if (v == null) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCSV() {
  const cols = ['date', 'time', 'period', 'kind', 'touchpoint', 'title', 'goal', 'support_behind_quest', 'run_by', 'energy', 'help_from_a_person', 'app_hints_not_prompts', 'outcome', 'stretch', 'asked_to_start', 'recall', 'her_answers', 'note', 'from_role', 'note_type'];
  const rows = S.get().log.filter(e => !['break', 'idea'].includes(e.kind) && !(e.kind === 'topic' && e.skipped)).map(e => [
    e.date, new Date(e.ts).toTimeString().slice(0, 5), Start.period(e.date), e.kind, e.touchpoint, e.title || e.question || (e.kind === 'checkin' ? 'energy check-in' : ''), goalText(e.goalId), supName(e.supportId),
    supName(e.deliveredBy), e.kind === 'checkin' ? e.value : e.energy, (HELP.find(x => x.id === e.help) || {}).label, e.buddyHints, e.outcome, e.stretch ? 'yes' : '',
    e.askedToStart, e.recall, (e.answers || []).map(a => (a.prompt ? a.prompt + ': ' : '') + (a.text || (a.audioId ? '[voice recording on iPad]' : ''))).join(' | '),
    e.note || (e.kind === 'input' ? e.text : ''), e.role, e.type,
  ]);
  return [cols, ...rows].map(r => r.map(csvCell).join(',')).join('\n');
}

// What goes inside a locked backup (js/backup.js). The parent PIN stays on the iPad.
export function backupJSON() { const s = S.get(), { pinHash, ...settings } = s.settings; return JSON.stringify({ ...s, settings }); }

// ---------- printable report ----------
function weeksBetween(a, b) {
  const out = []; const d = new Date(a + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const end = new Date(b + 'T00:00:00');
  while (d <= end) { out.push(S.today(d)); d.setDate(d.getDate() + 7); }
  return out;
}
const weekOf = date => { const d = new Date(date + 'T00:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return S.today(d); };

export function report() {
  const s = S.get();
  const log = s.log;
  const quests = log.filter(e => e.kind === 'quest');
  const dates = log.map(e => e.date).sort();
  const from = dates[0], to = dates[dates.length - 1];
  const daysLogged = new Set(log.filter(e => !['checkin', 'break', 'today'].includes(e.kind)).map(e => e.date)).size;
  const weeks = from ? weeksBetween(from, to) : [];
  const goals = s.goals.filter(g => g.status !== 'archived');
  const hist = s.goals.filter(g => g.status === 'history');
  const fundingTa = h('textarea', { rows: 4, class: 'no-print', placeholder: 'In your words: what more funding would unlock (shown in the report).', onchange: e => S.update(st => { st.settings.fundingAsk = e.target.value; }) }, s.settings.fundingAsk || '');
  const fundingOut = h('p', { class: 'print-only' }, s.settings.fundingAsk || '[Parent to complete]');

  const helpTable = es => {
    const ws = weeks.filter(w => es.some(e => weekOf(e.date) === w));
    if (!ws.length) return h('p', { class: 'muted' }, 'No quests logged for this goal yet.');
    return h('table', { class: 'tbl' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Help from a person'), ws.map(w => h('th', {}, 'w/c ' + fmtDate(w))))),
      h('tbody', {}, [...HELP, { id: null, label: 'Not logged' }].map(lv => {
        const counts = ws.map(w => es.filter(e => weekOf(e.date) === w && (e.help || null) === lv.id).length);
        if (!counts.some(Boolean)) return null;
        return h('tr', {}, h('td', {}, lv.label), counts.map(c => h('td', {}, c || '')));
      })));
  };

  const win = Start.window(), dated = d => new Date(d + 'T12:00:00').toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }), span = win && `${dated(win.from)} to ${dated(win.to)}`;
  const counted = c => `${c.n} quest${c.n === 1 ? '' : 's'} logged${c.by.length ? ': ' + c.by.map(([l, n]) => `${l.toLowerCase()} ${n}`).join(', ') : ''}${c.n - c.rated ? `${c.by.length ? ', ' : ': '}help not logged ${c.n - c.rated}` : ''}`;
  const startLines = es => {
    if (!win) return h('p', {}, h('b', {}, 'Starting point: '), 'not recorded yet. It will be her first two weeks in the app.');
    const c = Start.compare(es);
    return [h('p', {}, h('b', {}, `Starting point (${span}${win.over ? '' : ', still being recorded'}): `), counted(c.start)),
      h('p', {}, h('b', {}, 'Since then: '), !win.over || !c.since.n ? 'nothing to compare yet' : counted(c.since))];
  };

  const goalSection = g => {
    const es = quests.filter(e => e.goalId === g.id);
    const rc = log.filter(e => e.kind === 'recall' && e.goalId === g.id);
    const notes = log.filter(e => e.kind === 'input' && e.goalId === g.id);
    const bySup = SUPPORTS.map(x => [x.name, es.filter(e => e.supportId === x.id).length]).filter(r => r[1]);
    const byRun = SUPPORTS.map(x => [x.name, es.filter(e => e.deliveredBy === x.id).length]).filter(r => r[1]);
    const byEnergy = ENERGY.map(en => { const x = es.filter(e => e.energy === en.id && e.help); const ok = x.filter(e => e.help === 'own' || e.help === 'supervision').length; return x.length ? `${en.label} days: ${ok} of ${x.length} with supervision only or less` : null; }).filter(Boolean);
    const bl = g.baseline;
    return h('section', { class: 'r-goal' },
      h('h3', {}, g.text, g.status === 'placeholder' ? h('span', { class: 'pill warn' }, 'placeholder goal') : null),
      startLines(es),
      bl ? h('p', {}, h('b', {}, 'Baseline noted by a parent: '), `${bl.date ? fmtDate(bl.date) + ': ' : ''}${(HELP.find(x => x.id === bl.help) || {}).label || ''}${bl.note ? '. ' + bl.note : ''}`) : null,
      h('p', {}, h('b', {}, 'Logged quests: '), `${es.length}: ${es.filter(e => e.outcome === 'done').length} completed, ${es.filter(e => e.outcome === 'partial').length} partly done${es.some(e => e.stretch) ? `; stretch quests ${es.filter(e => e.stretch).length} (completed ${es.filter(e => e.stretch && e.outcome === 'done').length}, tried ${es.filter(e => e.stretch && e.outcome === 'tried').length})` : ''}`),
      helpTable(es),
      byEnergy.length ? h('p', { class: 'small' }, h('b', {}, 'By energy: '), byEnergy.join('; ')) : null,
      bySup.length ? h('p', { class: 'small' }, h('b', {}, 'Support behind the quests: '), bySup.map(r => `${r[0]} ${r[1]}`).join(', ')) : null,
      byRun.length ? h('p', { class: 'small' }, h('b', {}, 'Run by: '), byRun.map(r => `${r[0]} ${r[1]}`).join(', ')) : null,
      rc.length ? h('p', { class: 'small' }, h('b', {}, 'Story recall: '), `${rc.length} questions; remembered ${rc.filter(e => e.recall === 'yes').length}, with a hint ${rc.filter(e => e.recall === 'hint').length}, not yet ${rc.filter(e => e.recall === 'no').length}, not rated ${rc.filter(e => !e.recall).length}`) : null,
      notes.length ? h('div', { class: 'small' }, h('b', {}, 'Team notes: '), h('ul', {}, notes.map(n => h('li', {}, `${fmtDate(n.date)}, ${n.role ? roleLabel(n.role) : ''} (${n.type}): “${n.text}”`)))) : null);
  };

  const topicQ = log.filter(e => e.kind === 'topic' && !e.skipped && !e.open), pagesDone = log.filter(e => e.kind === 'writing'), opened = log.filter(e => e.kind === 'today');
  const checkins = log.filter(e => e.kind === 'checkin');
  const lastCheck = {}; checkins.forEach(c => { lastCheck[c.date] = c.value; });
  const energyCounts = ENERGY.map(en => [en.label, Object.values(lastCheck).filter(v => v === en.id).length]);
  const startedRows = weeks.map(w => { const x = quests.filter(e => weekOf(e.date) === w); const ses = {}; x.forEach(e => { ses[e.date + e.touchpoint] = e.askedToStart; }); const v = Object.values(ses); return [w, v.filter(a => a === 'yes').length, v.filter(a => a === 'no').length, v.filter(a => !a).length]; }).filter(r => r[1] + r[2] + r[3]);
  const otherNotes = log.filter(e => e.kind === 'input' && !e.goalId);

  mount(h('main', { class: 'report' },
    h('div', { class: 'no-print row gap' }, h('a', { class: 'btn', href: '#/parent/log' }, '← Back'), h('button', { class: 'btn primary', onclick: () => window.print() }, '🖨 Print or save as PDF')),
    h('h1', {}, 'Progress log for NDIS review'),
    h('p', {}, from ? `Period: ${fmtDate(from)} to ${fmtDate(to)} · ${daysLogged} day${daysLogged === 1 ? '' : 's'} with activity logged · ${quests.length} quest${quests.length === 1 ? '' : 's'} logged` : 'No activity logged yet.'),
    h('p', { class: 'small muted' }, 'How this was recorded: after each session the adult running it (support worker or parent) tapped how much help she needed from a person for each quest. The app is an aid: its voice and hints are not counted as prompts, and are listed separately in the raw log. Her starting point is her first two weeks in the app, using these same entries. No measurements were taken before then. Each entry also carries her energy check-in from that morning. This report counts those entries; it is not a clinical assessment. Help levels: On her own · Supervision only · 1 prompt · 2+ prompts · Hands-on help.'),
    h('h2', {}, 'Progress by goal'),
    goals.filter(g => g.status !== 'history').map(goalSection),
    h('h2', {}, 'Which supports are behind the work'),
    h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Support', 'Quests designed by', 'Sessions run by', 'Goals covered'].map(x => h('th', {}, x)))),
      h('tbody', {}, SUPPORTS.map(x => {
        const a = quests.filter(e => e.supportId === x.id), b = quests.filter(e => e.deliveredBy === x.id);
        const ins = log.filter(e => e.kind === 'input' && e.supportId === x.id); const n = ins.length;
        const gs = new Set([...a, ...b, ...ins].map(e => e.goalId).filter(Boolean));
        if (!a.length && !b.length && !n) return null;
        return h('tr', {}, h('td', {}, x.name + (n ? ` (+${n} notes)` : '')), h('td', {}, a.length), h('td', {}, b.length), h('td', {}, gs.size));
      }))),
    topicQ.length ? [h('h2', {}, 'Weekly topics'), h('p', {}, `${new Set(topicQ.map(e => e.topicId)).size} topic(s). ${topicQ.length} spoken answers to questions about that day's idea: remembered ${topicQ.filter(e => e.recall === 'yes').length}, with a hint ${topicQ.filter(e => e.recall === 'hint').length}, not yet ${topicQ.filter(e => e.recall === 'no').length}, not rated ${topicQ.filter(e => !e.recall).length}. Rated by the adult with her.`)] : null,
    opened.length ? [h('h2', {}, 'Day and date'), h('p', {}, `Asked on ${opened.length} day(s). ${[['Day', 'dayHelp'], ['Date', 'dateHelp']].map(([l, k]) => `${l}: said it without choices ${opened.filter(e => e[k] === 'own').length}, picked from three ${opened.filter(e => e[k] === 'choices').length}, after a clue ${opened.filter(e => e[k] === 'hint').length}, told ${opened.filter(e => e[k] === 'told').length}, skipped ${opened.filter(e => e[k] === 'skipped').length}.`).join(' ')} Recorded automatically by the app. Speech recognition can mishear, and it doesn't show whether an adult helped.`)] : null,
    pagesDone.length ? [h('h2', {}, 'Writing pages'), h('p', {}, `${pagesDone.length} marked done: traced ${pagesDone.filter(e => e.level === 1).length}, copied ${pagesDone.filter(e => e.level === 2).length}, on her own ${pagesDone.filter(e => e.level === 3).length}. ${HELP.map(x => [x.label, pagesDone.filter(e => e.help === x.id).length]).filter(r => r[1]).map(r => `${r[0]} ${r[1]}`).join(', ')}`)] : null,
    h('h2', {}, 'Good days and hard days'),
    h('p', {}, energyCounts.map(([l, n]) => `${l}: ${n} day${n === 1 ? '' : 's'}`).join(' · ')),
    startedRows.length ? [h('h2', {}, 'Did she ask to start?'), h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Week of', 'She asked', 'Prompted', 'Not recorded'].map(x => h('th', {}, x)))), h('tbody', {}, startedRows.map(r => h('tr', {}, h('td', {}, fmtDate(r[0])), h('td', {}, r[1]), h('td', {}, r[2]), h('td', {}, r[3])))))] : null,
    otherNotes.length ? [h('h2', {}, 'Other notes from the team'), h('ul', {}, otherNotes.map(n => h('li', {}, `${fmtDate(n.date)}, ${roleLabel(n.role)} (${n.type}): “${n.text}”`)))] : null,
    hist.length ? [h('h2', {}, 'Goals from earlier plans (history)'), h('ul', {}, hist.map(g => h('li', {}, g.text)))] : null,
    h('h2', {}, 'What more funding would unlock'), fundingTa, fundingOut,
    h('p', { class: 'small muted' }, `Generated ${fmtDate(S.today())} from Quest Buddy. Raw log available as CSV.`)));
}

const ROLE_LABEL = { sw: 'Support worker', teacher: 'Teacher', ls: 'Learning support', ot: 'OT', ep: 'Exercise physiology', physio: 'Play physio', psych: 'Psychology', music: 'Music therapy', other: 'Other' };
const roleLabel = r => ROLE_LABEL[r] || r || '';

// ---------- fridge roster (print) ----------
export function fridge() {
  const s = S.get();
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  mount(h('main', { class: 'report fridge' },
    h('div', { class: 'no-print row gap' }, h('a', { class: 'btn', href: '#/parent/roster' }, '← Back'), h('button', { class: 'btn primary', onclick: () => window.print() }, '🖨 Print')),
    h('h1', {}, 'Family chores'),
    s.kids.map(k => {
      const cs = s.chores.filter(c => c.kidId === k.id);
      return h('section', { class: 'r-goal' }, h('h2', {}, k.name || k.placeholder),
        cs.length ? h('table', { class: 'tbl fridge-tbl' }, h('thead', {}, h('tr', {}, h('th', {}, 'Chore'), days.map(d => h('th', {}, d)))),
          h('tbody', {}, cs.map(c => h('tr', {}, h('td', {}, `${c.icon || ''} ${c.title}`), days.map(() => h('td', {}, '')))))) : h('p', { class: 'muted' }, 'No chores set.'));
    })));
}
