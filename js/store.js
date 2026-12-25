// Local-only data store. Everything lives on this iPad.
// Text data: localStorage (JSON). Voice recordings (fallback only): IndexedDB.
import { starterGoals, starterQuests, starterKids, starterChores, DEFAULT_MOVES } from './content.js';

const KEY = 'questbuddy.v1';
export const SCHEMA = 1;

export function uid(p = 'x') {
  return p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function today(d = new Date()) {
  const z = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

function mondayOf(d = new Date()) {
  const m = new Date(d); const wd = (m.getDay() + 6) % 7; m.setDate(m.getDate() - wd); return today(m);
}

function fresh() {
  return {
    schema: SCHEMA,
    createdAt: new Date().toISOString(),
    settings: {
      pinHash: null,
      nickname: '',            // what the voice calls her (optional)
      girls: null,             // the two girls she styles: [{ name, style, hair, skin, colour }, her sister]. null until she makes them
      voice: { provider: 'clips', voiceURI: '', rate: 0.9 }, // 'clips' = recorded natural voice, 'browser' = iPad voice
      playMinutes: 10, questMinutes: 12, surpriseMinutes: 5, bigMinutes: 25, music: true, endVideo: '',
      splitDay: true, afternoonFrom: 12, morningMinutes: 7, // two sittings: about 15 minutes in the morning (7 of play), about 35 after school
      place: '',               // area for the weather forecast, picked by a parent
      thinkSeconds: 10,        // her idea first: options appear only after this
      breakMinutes: 15,
      saveAudio: 'fallback',   // 'fallback' = only when speech-to-text is unavailable, 'never'
      audioKeepDays: 30,
      holidayMode: false,      // weekend and holiday mode (holiday.js): play in blocks, move, then a break away from the screen. The big quest every day
      holidayWeekends: false,  // turn it on by itself every Saturday and Sunday
      holidayPlay: 30, holidayBreak: 15, holidayDayMax: 180, holidayHalfRest: true, // minutes; day max 0 = no limit
      moves: DEFAULT_MOVES.map(m => ({ ...m })),
      trackStart: mondayOf(),  // week 1 of the rotation
      trackOverride: null,
      fundingAsk: '',
      recallGoalId: 'g4',     // morning recall answers count toward this goal
      startDate: '',           // first day of her starting point, when a parent sets it by hand
    },
    kids: starterKids(),
    goals: starterGoals(),
    quests: starterQuests(),
    chores: starterChores(),
    choreTicks: {},            // { 'YYYY-MM-DD': { choreId: true } }
    book: { title: '', chapter: '', questions: [], setOn: null },
    days: {},                  // { date: { energy, audible, sessions, sit: {am}, topic, idea, played, games, use: {am, pm}, q: quest in progress, pearl } }
    log: [],
    inbox: [],
    world: [],
    adv: { pearls: {}, crew: [], art: [], packs: {}, seen: {}, levels: {}, known: {}, open: {} }, // her worlds. known: Explore facts she has met. open: worlds a parent opened early
    plan: { weeks: {}, topics: {}, everyday: [], voice: {}, writing: { count: 4, goalId: null } }, // topic per week (keyed by its Monday), parent-written topics, everyday topics, lines recorded in a parent's voice, writing pages
    since: today(),            // the day this version arrived on this iPad
    deviceId: uid('d'),        // with each record's own id and time, lets two copies be merged one day
  };
}

let state = null;
const listeners = new Set();

export function load() {
  const t = readTrial(); if (t) { trialOn = { at: t.at, sit: t.sit }; state = migrate(t.state); return state; }
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? migrate(JSON.parse(raw)) : fresh();
  } catch (e) {
    console.error('load failed', e);
    state = fresh();
  }
  return state;
}

function migrate(s) {
  const base = fresh();
  // shallow-merge missing keys so older saves keep working when fields are added
  for (const k of Object.keys(base)) if (s[k] === undefined) s[k] = base[k];
  for (const k of Object.keys(base.settings)) if (s.settings[k] === undefined) s.settings[k] = base.settings[k];
  if (s.settings.buddy) { // saved before the two girls: she makes them the first time she opens this version. Everything else is kept.
    if (!('kind' in s.settings.buddy)) s.settings.voice.provider = 'clips';
    delete s.settings.buddy;
  }
  for (const k of Object.keys(base.adv)) if (s.adv[k] === undefined) s.adv[k] = base.adv[k];
  for (const k of Object.keys(base.plan)) if (s.plan[k] === undefined) s.plan[k] = base.plan[k];
  s.schema = SCHEMA;
  return s;
}

export function get() { return state || load(); }

// Preview: a parent tries her side on a copy. Nothing is saved, and the real state comes back at the end.
let kept = null;
export const previewing = () => kept !== null;
export function startPreview() { if (!kept) { kept = state; state = JSON.parse(JSON.stringify(state)); } }
export function endPreview() { if (kept) { state = kept; kept = null; } }

// Trial: a parent goes through a whole sitting as she will, on a copy kept under its own key. Her real log is never opened for writing.
// It survives a reload, and ends by itself after 3 hours so a forgotten trial can't swallow her day.
const TRIAL = 'questbuddy.trial', TRIAL_MS = 3 * 36e5;
let trialOn = null;
function readTrial() {
  try { const t = JSON.parse(localStorage.getItem(TRIAL)); if (t && Date.now() - t.at < TRIAL_MS && t.state) return t; } catch (e) {}
  localStorage.removeItem(TRIAL); return null;
}
export const trial = () => trialOn;
export const trialOver = () => !!trialOn && Date.now() - trialOn.at >= TRIAL_MS;
export function startTrial(sit) {
  const s = JSON.parse(JSON.stringify(get())), pm = sit === 'pm';
  s.days[today()] = { energy: null, audible: null, sessions: {}, ...(pm ? { today: {}, sit: { am: new Date(0).toISOString() } } : {}) };
  s.log = s.log.filter(e => e.date !== today());
  try { localStorage.setItem(TRIAL, JSON.stringify({ at: Date.now(), sit, state: s })); return true; } catch (e) { localStorage.removeItem(TRIAL); return false; }
}
export function endTrial() { localStorage.removeItem(TRIAL); trialOn = null; state = null; load(); }

export function save() {
  if (kept) return;
  if (trialOn) { try { localStorage.setItem(TRIAL, JSON.stringify({ ...trialOn, state })); } catch (e) {} return; }
  state.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) {
    alertOnce('Storage is full. Export a backup from the parent view.');
  }
  listeners.forEach(f => f(state));
}

