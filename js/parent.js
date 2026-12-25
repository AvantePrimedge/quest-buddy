// Parent view: behind a PIN. Set and approve quests, edit goals, roster, story, inbox, log, export.
import * as S from './store.js';
import * as V from './voice.js';
import * as P from './planner.js';
import * as K from './packs.js';
import * as Start from './start.js';
import * as Stage from './stage.js';
import { topicFor } from './plan.js';
import { PLACES } from './places.js';
import { forecast } from './weather.js';
import { videoId } from './adventure.js';
import { h, mount, toast, fmtDate, fmtTime, deliverFile, b64e, b64d } from './ui.js';
import { SUPPORTS, TRACKS, TOUCHPOINTS, HELP, ENERGY } from './content.js';
import { tickChore } from './kid.js';
import { toCSV } from './report.js';
import { backupCard, restoreControl, forgetKey } from './backup.js';
import * as Lock from './lock.js';
import * as H from './holiday.js';
import { preview as tryWorld } from './preview.js';
import { PLAN_VIEWS, updatesCard, summaryCard as weeklyCard } from './parentplan.js';

let unlockedAt = 0;
const UNLOCK_MS = 10 * 60 * 1000;
export function lock() { unlockedAt = 0; } // called whenever her side opens

const goalName = id => { const g = S.get().goals.find(x => x.id === id); return g ? g.text : '— no goal —'; };
const supName = id => (SUPPORTS.find(x => x.id === id) || {}).name || '—';
const kidName = k => k.name || k.placeholder;

const emoji = i => (/^[a-z]+$/.test(i || '') ? '' : i || ''); // built-in pictures have names, not emoji

export function route(sub = 'today', arg) {
  if (Date.now() - unlockedAt > UNLOCK_MS) return gate(() => route(sub, arg));
  unlockedAt = Date.now();
  const tabs = [['today', 'Today'], ['plan', 'Learning plan'], ['challenge', 'Challenge'], ['worlds', 'Worlds'], ['everyday', 'Everyday'], ['print', 'Print'], ['usage', 'Usage'], ['inbox', 'Inbox'], ['quests', 'Quests'], ['goals', 'Goals'], ['roster', 'Roster'], ['story', 'Story'], ['log', 'Log & export'], ['settings', 'Settings']];
  const newCount = S.get().inbox.filter(i => i.status === 'new').length;
  const body = (VIEWS[sub] || PLAN_VIEWS[sub] || VIEWS.today)(arg);
  mount(h('main', { class: 'adult parent' },
    h('div', { class: 'p-head' },
      h('a', { class: 'btn', href: '#/' }, '← Her app'),
      h('h1', {}, 'Parent view')),
    h('nav', { class: 'tabs' }, tabs.map(([id, label]) => h('a', { href: `#/parent/${id}`, class: id === sub || (id === 'plan' && sub === 'topic') || (id === 'quests' && sub === 'edit') ? 'on' : '' }, label, id === 'inbox' && newCount ? h('span', { class: 'count' }, newCount) : id === 'worlds' && K.waiting().length ? h('span', { class: 'count' }, K.waiting().length) : null))),
    body));
}

export function guard(fn) {
  if (Date.now() - unlockedAt > UNLOCK_MS) return gate(fn);
  unlockedAt = Date.now(); fn();
}

