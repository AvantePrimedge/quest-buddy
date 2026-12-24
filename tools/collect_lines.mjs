// Gathers every fixed line the buddy can say into voice/lines.json. Run before make_voice.py.
import fs from 'node:fs';
import { starterQuests, TOUCHPOINTS } from '../js/content.js';
const root = new URL('..', import.meta.url).pathname, set = new Set(), src = f => fs.readFileSync(root + 'js/' + f, 'utf8');
for (const f of ['adventure.js', 'kid.js', 'topics.js']) for (const m of src(f).replace(/(^|\s)\/\/.*$/gm, '').matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)) {
  const t = (m[1] ?? m[2]).replace(/\\'/g, "'").trim(); if (/^[A-Z][^{}<>=;]*[.!?]$/.test(t) && t.length > 2 && !/iPad|parent PIN/.test(t)) set.add(t);
}
const names = src('adventure.js').match(/const NAMES = \[(.*?)\]/)[1].match(/[A-Z]\w+/g); names.forEach(n => set.add(`I'm ${n}.`));
for (const w of src('packs.js').match(/name: '([^']+)'/g).map(x => x.slice(7, -1))) for (const e of ['', ' Something new is here.', ' Tap to dive in.', ' Tap to blast off.', ' This world is nearly ready.', ' Collect pearls to open it.']) set.add(w + '.' + e);
for (const q of starterQuests()) { set.add(q.intro); set.add(q.title + '.'); q.steps.forEach(s => set.add(s.say)); }
for (let i = 1; i <= 7; i++) set.add(`You know ${i} thing${i > 1 ? 's' : ''} so far.`);
for (const f of fs.readdirSync(root + 'packs').filter(f => f !== 'index.json')) { const p = JSON.parse(fs.readFileSync(root + 'packs/' + f, 'utf8')); if (p.topic) { set.add(`This week is ${p.topic.name.toLowerCase()}.`); if (p.topic.sheets) set.add(p.topic.sheets.tell); } for (const q of p.quests || []) set.add(`Your quest is ${q.title.toLowerCase()}.`); if (p.world) for (const w of [src('packs.js').match(new RegExp(`id: '${p.world}', name: '([^']+)'`))[1]]) set.add(`${w}. Carry on where you stopped.`); }
for (const q of starterQuests()) set.add(`Your quest is ${q.title.toLowerCase()}.`);
for (let i = 1; i <= 21; i++) set.add(`This week you did ${i} quest${i > 1 ? 's' : ''}.`);
for (let i = 1; i <= 6; i++) { set.add(`You have ${i} chore${i > 1 ? 's' : ''} left.`); set.add(`And ${i} chore${i > 1 ? 's' : ''}.`); }
["Today's idea.", "Here it is again.", "Welcome back.", "Hi! How is your energy today?", "Thanks for telling me. Let's keep today light.", 'Pass me to your helper, please.', "It's show the family night.", 'Show everyone your finds.', "Remember last night's story?", "What happened in last night's story?", 'Who was in the story?', "Sleep well. I'll ask you about it in the morning.", "I didn't hear that. Tap the microphone and try again.", 'Here are some ideas.', 'Goodnight.', 'All done. See you soon.', "Every day counts, even quiet ones. I'm proud of you.", 'Trying is the win.', 'Good day. Here is what you did.', 'Ticked.', 'Great. A full day, with a stretch quest.', 'Want to try a stretch quest?', "Stop for now? That's okay.", 'That took guts.', 'Quest complete.', 'Ready for a quest?'].forEach(t => set.add(t));
fs.writeFileSync(root + 'voice/lines.json', JSON.stringify([...set].sort(), null, 1)); console.log(set.size, 'lines');
