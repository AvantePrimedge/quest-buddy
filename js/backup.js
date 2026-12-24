// Backups locked with a password. The file is encrypted on this iPad (AES-256-GCM, key made from the password with PBKDF2).
// The password itself is never kept. The iPad keeps only a key that can't be exported, so the weekly backup is one tap.
import * as S from './store.js';
import { h, toast, deliverFile, fmtDate } from './ui.js';
import { backupJSON } from './report.js';

const ROUNDS = 600000, MIN = 10;
const clean = p => p.normalize('NFKC').trim();
const b64 = buf => { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function derive(password, salt, rounds) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(clean(password)), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(k, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv: b64(iv), data: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k.key, new TextEncoder().encode(text))) };
}
const open = async (key, x) => new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(x.iv) }, key, unb64(x.data)));

// ---------- the key on this iPad ----------
function store(mode, fn) {
  return new Promise((res, rej) => {
    const r = indexedDB.open('questbuddy-keys', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('keys');
    r.onerror = () => rej(r.error);
    r.onsuccess = () => { const db = r.result, tx = db.transaction('keys', mode), q = fn(tx.objectStore('keys')); tx.oncomplete = () => { db.close(); res(q.result); }; tx.onerror = tx.onabort = () => { db.close(); rej(tx.error); }; };
  });
}
export const savedKey = () => store('readonly', s => s.get('backup')).catch(() => null);
export const forgetKey = () => store('readwrite', s => s.delete('backup')).catch(() => {});
export async function setPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), k = { salt, rounds: ROUNDS, on: S.today(), key: await derive(password, salt, ROUNDS) };
  k.check = await seal(k, 'ok');
  await store('readwrite', s => s.put(k, 'backup')); return k;
}
export async function rightPassword(password, k) { try { return await open(await derive(password, k.salt, k.rounds), k.check) === 'ok'; } catch (e) { return false; } }

// ---------- the file ----------
export async function lockedBackup(k) { return JSON.stringify({ app: 'quest-buddy', locked: 1, made: S.today(), rounds: k.rounds, salt: b64(k.salt), ...await seal(k, backupJSON()) }); }
export const isLocked = x => !!x && x.app === 'quest-buddy' && !!x.locked;
// Throws when the password is wrong or the file is damaged: the two look the same.
export async function unlockBackup(x, password) { return JSON.parse(await open(await derive(password, unb64(x.salt), x.rounds), x)); }

// ---------- parent view ----------
const pass = (label, auto) => h('input', { type: 'password', autocomplete: auto, autocapitalize: 'off', 'aria-label': label, placeholder: label });
function showBox(...inputs) { return h('label', { class: 'check' }, h('input', { type: 'checkbox', onchange: e => inputs.forEach(i => { i.type = e.target.checked ? 'text' : 'password'; }) }), ' Show the password'); }
// One tap at a time: making a key takes a moment.
function busy(label, cls, fn) { const b = h('button', { class: cls, onclick: async () => { if (b.disabled) return; b.disabled = true; try { await fn(); } catch (e) { console.warn(e); toast('That didn\'t work. Try again.'); } b.disabled = false; } }, label); return b; }

export function backupCard() {
  const box = h('div', {}), draw = async mode => {
    const k = await savedKey(), last = S.get().settings.lastBackup;
    if (!k || mode === 'new') {
      const a = pass('Backup password', 'new-password'), b = pass('Type it again', 'new-password');
      return box.replaceChildren(
        h('p', {}, k ? 'Choose a new backup password. Backups you already made still open only with the old one.' : 'Choose a password for your backups. Without it, nobody can read the file.'),
        h('p', { class: 'gap' }, 'If you forget this password, the backup can\'t be opened. Nobody can reset it. Save it now in your own password manager, or write it down and keep it away from this iPad.'),
        h('div', { class: 'field' }, a), h('div', { class: 'field' }, b), showBox(a, b), h('p', { class: 'muted small' }, `At least ${MIN} characters. Three or four random words work well. Don't reuse the parent PIN or the iPad passcode.`),
        h('div', { class: 'row gap wrap' }, busy('Save password', 'btn primary', async () => {
          if (clean(a.value).length < MIN) return toast(`Use at least ${MIN} characters`);
          if (clean(a.value) !== clean(b.value)) return toast('The two don\'t match');
          await setPassword(a.value); toast('Password saved. Now back up.'); await draw();
        }), k ? h('button', { class: 'btn', onclick: () => draw() }, 'Cancel') : null));
    }
    const t = pass('Backup password', 'off');
    box.replaceChildren(
      h('p', { class: 'muted' }, last ? `Last backup ${fmtDate(last)}. ` : 'No backup yet. ', `Locked with the password you chose on ${fmtDate(k.on)}.`),
      h('div', { class: 'row gap wrap' }, busy('💾 Back up now', 'btn primary', async () => {
        const r = await deliverFile(`quest-buddy-backup-${S.today()}-locked.json`, await lockedBackup(k), 'application/json');
        if (r !== 'cancelled') { S.update(st => { st.settings.lastBackup = S.today(); }); await draw(); }
      }), h('button', { class: 'btn', onclick: () => draw('new') }, 'Change password')),
      h('details', { style: { marginTop: '14px' } }, h('summary', {}, 'Check I still know the password'), h('div', { class: 'field' }, t), showBox(t),
        busy('Check', 'btn', async () => toast(await rightPassword(t.value, k) ? '✓ That\'s the right password' : 'That\'s not it. Choose a new password and back up again.', 4000))));
  };
  draw();
  return h('section', { class: 'card' }, h('h2', {}, 'Backup'), box,
    h('p', { class: 'muted small' }, 'Back up weekly and keep the file in a private folder (Files or iCloud). Her log lives only on this iPad. Voice recordings and the parent PIN aren\'t in the file. Backups made before this update have no password, so delete old copies once you have a locked one.'));
}

// Opens locked backups and the older ones without a password. The parent PIN on this iPad stays as it is.
export function restoreControl(done) {
  const box = h('div', { class: 'restore' });
  const use = obj => {
    if (!obj || typeof obj !== 'object' || !obj.settings || !Array.isArray(obj.log)) return toast('That file isn\'t a Quest Buddy backup');
    if (!confirm('Replace everything on this iPad with this backup?')) return;
    S.replaceAll(obj); toast('Restored'); done();
  };
  const pick = async e => {
    const f = e.target.files[0]; e.target.value = ''; box.replaceChildren(); if (!f) return;
    let x; try { x = JSON.parse(await f.text()); } catch (err) { return toast('That file isn\'t a Quest Buddy backup'); }
    if (!isLocked(x)) return use(x);
    const p = pass('Backup password', 'off');
    box.replaceChildren(h('p', {}, `This backup from ${fmtDate(x.made)} is locked. Enter the backup password it was made with.`), h('div', { class: 'field' }, p), showBox(p),
      h('div', { class: 'row gap' }, busy('Open backup', 'btn primary', async () => { let obj; try { obj = await unlockBackup(x, p.value); } catch (err) { return toast('Wrong password, or the file is damaged. Nothing has changed.', 4000); } use(obj); }), h('button', { class: 'btn', onclick: () => box.replaceChildren() }, 'Cancel')));
    p.focus();
  };
  return { button: h('label', { class: 'btn' }, 'Restore backup', h('input', { type: 'file', accept: 'application/json,.json', class: 'hidden', onchange: pick })), box };
}