function gate(next, change = false) {
  const s = S.get();
  const setting = change || !s.settings.pinHash;
  let first = null, busy = false;
  const input = h('input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 8, autocomplete: 'off', class: 'pin', 'aria-label': 'PIN' });
  const msg = h('p', { class: 'muted' }, change ? 'Choose a new parent PIN, 4 to 8 digits. The old one works until you confirm this one.' : setting ? 'Choose a parent PIN, 4 to 8 digits. She won\'t see the parent view without it.' : 'Enter the parent PIN.');
  const btn = h('button', { class: 'btn primary', onclick: () => go() }, setting ? 'Next' : 'Unlock');
  // Counts down on screen, then lets you try again.
  const paused = () => {
    const ms = Lock.waitMs(); input.disabled = btn.disabled = ms > 0;
    if (!ms) return false;
    msg.textContent = `Too many wrong PINs. Try again in ${Lock.waitText(ms)}.`;
    setTimeout(() => { if (!msg.isConnected || paused()) return; msg.textContent = 'Enter the parent PIN.'; input.focus(); }, 1000);
    return true;
  };
  const go = async () => {
    const v = input.value.trim();
    if (busy) return;
    if (!/^\d{4,8}$/.test(v)) return toast('Use 4 to 8 digits');
    if (setting) {
      if (!first) { first = v; input.value = ''; msg.textContent = 'Type it again to confirm.'; return; }
      if (first !== v) { first = null; input.value = ''; msg.textContent = 'Didn\'t match. Choose a PIN again.'; return; }
      const hash = await S.hashPin(v);
      S.update(st => { st.settings.pinHash = hash; });
      S.requestPersist(); Lock.clear();
      unlockedAt = Date.now(); if (change) toast('PIN changed'); return next();
    }
    if (Lock.waitMs()) return paused();
    busy = true; const left = Lock.miss(), ok = (await S.hashPin(v)) === s.settings.pinHash; busy = false;
    if (ok) { Lock.clear(); unlockedAt = Date.now(); return next(); }
    input.value = '';
    if (!paused()) msg.textContent = `Wrong PIN. ${left} ${left === 1 ? 'try' : 'tries'} left before a short pause.`;
  };
  input.onkeydown = e => { if (e.key === 'Enter') go(); };
  mount(h('main', { class: 'adult gate' },
    h('h1', {}, change ? 'Change the parent PIN' : setting ? 'Set up the parent view' : 'Parent view'), msg, input,
    h('div', { class: 'row gap' }, btn, change ? h('button', { class: 'btn', onclick: next }, 'Cancel') : h('a', { class: 'btn', href: '#/' }, 'Back')),
    !setting ? h('p', { class: 'muted small' }, 'Forgot it? The PIN can\'t be reset here. Delete Quest Buddy from the Home Screen, add it again, choose a new PIN, then restore your last backup from Settings. Deleting the app deletes everything since that backup, and without a backup you lose it all. If it still asks for the old PIN, clear this site under Website Data in the iPad\'s Safari settings.') : null));
  if (!setting) paused();
  setTimeout(() => input.focus(), 50);
}

export function card(...kids) { return h('section', { class: 'card' }, ...kids); }
export function field(label, el, help) { return h('label', { class: 'field' }, h('span', { class: 'f-label' }, label), el, help ? h('span', { class: 'muted small' }, help) : null); }
export function select(opts, value, onchange) {
  const s = h('select', { onchange: e => onchange(e.target.value) });
  opts.forEach(([v, l]) => s.append(h('option', { value: v, selected: v === value ? true : null }, l)));
  return s;
}
export function badge(text, tone = '') { return h('span', { class: `pill ${tone}` }, text); }
const rerender = (sub, arg) => () => route(sub, arg);

const VIEWS = {
  // ---------------- TODAY ----------------
  today() {
    const s = S.get(); const d = S.day();
    const e = ENERGY.find(x => x.id === d.energy);
    const aft = P.chooseAfternoon();
    const aftAll = P.approved('afternoon');
    const bigAll = P.approved('big');
    const setup = setupChecklist();
    const gaps = ['morning', 'afternoon', 'big'].flatMap(tp => P.build(tp).meta.gaps);
    const lb = s.settings.lastBackup;
    const stale = s.log.length > 0 && (!lb || (new Date(S.today()) - new Date(lb)) / 864e5 >= 7);
    return [
      setup,
      K.waiting().length ? card(h('h2', {}, 'New activities are waiting'), h('p', {}, K.waiting().map(p => `${p.title} (${K.WORLDS.find(w => w.id === p.world).name})`).join(', '), '. She sees them once you approve them.'), h('a', { class: 'btn primary', href: '#/parent/worlds' }, 'Review')) : null,
      [5, 6, 0].includes(new Date().getDay()) ? weeklyCard() : null,
      stale ? card(h('h2', {}, '💾 Time to back up'), h('p', {}, lb ? `Last backup ${fmtDate(lb)}.` : 'No backup yet.', ' Her log lives only on this iPad. If the iPad is lost or reset, it\'s gone.'), h('a', { class: 'btn primary', href: '#/parent/log' }, 'Back up now')) : null,
      holidayCard(),
      card(h('h2', {}, fmtDate(S.today())),
        h('div', { class: 'facts' },
          h('div', {}, h('b', {}, 'Energy: '), e ? `${e.face} ${e.label} (${e.load})` : 'Not checked in yet'),
          h('div', {}, h('b', {}, 'Life skill this week: '), (TRACKS.find(t => t.id === S.currentTrack()) || {}).name),
          h('div', {}, h('b', {}, 'This week\'s topic: '), (topicFor() || {}).name || 'none'),
          h('div', {}, h('b', {}, 'Sittings: '), `Morning ${(d.sit || {}).am ? '✓' : '—'} · After school ${d.pearl ? '✓' : d.q && !d.q.done ? 'stopped part-way' : '—'}`),
          h('div', {}, h('b', {}, 'Done: '), TOUCHPOINTS.map(t => `${t.name} ${P.sessionDone(t.id) ? '✓' : '—'}`).join(' · '))),
        h('div', { class: 'chips' }, ENERGY.map(x => h('button', { class: `chip${d.energy === x.id ? ' sel' : ''}`, onclick: () => { S.update(() => { d.energy = x.id; }); S.addLog({ kind: 'checkin', value: x.id, by: 'parent' }); route('today'); } }, `${x.face} ${x.label}`))),
        h('p', { class: 'muted small' }, 'Changing energy here is logged as a parent check-in.')),
      card(h('h2', {}, 'Set today\'s quests'),
        field('After-school quest', select([['', `Auto: ${aft.core ? aft.core.title : 'none approved'}`], ...aftAll.map(q => [q.id, `${q.title}${q.stretch ? ' (stretch)' : ''}`])], d.pin || '', v => { S.update(() => { d.pin = v || null; }); route('today'); })),
        h('div', { class: 'muted small' }, `Life skill quest: ${aft.trackQ ? aft.trackQ.title : 'none approved for this week'} · Stretch: ${aft.stretch ? aft.stretch.title : 'none approved'} (good days; offered on okay days; skipped on tired days)`),
        field('Big quest', select([['', `Auto: ${(P.chooseBig() || {}).title || 'none approved'}`], ...bigAll.map(q => [q.id, q.title])], d.pinBig || '', v => { S.update(() => { d.pinBig = v || null; }); route('today'); })),
        field('Life skill this week', select([['', 'Auto rotation'], ...TRACKS.map(t => [t.id, t.name])], s.settings.trackOverride || '', v => { S.update(st => { st.settings.trackOverride = v || null; }); route('today'); }))),
      trialCard(),
      gaps.length ? card(h('h2', {}, 'Gaps to fill'), h('ul', {}, [...new Set(gaps)].map(g => h('li', {}, g))), h('a', { class: 'btn', href: '#/parent/quests' }, 'Go to quests')) : null,
    ];
  },

  // ---------------- INBOX ----------------
  inbox() {
    const s = S.get();
    const ta = h('textarea', { rows: 3, placeholder: 'Paste one or more Quest Buddy messages here' });
    const doImport = text => {
      const n = importCodes(text);
      toast(n ? `Added ${n} note${n > 1 ? 's' : ''}` : 'No Quest Buddy codes found');
      if (n) route('inbox');
    };
    const items = [...s.inbox].reverse();
    return [
      card(h('h2', {}, 'Add input from the team'),
        h('p', { class: 'muted' }, 'Teachers, therapists and support workers send you a text from the input page. Copy their message and paste it here.'),
        h('div', { class: 'row gap' },
          navigator.clipboard && navigator.clipboard.readText ? h('button', { class: 'btn primary', onclick: async () => { try { doImport(await navigator.clipboard.readText()); } catch (e) { toast('Paste into the box below instead'); } } }, '📋 Paste from clipboard') : null,
          h('a', { class: 'btn', href: '#/parent/settings' }, 'Get the input link')),
        ta, h('button', { class: 'btn', onclick: () => doImport(ta.value) }, 'Add')),
      card(h('h2', {}, `Notes (${items.length})`),
        items.length ? items.map(it => h('div', { class: `inbox-item ${it.status}` },
          h('div', {}, badge(roleName(it.role)), ' ', badge(typeName(it.type), it.type === 'win' ? 'good' : it.type === 'struggle' ? 'warn' : ''), ' ', h('span', { class: 'muted small' }, fmtDate(it.date))),
          it.goalId ? h('div', { class: 'muted small' }, 'Goal: ' + goalName(it.goalId)) : null,
          h('p', { class: 'note-text' }, it.text || '(no text)'),
          it.status === 'new' ? h('div', { class: 'row gap' },
            h('button', { class: 'btn primary', onclick: () => acceptInput(it) }, it.type === 'idea' ? 'Make a draft quest' : 'Add to log'),
            h('button', { class: 'btn', onclick: () => { S.update(() => { it.status = 'dismissed'; }); route('inbox'); } }, 'Dismiss'))
            : h('div', { class: 'muted small' }, it.status === 'accepted' ? '✓ In the log' : 'Dismissed'))) : h('p', { class: 'muted' }, 'Nothing yet.')),
    ];
  },

  // ---------------- WORLDS ----------------
  worlds() {
    const packs = K.all();
    return [
      updatesCard(),
      card(h('h2', {}, 'Worlds'),
        h('p', { class: 'muted' }, `No world ever finishes. She can go back to any open one, and pearls keep counting. A world opens in its own week, with ${K.PEARLS_TO_OPEN} pearls from the world before it, or whenever you open it here. Opening a world also approves the activities in it.`),
        K.WORLDS.map(w => { const built = K.built(w.id), open = K.isOpen(w.id) && K.canPlay(w), pushed = S.get().adv.open[w.id], n = K.pearls(w.id), all = K.all().filter(p => p.world === w.id).flatMap(p => p.explore || []), known = all.filter(x => S.get().adv.known[x.id]).length;
          return h('div', { class: 'quest-row' }, h('div', { class: 'q-main' }, h('div', { class: 'q-title' }, w.name), h('div', { class: 'pills' }, badge(open ? 'Open' : built ? 'Ready for you' : 'Not built yet', open ? 'good' : ''), pushed ? badge('Opened by you') : null), built ? h('div', { class: 'muted small' }, `${n} pearl${n === 1 ? '' : 's'} · ${known} of ${all.length} Explore facts met`) : null),
            built ? h('div', { class: 'q-act' }, h('button', { class: 'btn', onclick: () => tryWorld({ world: w.id }) }, 'Preview'), !open ? h('button', { class: 'btn primary', onclick: () => { K.push(w.id); toast(`${w.name} is open`); route('worlds'); } }, 'Open it now') : pushed && !n ? h('button', { class: 'btn', onclick: () => { K.unpush(w.id); route('worlds'); } }, 'Close again') : null) : null); })),
      card(h('h2', {}, 'New activities'),
        h('p', { class: 'muted' }, 'New packs arrive by themselves when the iPad is online. She sees one only after you approve it, and its world glows on her map.'),
        packs.filter(p => !p.starter).map(p => { const st = K.statusOf(p); const set = v => { S.update(x => { x.adv.packs[p.id] = v; }); K.addQuests(); route('worlds'); };
          const parts = [['Weekly topic', p.topic && [p.topic.name, ...p.topic.ideas.map(x => x.say)]], ['Sounds', p.sounds?.map(x => x.say)], ['Things to feed or pack', p.foods?.map(x => x.say)], ['Story pieces', p.reels && [...p.reels.who, ...p.reels.does, ...p.reels.what].map(x => x.say)], ['Explore facts', p.explore?.map(x => x.say)], ['Finds', p.creatures?.map(x => x.say)], ['Quests (approve each one under Quests)', p.quests?.map(x => x.title)]].filter(x => x[1]?.length);
          return h('div', { class: 'quest-row' }, h('div', { class: 'q-main' }, h('div', { class: 'q-title' }, p.title), h('div', { class: 'pills' }, badge(st === 'approved' ? 'Approved' : st === 'declined' ? 'Hidden' : 'Needs approval', st === 'approved' ? 'good' : 'warn'), badge(K.WORLDS.find(w => w.id === p.world).name)),
            h('details', {}, h('summary', {}, 'See everything in it'), parts.map(([t, xs]) => h('div', {}, h('b', {}, t), h('ul', {}, xs.map(x => h('li', {}, x))))))),
            h('div', { class: 'q-act' }, st !== 'approved' ? h('button', { class: 'btn primary', onclick: () => set('approved') }, 'Approve') : null, st !== 'declined' ? h('button', { class: 'btn', onclick: () => set('declined') }, st === 'approved' ? 'Hide' : 'Not this one') : null)); })),
      card(h('h2', {}, 'Lock the iPad to Quest Buddy'),
        h('p', { class: 'muted' }, 'Guided Access is built into the iPad. It keeps her in one app until you enter a code.'),
        h('ol', {}, ['iPad Settings → Accessibility → Guided Access. Turn it on.', 'Tap Passcode Settings and set a code she doesn\'t know. Share it with support workers.', 'Open Quest Buddy, then triple-click the top button (or Home button) and tap Start.', 'To finish, triple-click again, enter the code and tap End.'].map(x => h('li', {}, x))),
        h('p', { class: 'muted small' }, 'The Listen button opens Audible, which Guided Access blocks. End Guided Access before the evening story.')),
    ];
  },

  // ---------------- QUESTS ----------------
  quests() {
    const s = S.get();
    const groups = TOUCHPOINTS.filter(t => t.id !== 'evening');
    return [
      card(h('div', { class: 'row between' }, h('h2', {}, 'Quests'), h('a', { class: 'btn primary', href: '#/parent/edit/new' }, '+ New quest')),
        h('p', { class: 'muted' }, 'Only approved quests reach her. Starter quests are drafts; check the steps with a therapist first. Movement and water quests need an exercise physiologist or physio to approve them.')),
      groups.map(t => {
        const qs = s.quests.filter(q => q.touchpoint === t.id && q.status !== 'archived');
        return card(h('h3', {}, `${t.icon} ${t.name}`),
          qs.length ? qs.map(q => h('div', { class: 'quest-row' },
            h('div', { class: 'q-main' },
              h('div', { class: 'q-title' }, `${emoji(q.icon)} ${q.title}`),
              h('div', { class: 'pills' }, badge(q.status === 'approved' ? 'Approved' : 'Needs approval', q.status === 'approved' ? 'good' : 'warn'),
                q.track !== 'core' ? badge(q.track === 'science' ? 'Experiment' : (TRACKS.find(x => x.id === q.track) || {}).name || q.track) : badge('Daily living'),
                q.stretch ? badge('Stretch') : null, q.safety === 'adult-kitchen' ? badge('Adult in kitchen', 'warn') : null,
                q.safety === 'therapist' ? badge('Therapist approval', 'warn') : null, q.source !== 'starter' && q.source !== 'parent' ? badge('From ' + q.source) : null),
              h('div', { class: 'muted small' }, `Goal: ${goalName(q.goalId)} · Support: ${supName(q.supportId)} · ${q.steps.length} steps`),
              q.gap ? h('div', { class: 'gap' }, '⚠ ' + q.gap) : null),
            h('div', { class: 'q-act' },
              q.status !== 'approved' ? h('button', { class: 'btn primary', onclick: () => approve(q) }, 'Approve') : h('button', { class: 'btn', onclick: () => { S.update(() => { q.status = 'draft'; }); route('quests'); } }, 'Unapprove'),
              h('button', { class: 'btn', onclick: () => preview(q) }, '🔊 Preview'),
              h('a', { class: 'btn', href: `#/parent/edit/${q.id}` }, 'Edit')))) : h('p', { class: 'muted' }, 'None yet.'));
      }),
      archivedList(),
    ];
  },

  edit(id) { return questEditor(id); },

  // ---------------- GOALS ----------------
  goals() {
    const s = S.get();
    const list = h('div', {});
    s.goals.forEach(g => {
      const n = s.quests.filter(q => q.goalId === g.id && q.status !== 'archived').length;
      const text = h('textarea', { rows: 2 }, g.text);
      const status = select([['placeholder', 'Placeholder'], ['current', 'Current goal'], ['history', 'Past goal (history)'], ['archived', 'Archived']], g.status, v => { S.update(() => { g.status = v; }); });
      const bl = g.baseline || {};
      const blDate = h('input', { type: 'date', value: bl.date || '' });
      const blHelp = select([['', '—'], ...HELP.map(x => [x.id, x.label])], bl.help || '', () => {});
      const blNote = h('textarea', { rows: 2, placeholder: 'What help does she need today? Be specific.' }, bl.note || '');
      list.append(card(
        h('div', { class: 'row between' }, h('h3', {}, g.status === 'placeholder' ? '⚠ Placeholder goal' : g.status === 'history' ? 'Past goal' : 'Goal'), h('span', { class: 'muted small' }, `${n} quest${n === 1 ? '' : 's'}`)),
        field('Goal (NDIS functional language)', text), field('Status', status),
        g.status !== 'history' ? h('div', { class: 'baseline' }, h('b', {}, 'Baseline'), field('Date', blDate), field('Help needed', blHelp), field('Notes', blNote)) : null,
        h('button', { class: 'btn primary', onclick: () => {
          S.update(() => { g.text = text.value.trim(); g.baseline = blDate.value || blHelp.value || blNote.value.trim() ? { date: blDate.value, help: blHelp.value, note: blNote.value.trim() } : null; });
          toast('Saved'); route('goals');
        } }, 'Save')));
    });
    return [
      card(h('h2', {}, 'Goals'), h('p', { class: 'muted' }, 'These are placeholders until you redraft them with the care team. Every quest maps to one goal. Add goals from earlier plans as "history" so the report shows how far she\'s come.'),
        h('button', { class: 'btn primary', onclick: () => { S.update(st => st.goals.push({ id: S.uid('g'), text: 'New goal', status: 'current', baseline: null })); route('goals'); } }, '+ Add goal')),
      list,
      card(field('Morning recall answers count toward', select(s.goals.filter(g => g.status !== 'archived' && g.status !== 'history').map(g => [g.id, g.text]), s.settings.recallGoalId, v => S.update(st => { st.settings.recallGoalId = v; })))),
    ];
  },

  // ---------------- ROSTER ----------------
  roster() {
    const s = S.get();
    const ticks = s.choreTicks[S.today()] || {};
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const money = kid => {
      let c = 0; for (const [date, t] of Object.entries(s.choreTicks)) if (date >= S.today(weekStart)) for (const id of Object.keys(t)) { const ch = s.chores.find(x => x.id === id); if (ch && ch.kidId === kid.id && ch.value) c += ch.value; }
      return c;
    };
    return [
      card(h('div', { class: 'row between' }, h('h2', {}, 'Family chores roster'), h('a', { class: 'btn', href: '#/roster' }, '🖨 Fridge view')),
        h('p', { class: 'muted' }, 'One roster for all the kids, same rules. Hers is read out to her. Tap to tick today.'),
        h('div', { class: 'roster-grid' }, s.kids.map(k => h('div', { class: 'roster-kid' },
          h('h3', {}, kidName(k), k.focus ? ' ⭐' : ''),
          s.chores.filter(c => c.kidId === k.id).map(c => h('button', { class: `roster-chore${ticks[c.id] ? ' ticked' : ''}`, onclick: () => { tickChore(c, !ticks[c.id]); route('roster'); } }, `${ticks[c.id] ? '✓' : '○'} ${c.icon || ''} ${c.title}`)),
          s.chores.some(c => c.kidId === k.id && c.value) ? h('div', { class: 'muted small' }, `This week: $${(money(k) / 100).toFixed(2)}`) : null)))),
      card(h('h2', {}, 'Kids'), h('p', { class: 'muted' }, 'First names only, or leave blank to keep the placeholder.'),
        s.kids.map(k => field(k.placeholder, h('input', { value: k.name, placeholder: k.placeholder, onchange: e => S.update(() => { k.name = e.target.value.trim(); }) })))),
      card(h('h2', {}, 'Chores'), h('p', { class: 'muted' }, 'Pocket-money rules aren\'t set yet (open item). Leave the amount blank until you decide.'),
        s.chores.map(c => choreEditor(c)),
        h('button', { class: 'btn primary', onclick: () => { S.update(st => st.chores.push({ id: S.uid('c'), kidId: 'her', title: 'New chore', icon: '✅', when: 'afternoon', value: null })); route('roster'); } }, '+ Add chore')),
    ];
  },

  // ---------------- STORY ----------------
  story() {
    const b = S.get().book;
    const t = h('input', { value: b.title, placeholder: 'Book title' });
    const c = h('input', { value: b.chapter, placeholder: 'e.g. Chapter 4' });
    const q1 = h('input', { value: b.questions[0] || '', placeholder: 'Recall question 1 (optional)' });
    const q2 = h('input', { value: b.questions[1] || '', placeholder: 'Recall question 2 (optional)' });
    const recent = S.get().log.filter(e => e.kind === 'story').slice(-5).reverse();
    return [
      card(h('h2', {}, 'Tonight\'s story'),
        h('p', { class: 'muted' }, 'Pick books that match the week\'s track, then let her choose from your shortlist. Write one or two questions after you know what tonight\'s chapter is about. If you leave them blank, the app asks "What happened?" and "Who was in it?".'),
        field('Book', t), field('Chapter', c), field('Morning recall questions', h('div', {}, q1, q2)),
        h('button', { class: 'btn primary', onclick: () => { S.update(st => { st.book = { title: t.value.trim(), chapter: c.value.trim(), questions: [q1.value.trim(), q2.value.trim()].filter(Boolean), setOn: S.today() }; }); toast('Saved'); } }, 'Save'),
        h('p', { class: 'muted small' }, 'Audible won\'t let other apps control playback, so the app opens Audible and she taps "I listened" when she\'s back.')),
      card(h('h3', {}, 'Recent nights'), recent.length ? recent.map(e => h('div', {}, `${fmtDate(e.date)}: ${e.title || '—'} ${e.chapter || ''}`)) : h('p', { class: 'muted' }, 'None yet.')),
    ];
  },

  // ---------------- LOG ----------------
  log() {
    const s = S.get();
    const entries = s.log.filter(e => ['quest', 'recall', 'input', 'topic', 'writing', 'today', 'everyday', 'story'].includes(e.kind) && !e.skipped).slice(-60).reverse();
    return [
      card(h('h2', {}, 'Export'),
        h('div', { class: 'row gap wrap' },
          h('a', { class: 'btn primary', href: '#/report' }, '📄 NDIS progress report'),
          h('button', { class: 'btn', onclick: () => deliverFile(`quest-buddy-log-${S.today()}.csv`, toCSV(), 'text/csv') }, '⬇ Log as CSV')),
        h('p', { class: 'muted small' }, 'The report and the CSV are made to share, so they have no password. Anyone you send them to can read them.')),
      backupCard(),
      startCard(),
      summaryCard(),
      card(h('h2', {}, 'Recent entries'),
        entries.length ? h('div', { class: 'entries' }, entries.map(entryRow)) : h('p', { class: 'muted' }, 'No quests logged yet.')),
    ];
  },

  // ---------------- SETTINGS ----------------
  settings() {
    const s = S.get(); const st = s.settings;
    const goalsParam = b64e(JSON.stringify(s.goals.filter(g => g.status === 'current' || g.status === 'placeholder').map(g => [g.id, g.text])));
    const inputUrl = new URL('input.html', location.href).href.split('#')[0] + '#g=' + goalsParam;
    const voiceSel = select([['', 'Default (Australian if available)'], ...V.voices().map(v => [v.voiceURI, `${v.name} (${v.lang})`])], st.voice.voiceURI, v => { S.update(x => { x.settings.voice.voiceURI = v; }); V.configure(S.get().settings.voice); });
    const rate = h('input', { type: 'range', min: 0.6, max: 1.2, step: 0.05, value: st.voice.rate, onchange: e => { S.update(x => { x.settings.voice.rate = +e.target.value; }); V.configure(S.get().settings.voice); } });
    const micOut = h('div', { class: 'said' });
    const restore = restoreControl(() => route('settings'));
    return [
      card(h('h2', {}, '2-minute input link'),
        h('p', { class: 'muted' }, 'Send this link to her support workers, teachers and therapists. They tap who they are, what happened and one line, then hit Send, which texts you. It needs no login and no app. Paste their message into the Inbox. Re-send the link if you change goals.'),
        h('div', { class: 'linkbox' }, inputUrl),
        h('div', { class: 'row gap' },
          h('button', { class: 'btn primary', onclick: async () => { try { if (navigator.share) await navigator.share({ title: 'Quest Buddy input', text: 'Quest Buddy: 2-minute input for her progress log', url: inputUrl }); else { await navigator.clipboard.writeText(inputUrl); toast('Link copied'); } } catch (e) {} } }, 'Share link'),
          h('button', { class: 'btn', onclick: async () => { try { await navigator.clipboard.writeText(inputUrl); toast('Link copied'); } catch (e) { toast('Copy the link above'); } } }, 'Copy'))),
      card(h('h2', {}, 'The two girls'),
        h('p', { class: 'muted' }, st.girls ? `She made ${st.girls[0].name} and her sister ${st.girls[1].name}. Names stay on this iPad.` : 'She styles and names herself and her sister the first time she opens the app. Names stay on this iPad.'),
        st.girls ? h('button', { class: 'btn', onclick: () => { S.update(x => { x.settings.girls = null; }); toast('She can change both girls next time'); route('settings'); } }, 'Let her change the girls') : null,
        field('What the voice calls her (optional)', h('input', { value: st.nickname, placeholder: 'First name or nickname', onchange: e => S.update(x => { x.settings.nickname = e.target.value.trim(); }) }))),
      card(h('h2', {}, 'Voice and microphone'),
        field('Speaking voice', select([['clips', 'Natural recorded voice'], ['browser', 'iPad voice']], st.voice.provider, v => { S.update(x => { x.settings.voice.provider = v; }); V.configure(S.get().settings.voice); }), 'Words that haven\'t been recorded, such as a quest you wrote or a name she made up, use the iPad voice below.'),
        field('iPad voice', voiceSel, 'For a more natural free voice, download an enhanced English (Australia) voice in iPad Settings → Accessibility → Spoken Content → Voices.'),
        field('iPad voice speed', rate),
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn', onclick: () => { V.unlock(); V.speak('Hi! Ready for a quest?'); } }, '🔊 Test voice'),
          h('button', { class: 'btn', onclick: () => {
            micOut.textContent = 'Listening… say something, then wait.';
            V.listen({ onPartial: t => { micOut.textContent = t; }, onDone: r => { S.update(x => { x.settings.micTested = r.method !== 'none'; }); micOut.textContent = r.method === 'speech' ? (r.text ? `✓ Speech-to-text works: "${r.text}"` : 'Heard nothing. Try again closer to the iPad.') : r.method === 'recording' ? '⚠ Speech-to-text isn\'t available here, so her answers will be saved as voice recordings instead.' : `✗ Microphone unavailable (${r.error || 'unknown'}). Check Settings → Safari → Microphone, and that Siri & Dictation are on.`; }, maxMs: 6000 });
          } }, '🎤 Test microphone')),
        micOut,
        field('Voice recordings', select([['fallback', 'Only if speech-to-text isn\'t available'], ['never', 'Never (text only)']], st.saveAudio, v => S.update(x => { x.settings.saveAudio = v; })), `Recordings stay on this iPad, are never exported, and are deleted after ${st.audioKeepDays} days.`)),
      card(h('h2', {}, 'Weather'),
        field('Your area', select([['', 'None: she looks outside'], ...Object.keys(PLACES).map(p => [p, p])], st.place, v => { S.update(x => { x.settings.place = v; }); delete S.day().forecast; forecast().then(f => { if (v) toast(f ? `Working: ${f.max}° today` : 'No forecast right now. She will look outside instead.'); }); })),
        h('p', { class: 'muted small' }, 'Pick the nearest. Once a day the iPad asks ', h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener' }, 'Open-Meteo.com'), ' for that area\'s forecast. It sends only the area\'s rounded position, never her name or anything she did. Like any website, Open-Meteo sees the internet address of your connection. It says it deletes its logs after 90 days.')),
      card(h('h2', {}, 'Pacing'),
        h('p', { class: 'muted' }, 'Set for about 15 minutes before school and 35 after, with two short breaks after school. On weekends and in the holidays, the same two sittings work at any time of day.'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.splitDay ? true : null, onchange: e => S.update(x => { x.settings.splitDay = e.target.checked; }) }), ' Two sittings: a short morning, then the rest after school'),
        field('After-school sitting opens at', select([10, 11, 12, 13, 14, 15].map(n => [String(n), `${n % 12 || 12} ${n < 12 ? 'am' : 'pm'}`]), String(st.afternoonFrom), v => S.update(x => { x.settings.afternoonFrom = +v; }))),
        field('Morning play (minutes)', h('input', { type: 'number', min: 2, max: 15, value: st.morningMinutes, onchange: e => S.update(x => { x.settings.morningMinutes = Math.min(15, Math.max(2, +e.target.value || 7)); }) }), 'The rest of the 15 is the day, date and weather, the topic and getting ready.'),
        field('After-school play (minutes)', h('input', { type: 'number', min: 1, max: 30, value: st.playMinutes, onchange: e => S.update(x => { x.settings.playMinutes = Math.min(30, Math.max(1, +e.target.value || 10)); }) })),
        field('Quest before the app offers to finish (minutes)', h('input', { type: 'number', min: 3, max: 60, value: st.questMinutes, onchange: e => S.update(x => { x.settings.questMinutes = Math.min(60, Math.max(3, +e.target.value || 10)); }) })),
        field('Surprise at the end (minutes)', h('input', { type: 'number', min: 1, max: 10, value: st.surpriseMinutes, onchange: e => S.update(x => { x.settings.surpriseMinutes = Math.min(10, Math.max(1, +e.target.value || 3)); }) })),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.music ? true : null, onchange: e => S.update(x => { x.settings.music = e.target.checked; }) }), ' Quiet background music'),
        field('End video (optional YouTube link)', h('input', { value: st.endVideo, placeholder: 'https://youtu.be/…', onchange: e => { const v = e.target.value.trim(); if (v && !videoId(v)) return toast('Paste a link to one YouTube video'); S.update(x => { x.settings.endVideo = v; }); } }), 'Shown inside the app at the end, whether she finished or just tried. It needs the internet, loads from YouTube, and stops when the surprise time is up.'),
        field('Thinking time before ideas appear (seconds)', h('input', { type: 'number', min: 3, max: 30, value: st.thinkSeconds, onchange: e => S.update(x => { x.settings.thinkSeconds = Math.max(3, +e.target.value || 8); }) })),
        field('Break reminder every (minutes)', h('input', { type: 'number', min: 5, max: 60, value: st.breakMinutes, onchange: e => S.update(x => { x.settings.breakMinutes = Math.max(5, +e.target.value || 15); }) })),
        h('h3', {}, 'Weekend and holiday mode'),
        field('Play before a move break (minutes)', h('input', { type: 'number', min: 10, max: 60, value: st.holidayPlay, onchange: e => S.update(x => { x.settings.holidayPlay = Math.min(60, Math.max(10, +e.target.value || 30)); }) }), 'Tired days use two thirds of this.'),
        field('Break away from the screen (minutes)', h('input', { type: 'number', min: 5, max: 60, value: st.holidayBreak, onchange: e => S.update(x => { x.settings.holidayBreak = Math.min(60, Math.max(5, +e.target.value || 15)); }) })),
        field('Most in one day (minutes, 0 for no limit)', h('input', { type: 'number', min: 0, max: 600, step: 15, value: st.holidayDayMax, onchange: e => S.update(x => { x.settings.holidayDayMax = Math.min(600, Math.max(0, Math.round(+e.target.value || 0))); }) }), 'Counts only time she is using it. Breaks don\'t count.'),
        h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.holidayHalfRest !== false ? true : null, onchange: e => S.update(x => { x.settings.holidayHalfRest = e.target.checked; }) }), ' A short calm rest halfway through each block (the brief\'s rule: no more than 15 minutes without a break)'),
        field('Track rotation week 1 starts', h('input', { type: 'date', value: st.trackStart, onchange: e => S.update(x => { x.settings.trackStart = e.target.value; }) }), 'Safety → money → body and growing up → friendships → faith and values → repeat.')),
      movesCard(),
      card(h('h2', {}, 'Security and data'),
        h('div', { class: 'row gap wrap' },
          h('button', { class: 'btn', onclick: () => gate(() => route('settings'), true) }, 'Change PIN'),
          restore.button,
          h('button', { class: 'btn danger', onclick: async () => { if (confirm('Delete ALL Quest Buddy data on this iPad? Export a backup first.') && confirm('Really delete everything?')) { S.resetAll(); await S.clearAudio(); await forgetKey(); Lock.clear(); location.hash = '#/'; location.reload(); } } }, 'Delete all data')),
        restore.box,
        h('p', { class: 'muted small' }, 'What\'s stored: goals, quests, chores, first names (optional), energy check-ins, help levels, her answers as text, and notes from the team. No date of birth, NDIS number, diagnosis or address. Her art and the names she chose are kept here too. Nothing about her leaves this iPad unless you export it. The weather request sends only the area you picked. If you add an end video, YouTube sees that it was played.')),
    ];
  },
};

