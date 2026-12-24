// Her starting point: the first two weeks she uses the app. Everything later is compared with these real dates.
import * as S from './store.js';
import { HELP } from './content.js';

export const DAYS = 14;
const MINE = ['quest', 'play', 'topic', 'today', 'writing', 'recall', 'everyday'];
const shift = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return S.today(x); };

// { from, to, over }, or null before her first day. Days from before this version don't count, because the app was different.
export function window() {
  const s = S.get(), first = s.log.filter(e => MINE.includes(e.kind) && !e.skipped && e.date >= s.since).map(e => e.date).sort()[0], from = s.settings.startDate || first;
  if (!from) return null; const to = shift(from, DAYS - 1); return { from, to, over: S.today() > to };
}
export function period(date) { const w = window(); return !w ? '' : date < w.from ? 'before starting point' : date <= w.to ? 'starting point' : 'after starting point'; }

// Counts of help from a person for a list of quests, split into the starting point and since. The app's own hints are never in here.
export function compare(quests) {
  const count = es => ({ n: es.length, rated: es.filter(e => e.help).length, by: HELP.map(x => [x.label, es.filter(e => e.help === x.id).length]).filter(r => r[1]) });
  return { start: count(quests.filter(e => period(e.date) === 'starting point')), since: count(quests.filter(e => period(e.date) === 'after starting point')) };
}
