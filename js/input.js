// 2-minute input page for support workers, teachers and therapists (their phone, no login).
// It builds a short code and hands it to the phone's share sheet / Messages.
import { b64e, b64d } from './ui.js';

const ROLES = [['sw', 'Support worker'], ['teacher', 'Teacher'], ['ls', 'Learning support'], ['ot', 'OT'], ['ep', 'Exercise physiology'], ['physio', 'Play physio'], ['psych', 'Psychology'], ['music', 'Music therapy'], ['other', 'Other']];
const TYPES = [['win', '🌟 A win'], ['struggle', '🧗 A struggle'], ['homework', '📚 Homework'], ['idea', '💡 Quest idea'], ['session', '📝 Session note']];

let goals = [];
try { const m = location.hash.match(/g=([A-Za-z0-9_-]+)/); if (m) goals = JSON.parse(b64d(m[1])); } catch (e) { goals = []; }

const sel = { role: safeGet('qb.role') || null, type: null, goal: null };
function safeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

function chips(id, items, key) {
  const box = document.getElementById(id);
  box.replaceChildren();
  items.forEach(([v, label]) => {
    const b = document.createElement('button');
    b.className = 'chip' + (sel[key] === v ? ' sel' : ''); b.textContent = label; b.type = 'button';
    b.onclick = () => { sel[key] = sel[key] === v && key === 'goal' ? null : v; if (key === 'role') safeSet('qb.role', v); chips(id, items, key); };
    box.append(b);
  });
}
chips('role', ROLES, 'role');
chips('type', TYPES, 'type');
if (goals.length) chips('goal', goals.map(([id, t]) => [id, t.length > 48 ? t.slice(0, 46) + '…' : t]), 'goal');
else document.getElementById('goal').innerHTML = '<span class="muted small">No goals in this link. Ask her parent for a new link.</span>';

const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
const status = document.getElementById('status');

document.getElementById('send').onclick = async () => {
  const text = document.getElementById('text').value.trim();
  if (!sel.role) return (status.textContent = 'Tap who you are (step 1).');
  if (!sel.type) return (status.textContent = 'Tap what this is (step 2).');
  if (!text) return (status.textContent = 'Add one line (step 4).');
  const code = 'QB1.' + b64e(JSON.stringify({ v: 1, r: sel.role, t: sel.type, g: sel.goal, x: text, d: today() }));
  const roleLabel = ROLES.find(r => r[0] === sel.role)[1];
  const typeLabel = TYPES.find(t => t[0] === sel.type)[1].replace(/^\S+\s/, '');
  const goalLabel = sel.goal ? (goals.find(g => g[0] === sel.goal) || [])[1] : '';
  const msg = `Quest Buddy note from ${roleLabel}: ${typeLabel}${goalLabel ? ' (' + goalLabel + ')' : ''}\n"${text}"\n\nParent: paste this into the Quest Buddy inbox.\n${code}`;
  try {
    if (navigator.share) { await navigator.share({ text: msg }); status.textContent = '✓ Ready. Thanks!'; return done(); }
  } catch (e) { if (e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(msg); status.textContent = '✓ Copied. Paste it into a text to her parent.'; done(); }
  catch (e) { location.href = 'sms:?&body=' + encodeURIComponent(msg); }
};
function done() { document.getElementById('text').value = ''; sel.type = null; sel.goal = null; chips('type', TYPES, 'type'); if (goals.length) chips('goal', goals.map(([id, t]) => [id, t.length > 48 ? t.slice(0, 46) + '…' : t]), 'goal'); }