// ---------- weekend and holiday mode ----------
function holidayCard() {
  const st = S.get().settings, d = S.day(), on = H.on(), mins = Math.round(d.hUsed || 0), t = n => (n >= 60 ? `${Math.floor(n / 60)} h ${n % 60} min` : `${n} min`);
  return card(h('h2', {}, 'Weekend and holiday mode'),
    h('p', { class: 'muted' }, `Instead of two short sittings, she plays in ${st.holidayPlay}-minute blocks. Then the app asks her to get up and move, and locks for a ${st.holidayBreak}-minute break before she can carry on. Stories, Explore, games and the quest are longer, and the big quest comes every day.`),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.holidayMode ? true : null, onchange: e => { S.update(x => { x.settings.holidayMode = e.target.checked; }); route('today'); } }), ' On now (school holidays)'),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.holidayWeekends ? true : null, onchange: e => { S.update(x => { x.settings.holidayWeekends = e.target.checked; }); route('today'); } }), ' Turn on by itself every Saturday and Sunday'),
    on ? h('div', { class: 'facts' },
      h('div', {}, h('b', {}, 'Today: '), `${t(mins)} used${H.dayMax() ? ` of ${t(H.dayMax())}` : ''} · ${d.hBreaks || 0} move break${d.hBreaks === 1 ? '' : 's'}`),
      H.resting() ? h('div', {}, h('b', {}, 'On a break until '), fmtTime(new Date(d.hBreakUntil).toISOString()), ' ', h('button', { class: 'btn', onclick: () => { H.endBreak(); toast('Break ended'); route('today'); } }, 'End the break now')) : null,
      H.dayDone() ? h('div', {}, h('b', {}, 'Done for today. '), h('button', { class: 'btn', onclick: () => { H.extend(30); toast('30 more minutes'); route('today'); } }, 'Give 30 more minutes')) : null) : null,
    H.moves().length ? null : h('p', { class: 'warn-text' }, 'No moves ticked yet, so breaks just ask her to put the iPad down and find a grown-up. ', h('a', { href: '#/parent/settings' }, 'Choose moves in Settings')));
}
function movesCard() {
  const st = S.get().settings, list = st.moves || [];
  const save = () => S.update(x => { x.settings.moves = list; });
  return card(h('h2', {}, 'Moves for holiday-mode breaks'),
    h('p', { class: 'muted' }, 'At each break the voice reads two ticked moves, a different pair each time. These start switched on. Ask her exercise physiologist or play physio to review them, and untick or reword any they don't agree with. A grown-up stays close.'),
    list.map((m, i) => h('div', { class: 'move-row' },
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: m.ok ? true : null, onchange: e => { m.ok = e.target.checked; save(); } }), ' Use'),
      h('input', { value: m.show, 'aria-label': 'Short name', onchange: e => { m.show = e.target.value.trim() || m.show; save(); } }),
      h('textarea', { rows: 2, 'aria-label': 'What the voice says', onchange: e => { m.say = e.target.value.trim() || m.say; save(); } }, m.say),
      h('button', { class: 'btn small danger', onclick: () => { list.splice(i, 1); save(); route('settings'); } }, 'Remove'))),
    h('button', { class: 'btn', onclick: () => { list.push({ id: S.uid('m'), icon: 'star', show: 'New move', say: 'Describe the move in one or two short sentences.', ok: false }); save(); route('settings'); } }, 'Add a move'),
    h('p', { class: 'muted small' }, 'Moves you write or change are read by the iPad voice, not the recorded one.'));
}