let alerted = false;
function alertOnce(m) { if (!alerted) { alerted = true; console.warn(m); } }

export function update(fn) { fn(state); save(); }
export function onChange(f) { listeners.add(f); }

export function day(date = today()) {
  const s = get();
  if (!s.days[date]) s.days[date] = { energy: null, audible: null, sessions: {} };
  return s.days[date];
}

export function addLog(entry) {
  const s = get();
  const e = { id: uid('l'), ts: new Date().toISOString(), date: today(), energy: day().energy, ...entry };
  s.log.push(e);
  save();
  return e;
}

export function replaceAll(obj) {
  if (!obj || typeof obj !== 'object' || !obj.settings || !Array.isArray(obj.log)) throw new Error('Not a Quest Buddy backup');
  const pin = get().settings.pinHash; // this iPad keeps its own PIN, whatever the backup holds
  state = migrate(obj); state.settings.pinHash = pin;
  save();
}

export function resetAll() { state = fresh(); save(); }

export async function hashPin(pin) {
  const data = new TextEncoder().encode('qb:' + pin);
  if (crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // insecure-context fallback (local testing over http only)
  let h = 0; for (const b of data) h = (h * 31 + b) | 0; return 'w' + h;
}

export async function requestPersist() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) {}
  return false;
}

export function currentTrack(date = new Date()) {
  const s = get();
  const ids = ['safety', 'money', 'body', 'friends', 'faith'];
  if (s.settings.trackOverride) return s.settings.trackOverride;
  const start = new Date(s.settings.trackStart + 'T00:00:00');
  const weeks = Math.floor((date - start) / (7 * 864e5));
  return ids[((weeks % 5) + 5) % 5];
}

// ---------- audio (IndexedDB) ----------
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('questbuddy-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('clips');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function putAudio(id, blob) {
  if (kept || trialOn) return id;
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction('clips', 'readwrite');
    tx.objectStore('clips').put({ blob, at: Date.now() }, id);
    tx.oncomplete = () => res(id); tx.onerror = () => rej(tx.error);
  });
}
export async function getAudio(id) {
  const db = await idb();
  return new Promise((res) => {
    const r = db.transaction('clips').objectStore('clips').get(id);
    r.onsuccess = () => res(r.result ? r.result.blob : null); r.onerror = () => res(null);
  });
}
export async function pruneAudio(days) {
  try {
    const db = await idb(); const cutoff = Date.now() - days * 864e5;
    const tx = db.transaction('clips', 'readwrite'); const st = tx.objectStore('clips');
    const r = st.openCursor();
    r.onsuccess = () => { const c = r.result; if (!c) return; if (c.value.at < cutoff && !String(c.key).startsWith('own-')) c.delete(); c.continue(); };
  } catch (e) {}
}
export async function dropAudio(id) { try { const db = await idb(); db.transaction('clips', 'readwrite').objectStore('clips').delete(id); } catch (e) {} }
export async function clearAudio() {
  try { const db = await idb(); db.transaction('clips', 'readwrite').objectStore('clips').clear(); } catch (e) {}
}
