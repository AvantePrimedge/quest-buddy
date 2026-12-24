// How every day opens: she works out the day, the date and the weather, then what she'll need.
// Her idea first, by voice. Choices appear after some thinking time. A miss gets a clue, never a "wrong".
import * as S from './store.js';
import * as V from './voice.js';
import * as FX from './fx.js';
import * as W from './weather.js';
import * as Lv from './levels.js';
import { layer, big, leave, backdrop } from './adventure.js';
import { MIC } from './kid.js';
import { pic } from './stage.js';
import { h } from './ui.js';

const say = t => V.speak(t), wait = ms => new Promise(r => setTimeout(r, ms));
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const FIRSTS = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth', 'fifteenth', 'sixteenth', 'seventeenth', 'eighteenth', 'nineteenth'];
const tens = n => (n < 30 ? 'twenty' : 'thirty');
export const ordinal = n => (n < 20 ? FIRSTS[n] : n % 10 ? `${tens(n)}-${FIRSTS[n % 10]}` : n === 20 ? 'twentieth' : 'thirtieth');
const cardinal = n => (n < 20 ? ONES[n] : n % 10 ? `${tens(n)}-${ONES[n % 10]}` : tens(n));
const plain = t => ` ${t.toLowerCase().replace(/[^a-z0-9]+/g, ' ')} `;
export const hearDay = t => { const x = plain(t), i = DAYS.findIndex(d => x.includes(` ${d.toLowerCase()} `)); return i < 0 ? null : i; };
export function hearDate(t) { // "24", "the 24th", "twenty fourth" and "twenty four" all work
  const x = plain(t), m = /\D(\d{1,2})(st|nd|rd|th)?\s/.exec(x); if (m && +m[1] >= 1 && +m[1] <= 31) return +m[1];
  for (let n = 31; n; n--) if (x.includes(plain(ordinal(n))) || x.includes(plain(cardinal(n)))) return n; return null;
}
const WORDS = { sunny: /sun|clear|fine|hot/, stormy: /storm|thunder|lightning/, rainy: /rain|wet|shower/, cloudy: /cloud|grey|gray/, windy: /wind/, snowy: /snow/ };
export const hearWeather = t => Object.keys(WORDS).find(k => WORDS[k].test(t.toLowerCase())) || null;

// One question. right: the answer, or null when anything she says is fine. Resolves with { value, help }.
// help: own (said it herself), choices (picked from three), hint (after a clue), told, seen (no right answer), skipped.
function ask({ title, text, show, top, options, right, parse, clue, tell }) {
  return new Promise(resolve => {
    leave(); backdrop(); let ctl = null, misses = 0, over = false, shown = false, timer = 0;
    const picks = h('div', { class: 'picks hidden' }), hint = h('div', { class: 'mid-word' }, 'Tap and talk'), mic = h('button', { class: 'mic', 'aria-label': 'Tap and talk', html: MIC }), skip = h('button', { class: 'btn-small hidden', onclick: () => end(null, 'skipped') }, 'Skip');
    const here = () => document.body.contains(mic), end = (value, help) => { if (over) return; over = true; clearTimeout(timer); if (ctl) ctl.stop(); V.stopSpeaking(); resolve({ value, help }); };
    const reveal = () => { if (over) return; shown = true; picks.classList.remove('hidden'); skip.classList.remove('hidden'); };
    const answer = async (v, tapped) => {
      if (over) return; if (right === null) return end(v, 'seen'); if (v === right) return end(v, misses ? 'hint' : tapped || shown ? 'choices' : 'own');
      FX.play('soft'); misses++; reveal(); const b = picks.querySelector(`[data-v="${v}"]`); if (b) b.classList.add('away');
      if (misses > 1) { over = true; await say(tell); return resolve({ value: right, help: 'told' }); } say(clue);
    };
    options.forEach(o => picks.append(h('button', { class: 'pick' + (o.pic ? '' : ' word'), 'data-v': o.v, onclick: () => { if (ctl) { ctl.stop(); ctl = null; } answer(o.v, true); } }, o.pic ? pic(o.pic, 100) : null, h('span', {}, o.label))));
    mic.onclick = () => {
      if (over) return; if (ctl) return ctl.stop(); V.stopSpeaking(); mic.classList.add('listening'); hint.textContent = "I'm listening…";
      const mine = ctl = V.listen({ allowRecording: false, maxMs: 7000, onPartial: t => { hint.textContent = t; }, onDone: r => { if (ctl !== mine || !here()) return; ctl = null; mic.classList.remove('listening'); const v = parse(r.text || ''); hint.textContent = r.text || 'Tap and talk'; if (v === null) { reveal(); return say("I didn't catch that. Try again, or pick one."); } answer(v, false); } });
    };
    layer({ title, cls: 'veil today', again: () => say(text), mid: [top, h('div', { class: 'big-word' }, show), mic, hint, picks], foot: skip });
    say(text); timer = setTimeout(() => { if (here()) reveal(); }, S.get().settings.thinkSeconds * 1000);
  });
}
async function good(title, mid, text) { leave(); backdrop(); FX.play('win'); layer({ title, cls: 'veil today', mid }); await say(text); await wait(500); }
const calendar = (month, n) => h('div', { class: 'cal', 'aria-hidden': 'true' }, h('b', {}, month), h('span', {}, n));
const few = (at, count, wrap) => { const from = -Math.floor(Math.random() * count); return Array.from({ length: count }, (_, i) => wrap(at + from + i)); };
const dayOption = x => ({ v: (x + 7) % 7, label: DAYS[(x + 7) % 7] });
export const hearMonth = t => { const x = plain(t), i = MONTHS.findIndex(m => x.includes(` ${m.toLowerCase()} `)); return i < 0 ? null : i; };
export const hearCount = t => { const m = /\b([1-5])\b/.exec(t); if (m) return +m[1]; const x = plain(t); for (let n = 5; n; n--) if (x.includes(` ${ONES[n]} `)) return n; return null; };