// ---------- helpers ----------
function setupChecklist() {
  const s = S.get();
  const items = [
    ['Approve at least one morning quest', P.approved('morning').length > 0, '#/parent/quests'],
    ['Approve at least one after-school quest', P.approved('afternoon').length > 0, '#/parent/quests'],
    ['Replace placeholder goals with current goals', !s.goals.some(g => g.status === 'placeholder'), '#/parent/goals'],
    ['Record a baseline for each goal', s.goals.filter(g => g.status === 'current').length > 0 && s.goals.filter(g => g.status === 'current').every(g => g.baseline), '#/parent/goals'],
    ['Set her 2–3 chores', !s.chores.some(c => /\((OT )?to choose\)/.test(c.title)), '#/parent/roster'],
    ['Choose your area for the weather', !!s.settings.place, '#/parent/settings'],
    ['Set tonight\'s book', !!s.book.title, '#/parent/story'],
    ['Test the voice and microphone', !!s.settings.micTested, '#/parent/settings'],
    ['Add Quest Buddy to the Home Screen (Share → Add to Home Screen)', matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, null],
  ];
  const left = items.filter(i => !i[1]).length;
  if (!left) return null;
  return card(h('h2', {}, `Setup: ${items.length - left} of ${items.length} done`),
    h('ul', { class: 'checklist' }, items.map(([t, done, href]) => h('li', { class: done ? 'done' : '' }, done ? '✓ ' : '○ ', href && !done ? h('a', { href }, t) : t))));
}

