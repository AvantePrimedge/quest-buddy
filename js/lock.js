// Wrong parent PINs. Five tries, then a pause that grows: 1 minute, 5 minutes, then 15 minutes after each further miss.
// Kept under its own key, so a reload, a trial or a restored backup doesn't clear it. The pause always ends by itself.
const KEY = 'questbuddy.lock', FREE = 5, PAUSES = [1, 5, 15].map(m => m * 6e4), DAY = 864e5;
let mem = null; // used when storage is full

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || mem || { n: 0, at: 0 }; } catch (e) { return mem || { n: 0, at: 0 }; } };
const write = l => { mem = l; try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} };
const pauseFor = n => (n < FREE ? 0 : PAUSES[Math.min(n - FREE, PAUSES.length - 1)]);

// Milliseconds left in the pause. If the iPad's clock was turned back, the pause restarts at its normal length instead of growing.
export function waitMs(now = Date.now()) {
  const l = read(), p = pauseFor(l.n); if (!p) return 0;
  if (l.at > now) { write({ ...l, at: now }); return p; }
  return Math.max(0, l.at + p - now);
}
// Counted before the PIN is checked, so closing the app halfway doesn't give a free guess. Misses are forgotten after a day.
export function miss(now = Date.now()) { const l = read(); write({ n: (now - l.at > DAY ? 0 : l.n) + 1, at: now }); return FREE - read().n; }
export function clear() { mem = null; try { localStorage.removeItem(KEY); } catch (e) {} }
export const waitText = ms => { const s = Math.ceil(ms / 1000); return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} seconds`; };
