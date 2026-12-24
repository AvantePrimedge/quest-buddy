// Content packs. Each world is filled by packs/*.json. A new pack arrives by itself the next time
// the iPad is online, waits in the parent view, and reaches her only once a parent approves it.
import * as S from './store.js';

export const WORLDS = [
  { id: 'underwater', name: 'Underwater' }, { id: 'space', name: 'Space' }, { id: 'earth', name: 'Awesome Earth' },
  { id: 'animals', name: 'Animal Kingdom' }, { id: 'nature', name: 'Nature' }, { id: 'history', name: 'Ancient History' }, { id: 'money', name: 'World of Money' },
];
export const PEARLS_TO_OPEN = 5;
let packs = [], life = []; // life: life-skill quests, not tied to any world
export const all = () => packs;
export const statusOf = p => p.starter ? 'approved' : (S.get().adv.packs[p.id] || 'new');
export const approved = world => packs.filter(p => p.world === world && statusOf(p) === 'approved');
export const waiting = () => packs.filter(p => statusOf(p) === 'new');
// Everything of one kind in a world. Newest pack first, so new things show up soonest.
export const content = (world, kind) => approved(world).slice().reverse().flatMap(p => (p[kind] || []).map(x => ({ ...x, pack: p.id })));
export const isNew = world => approved(world).some(p => !p.starter && !S.get().adv.seen[p.id]);
export function markSeen(world) { const ps = approved(world).filter(p => !S.get().adv.seen[p.id]); if (ps.length) S.update(s => ps.forEach(p => { s.adv.seen[p.id] = true; })); }

// A world opens in its own week, or sooner when she has five pearls from the world before it. Once open it stays open.
// Parents can open any world at any time.
export function isOpen(id) { const i = WORLDS.findIndex(w => w.id === id), s = S.get(), t = S.today(); return i === 0 || !!s.adv.open[id] || pearls(WORLDS[i - 1].id) >= PEARLS_TO_OPEN || pearls(id) > 0 || Object.entries(s.plan.weeks).some(([w, x]) => w <= t && x.world === id); }
export const built = id => packs.some(p => p.world === id);
export const canPlay = w => approved(w.id).length > 0;
// Opening a world also approves what's in it. Closing only undoes a parent's own opening, never one she earned.
export function push(id) { S.update(s => { s.adv.open[id] = S.today(); packs.filter(p => p.world === id && !p.starter && s.adv.packs[p.id] !== 'declined').forEach(p => { s.adv.packs[p.id] = 'approved'; }); }); addQuests(); }
export function unpush(id) { S.update(s => { delete s.adv.open[id]; }); }
export const pearls = id => S.get().adv.pearls[id] || 0;
export const lit = n => (n ? (n - 1) % PEARLS_TO_OPEN + 1 : 0); // pearls showing in the current row of five
export function addPearl(id) { S.update(s => { s.adv.pearls[id] = (s.adv.pearls[id] || 0) + 1; }); return pearls(id); }

export async function load() {
  try {
    const list = await (await fetch('packs/index.json')).json();
    packs = await Promise.all(list.packs.map(async f => (await fetch('packs/' + f)).json()));
  } catch (e) { console.warn('packs', e); }
  try { life = (await (await fetch('packs/life-skills-1.json')).json()).quests; } catch (e) { console.warn('life skills', e); }
  addQuests();
}
// Quests in an approved pack join the normal quest list as drafts, so the usual quest approval still applies.
// A draft nobody has edited or approved takes the newest wording. Once a parent has touched it, it's theirs and stays as it is.
export function addQuests() {
  const src = packs.filter(p => statusOf(p) === 'approved').flatMap(p => p.quests || []).concat(life), stale = S.get().quests.filter(q => q.status === 'draft' && q.source === 'pack' && !q.edited && src.some(x => x.id === q.id && ['title', 'cover', 'intro', 'gap', 'steps', 'order'].some(k => JSON.stringify(x[k]) !== JSON.stringify(q[k]))));
  if (stale.length) S.update(() => stale.forEach(q => Object.assign(q, JSON.parse(JSON.stringify(src.find(x => x.id === q.id))), { status: 'draft' })));
  const s = S.get(); const fresh = packs.filter(p => statusOf(p) === 'approved').flatMap(p => p.quests || []).concat(life).filter(q => !s.quests.some(x => x.id === q.id));
  if (fresh.length) S.update(st => fresh.forEach(q => st.quests.push({ status: 'draft', source: 'pack', stretch: false, track: 'core', safety: 'none', ...JSON.parse(JSON.stringify(q)) })));
}