function approve(q) {
  const problems = [];
  if (q.goalId && !S.get().goals.find(g => g.id === q.goalId)) problems.push('pick a goal');
  if (!q.steps.length) problems.push('add at least one step');
  if (problems.length) return toast('Before approving: ' + problems.join(', '));
  if (q.safety === 'therapist' && !confirm('This quest needs an exercise physiologist or physio to approve it. Have they approved it?')) return;
  if (q.safety === 'adult-kitchen' && !confirm('This quest uses the kitchen. An adult must supervise every time. Approve?')) return;
  S.update(() => { q.status = 'approved'; q.approvedOn = S.today(); });
  route('quests');
}

function preview(q) {
  V.unlock();
  const lines = [q.intro, ...q.steps.map(s => s.say)].filter(Boolean);
  (async () => { for (const l of lines) await V.speak(l); })();
}

function archivedList() {
  const qs = S.get().quests.filter(q => q.status === 'archived');
  if (!qs.length) return null;
  return card(h('h3', {}, 'Archived'), qs.map(q => h('div', { class: 'row between' }, h('span', {}, q.title), h('button', { class: 'btn', onclick: () => { S.update(() => { q.status = 'draft'; }); route('quests'); } }, 'Restore'))));
}

function questEditor(id) {
  const s = S.get();
  const isNew = id === 'new';
  const q = isNew ? { id: S.uid('q'), title: '', icon: '⭐', touchpoint: 'afternoon', track: 'core', goalId: s.goals[0]?.id, supportId: 'sw', stretch: false, safety: 'none', intro: '', steps: [{ say: '', show: '', icon: '', core: true }], status: 'draft', source: 'parent' }
    : JSON.parse(JSON.stringify(s.quests.find(x => x.id === id) || {}));
  if (!q.id) return card(h('p', {}, 'Quest not found.'));
  const stepsBox = h('div', { class: 'steps' });
  const drawSteps = () => {
    stepsBox.replaceChildren(...q.steps.map((st, i) => h('div', { class: 'step-edit' },
      h('div', { class: 'row between' }, h('b', {}, `Step ${i + 1}`), h('div', { class: 'row gap' },
        i > 0 ? h('button', { class: 'btn sm', onclick: () => { [q.steps[i - 1], q.steps[i]] = [q.steps[i], q.steps[i - 1]]; drawSteps(); } }, '↑') : null,
        h('button', { class: 'btn sm', onclick: () => { q.steps.splice(i, 1); drawSteps(); } }, 'Remove'))),
      field('The voice says', h('textarea', { rows: 2, oninput: e => { st.say = e.target.value; } }, st.say)),
      field('On screen (max 5 words)', h('input', { value: st.show, maxlength: 40, oninput: e => { st.show = e.target.value; } })),
      field('Picture (emoji)', h('input', { value: st.icon || '', maxlength: 4, oninput: e => { st.icon = e.target.value; } })),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.core !== false ? true : null, onchange: e => { st.core = e.target.checked; } }), ' Keep on tired days'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: st.ask ? true : null, onchange: e => { st.ask = e.target.checked; drawSteps(); } }), ' She answers out loud (her idea first)'),
      !st.ask ? field('If she needs help, the voice says (optional)', h('textarea', { rows: 2, oninput: e => { st.hint = e.target.value; } }, st.hint || '')) : null,
      st.ask ? field('Ideas shown only after thinking time (optional, comma-separated)', h('input', { value: (st.ideas || []).join(', '), oninput: e => { st.ideas = e.target.value.split(',').map(x => x.trim()).filter(Boolean); } })) : null)));
  };
  drawSteps();
  const inp = (k, attrs = {}) => h('input', { value: q[k] || '', oninput: e => { q[k] = e.target.value; }, ...attrs });
  const goals = s.goals.filter(g => g.status !== 'archived' && g.status !== 'history');
  return [
    card(h('div', { class: 'row between' }, h('h2', {}, isNew ? 'New quest' : 'Edit quest'), h('a', { class: 'btn', href: '#/parent/quests' }, 'Cancel')),
      q.gap ? h('div', { class: 'gap' }, '⚠ ' + q.gap) : null,
      field('Title (1–3 words)', inp('title', { maxlength: 30 })),
      field('Picture (emoji)', inp('icon', { maxlength: 4 })),
      field('When', select(TOUCHPOINTS.filter(t => t.id !== 'evening').map(t => [t.id, t.name === 'Quest' ? 'After school' : t.name]), q.touchpoint, v => { q.touchpoint = v; })),
      field('Track', select([['core', 'Daily living (every week)'], ...TRACKS.map(t => [t.id, t.name + ' week']), ['science', 'Science experiment']], q.track, v => { q.track = v; })),
      field('Goal', select([['', 'No NDIS goal'], ...goals.map(g => [g.id, g.text])], q.goalId || '', v => { q.goalId = v || null; })),
      field('Support behind it', select(SUPPORTS.map(x => [x.id, x.name]), q.supportId, v => { q.supportId = v; })),
      field('Safety', select([['none', 'No special safety'], ['adult-kitchen', 'Kitchen: heat or sharp tools, adult required'], ['therapist', 'Movement or water: physio / EP approval, supervised']], q.safety, v => { q.safety = v; })),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: q.stretch ? true : null, onchange: e => { q.stretch = e.target.checked; } }), ' Stretch quest (rewarded for trying; skipped on tired days)'),
      field('Intro', h('textarea', { rows: 2, oninput: e => { q.intro = e.target.value; } }, q.intro || '')),
      field('Gap / note to fill', h('textarea', { rows: 2, oninput: e => { q.gap = e.target.value; } }, q.gap || ''))),
    card(h('h3', {}, 'Steps (one screen each)'), stepsBox,
      h('button', { class: 'btn', onclick: () => { q.steps.push({ say: '', show: '', icon: '', core: true }); drawSteps(); } }, '+ Add step')),
    card(h('div', { class: 'row gap wrap' },
      h('button', { class: 'btn primary', onclick: () => {
        q.title = (q.title || '').trim();
        q.steps = q.steps.filter(st => (st.say || '').trim() || (st.show || '').trim()).map(st => ({ ...st, show: st.show || st.say.split(' ').slice(0, 5).join(' '), say: st.say || st.show }));
        if (!q.title) return toast('Give it a title');
        const long = q.steps.find(st => st.show.trim().split(/\s+/).length > 5);
        if (long) return toast(`"${long.show}" is more than 5 words. Shorten it.`);
        q.edited = true;
        S.update(st => {
          const i = st.quests.findIndex(x => x.id === q.id);
          if (i >= 0) { const wasApproved = st.quests[i].status === 'approved'; st.quests[i] = q; if (wasApproved && !isNew) q.status = 'approved'; }
          else st.quests.push(q);
        });
        toast('Saved'); location.hash = '#/parent/quests';
      } }, 'Save'),
      !isNew ? h('button', { class: 'btn', onclick: () => preview(q) }, '🔊 Preview') : null,
      !isNew ? h('button', { class: 'btn danger', onclick: () => { S.update(st => { st.quests.find(x => x.id === q.id).status = 'archived'; }); location.hash = '#/parent/quests'; } }, 'Archive') : null)),
  ];
}

