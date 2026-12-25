// Weekend and holiday mode, switched on by a parent. It replaces the usual day of two short sittings:
// she plays in blocks (30 minutes by default), then gets up and moves, then has a break away from the screen
// (15 minutes by default) before she can carry on. Stories, Explore and the quest are longer in this mode.
// A short calm rest still comes halfway through each block, so she never goes more than about 15 minutes without one.
import * as S from './store.js';

const st = () => S.get().settings;
const weekend = (d = new Date()) => d.getDay() === 0 || d.getDay() === 6;
export const on = (d = new Date()) => !!(st().holidayMode || (st().holidayWeekends && weekend(d)));
const tired = () => S.day().energy === 'low';
// Tired days get shorter blocks: two thirds of the usual length.
export const block = () => Math.round((st().holidayPlay || 30) * (tired() ? 2 / 3 : 1));
export const breakMins = () => st().holidayBreak || 15;
export const dayMax = () => st().holidayDayMax || 0; // 0: no limit for the day
const d = () => S.day();

// Called every 15 seconds while her side is in use (app.js).
export function tick(mins) {
  if (!on() || resting()) return null;
  let say = null;
  S.update(() => { const x = d(); x.hBlock = (x.hBlock || 0) + mins; x.hUsed = (x.hUsed || 0) + mins;
    if (st().holidayHalfRest !== false && !x.hHalf && x.hBlock >= block() / 2) { x.hHalf = true; x.hRestDue = true; }
    if (!x.hWarned && x.hBlock >= block() - 5) { x.hWarned = true; say = 'Five more minutes, then we get up and move.'; }
    if (x.hBlock >= block()) x.hMoveDue = true;
    if (dayMax() && x.hUsed >= dayMax()) x.hDayDone = true; });
  return say;
}
export const moveDue = () => on() && !!d().hMoveDue;
export const restDue = () => on() && !!d().hRestDue && !d().hMoveDue;
export const dayDone = () => on() && !!d().hDayDone && !(d().hExtra > Date.now());
export const resting = () => on() && (d().hBreakUntil || 0) > Date.now();
export const leftMs = () => Math.max(0, (d().hBreakUntil || 0) - Date.now());
export const restTaken = () => S.update(() => { d().hRestDue = false; });

// The moves she does at the start of a break. Only moves a parent has ticked are used.
export const moves = () => (st().moves || []).filter(m => m.ok);
export function startBreak() {
  S.update(() => { const x = d(); x.hBreakUntil = Date.now() + breakMins() * 60000; x.hBlock = 0; x.hHalf = false; x.hWarned = false; x.hMoveDue = false; x.hRestDue = false; x.hBreaks = (x.hBreaks || 0) + 1; });
}
// Today's moves: two, a different pair each break.
export function pickMoves() { const m = moves(); if (!m.length) return []; const n = d().hBreaks || 0; return m.length <= 2 ? m : [m[(n * 2) % m.length], m[(n * 2 + 1) % m.length]]; }
export function endBreak() { S.update(() => { d().hBreakUntil = 0; }); }
// A parent can give more time once the day's limit is reached.
export function extend(mins) { S.update(() => { const x = d(); x.hExtra = Date.now() + mins * 60000; x.hDayDone = false; x.hUsed = Math.max(0, dayMax() - mins); }); }