export async function start(next) {
  const now = new Date(), day = now.getDay(), date = now.getDate(), month = MONTHS[now.getMonth()], before = new Date(now); before.setDate(date - 1); const coming = W.forecast(), L = Lv.level('today'), many = L === 1 ? 3 : 4, out = { level: L };
  const go = async fn => { const r = await fn(); return S.today() === S.today(now) ? r : null; };
  let r = await go(() => ask({ title: 'Today', text: 'What day is it today?', show: 'What day is it?', top: pic('sunrise', 150), right: day, parse: hearDay, options: few(day, many, dayOption), clue: `Yesterday was ${DAYS[before.getDay()]}. Try again.`, tell: `Today is ${DAYS[day]}.` }));
  out.dayHelp = r.help; await good('Today', [pic('sunrise', 190), h('div', { class: 'big-word' }, DAYS[day])], r.help === 'told' ? '' : `Today is ${DAYS[day]}.`);
  if (L > 1) { const t = (day + 1) % 7; r = await ask({ title: DAYS[day], text: 'What day is it tomorrow?', show: 'What day is tomorrow?', top: pic('moon', 150), right: t, parse: hearDay, options: few(t, many, dayOption), clue: `Today is ${DAYS[day]}. Try again.`, tell: `Tomorrow is ${DAYS[t]}.` }); out.tomorrowHelp = r.help; if (r.help !== 'told') await good(DAYS[day], [pic('moon', 170), h('div', { class: 'big-word' }, DAYS[t])], `Tomorrow is ${DAYS[t]}.`); }
  if (L > 3 && day > 0 && day < 6) { const n = 6 - day; r = await ask({ title: DAYS[day], text: 'How many days until Saturday?', show: 'Days until Saturday?', top: null, right: n, parse: hearCount, options: [1, 2, 3, 4, 5].map(v => ({ v, label: String(v) })), clue: `Today is ${DAYS[day]}. Count the days. Try again.`, tell: n === 1 ? 'Saturday is tomorrow.' : `Saturday is in ${ONES[n]} days.` }); out.countHelp = r.help; }
  if (L > 2) { const m = now.getMonth(); r = await ask({ title: DAYS[day], text: 'What month is it?', show: 'What month is it?', top: pic('sunrise', 150), right: m, parse: hearMonth, options: few(m, many, x => ({ v: (x + 12) % 12, label: MONTHS[(x + 12) % 12] })), clue: `Last month was ${MONTHS[(m + 11) % 12]}. Try again.`, tell: `It's ${month}.` }); out.monthHelp = r.help; }
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(), low = Math.max(1, Math.min(last - many + 1, date - Math.floor(Math.random() * many)));
  r = await ask({ title: DAYS[day], text: L > 2 ? 'What is the date?' : `It's ${month}. What is the date?`, show: 'What is the date?', top: calendar(month, '?'), right: date, parse: hearDate, options: Array.from({ length: many }, (_, i) => ({ v: low + i, label: String(low + i) })), clue: `Yesterday was the ${ordinal(before.getDate())}. Try again.`, tell: `It's the ${ordinal(date)}.` });
  out.dateHelp = r.help; await good(DAYS[day], [calendar(month, date), h('div', { class: 'big-word' }, `${date} ${month}`)], r.help === 'told' ? '' : `It's the ${ordinal(date)}.`);
  const f = await Promise.race([coming, wait(2500).then(() => null)]), all = Object.keys(W.KINDS), opt = k => ({ v: k, label: W.KINDS[k].name, pic: W.KINDS[k].pic });
  const credit = h('a', { class: 'credit', href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener noreferrer' }, 'Weather data by Open-Meteo.com');
  if (f) {
    const others = all.filter(k => k !== f.kind && k !== 'snowy').sort(() => Math.random() - .5).slice(0, many - 1), sky = () => h('div', { class: 'sky' }, pic(W.KINDS[f.kind].pic, 130), h('b', {}, `${f.max}°`));
    r = await ask({ title: 'Weather', text: "Here is today's forecast. What will the weather be?", show: "What's the weather?", top: h('div', {}, sky(), credit), right: f.kind, parse: hearWeather, options: [f.kind, ...others].sort(() => Math.random() - .5).map(opt), clue: 'Look at the picture. Try again.', tell: `It will be ${f.kind}.` });
    out.weatherHelp = r.help; await good('Weather', [sky(), h('div', { class: 'big-word' }, `${W.KINDS[f.kind].name} and ${W.feel(f.max)}`), credit.cloneNode(true)], `${r.help === 'told' ? '' : `It will be ${f.kind}. `}And it will be ${W.feel(f.max)}.`);
  } else {
    r = await ask({ title: 'Weather', text: 'Look outside. What is the weather like?', show: 'Look outside', top: pic('eye', 150), right: null, parse: hearWeather, options: ['sunny', 'cloudy', 'rainy', 'windy'].map(opt) });
    out.weatherHelp = r.help; out.saw = r.value; if (r.value) await good('Weather', [pic(W.KINDS[r.value].pic, 230), h('div', { class: 'big-word' }, W.KINDS[r.value].name)], 'Thanks for looking.');
  }
  const kind = f ? f.kind : r.value; out.need = await need(kind, f && W.feel(f.max));
  const helps = [out.dayHelp, out.dateHelp]; if (helps.every(x => x === 'own')) Lv.scored('today', true); else if (helps.some(x => x === 'hint' || x === 'told')) Lv.scored('today', false); // picking from choices moves nothing: the iPad may not have heard her
  S.update(() => { S.day().today = { ...out, kind, at: new Date().toISOString() }; }); S.addLog({ kind: 'today', title: 'Day, date and weather', touchpoint: new Date().getHours() < 12 ? 'morning' : 'afternoon', ...out, outcome: 'done', note: `Help shown by the app: day ${out.dayHelp}, date ${out.dateHelp}, weather ${out.weatherHelp}. She chose: ${out.need.join(', ') || 'nothing'}.` });
  next();
}
// What will she need? Any choice is fine. The buddy adds one tip that fits the weather.
const NEED = [['hat', 'Hat'], ['drink', 'Water'], ['umbrella', 'Umbrella'], ['shirt', 'Jumper']];
const tip = (k, feel) => (k === 'stormy' ? 'Storms today. Stay inside when you hear thunder.' : k === 'rainy' ? 'Rain today. Take an umbrella.' : feel === 'cold' || k === 'snowy' ? "It's cold. Wear something warm." : k === 'sunny' || feel === 'hot' ? 'Take a hat and some water.' : 'Take some water with you.');
function need(kind, feel) {
  return new Promise(resolve => {
    leave(); backdrop(); const got = new Set(), text = 'What will you need today?', next = big('Next', async () => { next.disabled = true; await say(tip(kind, feel)); resolve([...got]); });
    layer({ title: 'Get ready', cls: 'veil today', again: () => say(text), mid: [kind ? pic(W.KINDS[kind].pic, 150) : null, h('div', { class: 'big-word' }, 'What will you need?'), h('div', { class: 'picks' }, NEED.map(([p, l]) => h('button', { class: 'pick', 'aria-pressed': 'false', onclick: e => { const on = !got.has(l); on ? got.add(l) : got.delete(l); FX.play('pop'); e.currentTarget.classList.toggle('sel', on); e.currentTarget.setAttribute('aria-pressed', on); } }, pic(p, 110), h('span', {}, l))))], foot: next });
    say(text);
  });
}