function choreEditor(c) {
  const s = S.get();
  return h('div', { class: 'chore-edit' },
    select(s.kids.map(k => [k.id, kidName(k)]), c.kidId, v => { S.update(() => { c.kidId = v; }); route('roster'); }),
    h('input', { value: c.icon || '', maxlength: 4, class: 'emoji-in', onchange: e => S.update(() => { c.icon = e.target.value; }) }),
    h('input', { value: c.title, onchange: e => S.update(() => { c.title = e.target.value.trim(); }) }),
    select([['morning', 'Morning'], ['afternoon', 'After school'], ['any', 'Any time']], c.when, v => S.update(() => { c.when = v; })),
    h('input', { type: 'number', step: '0.05', min: 0, placeholder: '$', class: 'money-in', value: c.value != null ? (c.value / 100).toFixed(2) : '', onchange: e => S.update(() => { c.value = e.target.value === '' ? null : Math.round(+e.target.value * 100); }) }),
    h('button', { class: 'btn sm', onclick: () => { S.update(st => { st.chores = st.chores.filter(x => x.id !== c.id); }); route('roster'); } }, '✕'));
}

function entryRow(e) {
  const help = HELP.find(x => x.id === e.help);
  const row = h('div', { class: 'entry' },
    h('div', { class: 'row between' }, h('b', {}, e.kind === 'input' ? `${roleName(e.role)}: ${typeName(e.type)}` : e.kind === 'recall' ? '📖 Recall' : e.kind === 'topic' ? 'Topic: ' + e.question : e.kind === 'writing' ? 'Writing · ' + e.title : e.kind === 'play' ? 'Play · ' + e.title : e.kind === 'break' ? 'Break' : e.title),
      h('span', { class: 'muted small' }, `${fmtDate(e.date)} ${fmtTime(e.ts)}`)),
    h('div', { class: 'muted small' }, [e.goalId || e.kind === 'quest' ? goalName(e.goalId) : null, e.kind === 'quest' ? `help from a person: ${help ? help.label : 'not logged'}${e.buddyHints ? `, app hints (not counted): ${e.buddyHints}` : ''}` : null, ['recall', 'topic'].includes(e.kind) ? `recall: ${e.recall || 'not rated'}` : null, e.outcome, e.energy ? `energy: ${e.energy}` : null].filter(Boolean).join(' · ')),
    (e.answers || []).filter(a => a.text || a.audioId).map(a => h('div', { class: 'said' }, a.prompt ? h('span', { class: 'muted' }, a.prompt + ': ') : null, a.text ? `“${a.text}”` : null,
      a.audioId ? h('button', { class: 'btn sm', onclick: async () => { const b = await S.getAudio(a.audioId); if (!b) return toast('Recording expired'); new Audio(URL.createObjectURL(b)).play(); } }, '▶ Play') : null)),
    e.note || e.text ? h('div', { class: 'note-text' }, e.note || e.text) : null);
  return row;
}

function startCard() {
  const w = Start.window();
  return card(h('h2', {}, 'Her starting point'),
    h('p', {}, w ? `${fmtDate(w.from)} to ${fmtDate(w.to)}${w.over ? '.' : '. Still being recorded.'}` : 'Starts on the first day she uses the app.'),
    h('p', { class: 'muted' }, 'Her first two weeks show how much help she needs now. The report compares everything after with these dates. Only help from a person counts. The app\'s own hints are kept apart.'),
    field('Start it on a different day', h('input', { type: 'date', value: S.get().settings.startDate || '', max: S.today(), onchange: e => { S.update(s => { s.settings.startDate = e.target.value; }); route('log'); } }), 'Only if someone else used her side first. Clear it to go back to her first day.'));
}

function trialCard() {
  const go = sit => { if (!S.startTrial(sit)) return toast('No room on this iPad for a trial.'); location.hash = '#/'; location.reload(); };
  return card(h('h2', {}, 'Try a session yourself'), h('p', { class: 'muted' }, 'It runs just as she will see it, on a copy. Nothing you do goes in her log. An orange bar stays on screen until you tap End trial.'),
    h('div', { class: 'row gap wrap' }, h('button', { class: 'btn', onclick: () => go('am') }, 'Try the morning'), h('button', { class: 'btn', onclick: () => go('pm') }, 'Try after school')));
}

function summaryCard() {
  const s = S.get();
  const q = s.log.filter(e => e.kind === 'quest');
  const goals = s.goals.filter(g => g.status !== 'archived');
  const rows = goals.map(g => {
    const es = q.filter(e => e.goalId === g.id);
    const last14 = es.filter(e => e.date >= daysAgo(14));
    const indep = x => x.filter(e => e.help === 'own' || e.help === 'supervision').length;
    return [g.text, es.length, `${indep(es)}/${es.filter(e => e.help).length}`, `${indep(last14)}/${last14.filter(e => e.help).length}`];
  });
  const sup = SUPPORTS.map(x => [x.name, q.filter(e => e.supportId === x.id).length, q.filter(e => e.deliveredBy === x.id).length]).filter(r => r[1] || r[2]);
  return card(h('h2', {}, 'Summary'),
    h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Goal', 'Quests', 'Own or supervised (all)', 'Own or supervised (last 14 days)'].map(x => h('th', {}, x)))),
      h('tbody', {}, rows.map(r => h('tr', {}, r.map(c => h('td', {}, c)))))),
    sup.length ? h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Support', 'Quests designed', 'Sessions run'].map(x => h('th', {}, x)))), h('tbody', {}, sup.map(r => h('tr', {}, r.map(c => h('td', {}, c)))))) : null);
}

function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return S.today(d); }

// ---------- 2-minute input codes ----------
const ROLES = { sw: 'Support worker', teacher: 'Teacher', ls: 'Learning support', ot: 'OT', ep: 'Exercise physiology', physio: 'Play physio', psych: 'Psychology', music: 'Music therapy', other: 'Other' };
const TYPES = { win: 'Win', struggle: 'Struggle', homework: 'Homework', idea: 'Quest idea', session: 'Session note' };
const roleName = r => ROLES[r] || r || 'Unknown';
const typeName = t => TYPES[t] || t || 'Note';
const ROLE_TO_SUPPORT = { sw: 'sw', teacher: 'school', ls: 'school', ot: 'ot', ep: 'ep', physio: 'physio', psych: 'psych', music: 'music' };

export function importCodes(text) {
  const codes = (text || '').match(/QB1\.[A-Za-z0-9_-]+/g) || [];
  let n = 0;
  S.update(s => {
    for (const c of codes) {
      try {
        const p = JSON.parse(b64d(c.slice(4)));
        const key = c.slice(4, 40);
        if (s.inbox.some(i => i.key === key)) continue; // already imported
        s.inbox.push({ id: S.uid('i'), key, role: p.r, type: p.t, goalId: p.g || null, text: String(p.x || '').slice(0, 1000), date: p.d || S.today(), receivedAt: new Date().toISOString(), status: 'new' });
        n++;
      } catch (e) {}
    }
  });
  return n;
}

function acceptInput(it) {
  if (it.type === 'idea') {
    const q = { id: S.uid('q'), title: it.text.split(/\s+/).slice(0, 3).join(' '), icon: '⭐', touchpoint: 'afternoon', track: 'core', goalId: it.goalId || S.get().goals[0]?.id, supportId: ROLE_TO_SUPPORT[it.role] || 'sw', stretch: false, safety: ['ep', 'physio'].includes(it.role) ? 'therapist' : 'none', intro: '', steps: [{ say: '', show: '', icon: '', core: true }], status: 'draft', source: roleName(it.role), gap: `Idea from ${roleName(it.role)}: "${it.text}"` };
    S.update(s => { s.quests.push(q); it.status = 'accepted'; });
    location.hash = `#/parent/edit/${q.id}`;
    return;
  }
  S.update(s => { it.status = 'accepted'; });
  S.addLog({ kind: 'input', date: it.date, role: it.role, type: it.type, goalId: it.goalId, supportId: ROLE_TO_SUPPORT[it.role] || null, text: it.text, energy: (S.get().days[it.date] || {}).energy || null });
  route('inbox');
}

export { ROLES, TYPES };
