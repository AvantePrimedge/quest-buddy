// Gathers every fixed line the guide can say into voice/lines.json. Run before make_voice.py.
import fs from 'node:fs';
import { starterQuests, TOUCHPOINTS, DEFAULT_MOVES } from '../js/content.js';
import { STYLES, HAIRS, SCARVES, SKINS, TOPS } from '../js/girls.js';
const root = new URL('..', import.meta.url).pathname, set = new Set(), src = f => fs.readFileSync(root + 'js/' + f, 'utf8');
for (const f of ['adventure.js', 'kid.js', 'topics.js', 'today.js', 'everyday.js', 'holiday.js']) for (const m of src(f).replace(/(^|\s)\/\/.*$/gm, '').matchAll(/'((?:[^'\\]|\\.)*)'|"([^"]*)"/g)) {
  const t = (m[1] ?? m[2]).replace(/\\'/g, "'").trim(); if (/^[A-Z][^{}<>=;]*[.!?]$/.test(t) && t.length > 2 && !/iPad|parent PIN/.test(t)) set.add(t);
}
// Only packs that are switched on in packs/index.json, and life-skill quests that aren't on hold (voice/hold.json), are recorded.
const hold = JSON.parse(fs.readFileSync(root + 'voice/hold.json', 'utf8')).quests, read = f => { const p = JSON.parse(fs.readFileSync(root + 'packs/' + f, 'utf8')); if (p.quests) p.quests = p.quests.filter(q => !hold.includes(q.id)); return p; };
const live = [...JSON.parse(fs.readFileSync(root + 'packs/index.json', 'utf8')).packs, 'life-skills-1.json'];
const [hers, sisters] = eval(src('adventure.js').match(/const NAMES = (\[\[.*?\]\]);/)[1]); [...hers, ...sisters].forEach(n => set.add(n + '.')); hers.forEach(a => sisters.forEach(b => set.add(`${a} and ${b}.`)));
[STYLES, HAIRS, SCARVES, SKINS, TOPS].flat().forEach(o => set.add(o.name + '.'));
for (const w of src('packs.js').match(/name: '([^']+)'/g).map(x => x.slice(7, -1))) for (const e of ['', ' Something new is here.', ...src('adventure.js').match(/enter: '[^']+'/g).map(x => x.slice(8, -1)), ' This world is nearly ready.', ' Collect pearls to open it.']) set.add(w + '.' + e);
for (const q of starterQuests()) { set.add(q.intro); set.add(q.title + '.'); q.steps.forEach(s => set.add(s.say)); }
for (let i = 1; i <= 7; i++) set.add(`You know ${i} thing${i > 1 ? 's' : ''} so far.`);
for (const f of live) { const p = read(f); if (p.topic) { set.add(`This week is ${p.topic.name.toLowerCase()}.`); if (p.topic.sheets) set.add(p.topic.sheets.tell); } for (const q of p.quests || []) set.add(`Your quest is ${(q.cover || q.title).toLowerCase()}.`); if (p.world) for (const w of [src('packs.js').match(new RegExp(`id: '${p.world}', name: '([^']+)'`))[1]]) set.add(`${w}. Carry on where you stopped.`); }
const all = (a, f) => a.forEach(x => f(x).forEach(t => set.add(t))), lst = k => eval(src('today.js').match(new RegExp(`const ${k} = (\\[[^\\]]*\\])`))[1]), FIRSTS = lst('FIRSTS');
all(lst('DAYS'), d => [`Today is ${d}.`, `Yesterday was ${d}.`]); all(lst('MONTHS'), m => [`It's ${m}.`]);
for (let n = 1; n <= 31; n++) { const o = n < 20 ? FIRSTS[n] : n % 10 ? `${n < 30 ? 'twenty' : 'thirty'}-${FIRSTS[n % 10]}` : n === 20 ? 'twentieth' : 'thirtieth'; set.add(`It's the ${o}.`); set.add(`Yesterday was the ${o}.`); }
all(['sunny', 'cloudy', 'rainy', 'stormy', 'windy', 'snowy'], k => [`It will be ${k}.`]); all(['hot', 'warm', 'mild', 'cold'], k => [`And it will be ${k}.`]); ['What day is it today?', 'What is the date?', 'Try again.', "I didn't catch that.", 'Try again, or pick one.', 'Look at the picture.', 'Look outside.', 'What is the weather like?', 'Thanks for looking.', 'What will you need today?', 'Storms today.', 'Stay inside when you hear thunder.', 'Rain today.', 'Take an umbrella.', "It's cold.", 'Wear something warm.', 'Take a hat and some water.', 'Take some water with you.', "Here is today's forecast.", 'What will the weather be?'].forEach(t => set.add(t));
for (const q of starterQuests()) set.add(`Your quest is ${q.title.toLowerCase()}.`);
for (let i = 1; i <= 21; i++) set.add(`This week you did ${i} quest${i > 1 ? 's' : ''}.`);
for (let i = 1; i <= 6; i++) { set.add(`You have ${i} chore${i > 1 ? 's' : ''} left.`); set.add(`And ${i} chore${i > 1 ? 's' : ''}.`); }
['Your sister wants to know.', 'Here it is.', "Today's idea.", "Here it is again.", "Welcome back.", "Hi! How is your energy today?", "Thanks for telling me. Let's keep today light.", 'Pass me to your helper, please.', "It's show the family night.", 'Show everyone your finds.', "Remember last night's story?", "What happened in last night's story?", 'Who was in the story?', "Sleep well. I'll ask you about it in the morning.", "I didn't hear that. Tap the microphone and try again.", 'Here are some ideas.', 'Goodnight.', 'All done. See you soon.', "Every day counts, even quiet ones. I'm proud of you.", 'Trying is the win.', 'Good day. Here is what you did.', 'Ticked.', 'Great. A full day, with a stretch quest.', 'Want to try a stretch quest?', "Stop for now? That's okay.", 'That took guts.', 'Quest complete.', 'Ready for a quest?'].forEach(t => set.add(t));
for (const c of eval(src('adventure.js').match(/const PAINT = (\[.*?\])/)[1])) for (const z of ['in the middle', 'halfway out', 'around the edge']) { set.add(`${c[0].toUpperCase() + c.slice(1)} ${z}.`); set.add(`Then ${c} ${z}.`); }
all(lst('DAYS'), d => [`Tomorrow is ${d}.`, `Today is ${d}.`]); all(lst('MONTHS'), m => [`Last month was ${m}.`]); all(['two', 'three', 'four', 'five'], n => [`Saturday is in ${n} days.`]); ['Saturday is tomorrow.', 'Count the days.', 'This one is from another day.', "What's your idea?", 'Do you remember this one?', 'Something new.', 'Not yet.', 'What comes next?', 'Listen to all of them.', 'Then tap them in order.', 'Tap them in order.', 'Here it is again.', 'What happens next?', 'Tell me your idea.'].forEach(t => set.add(t));
for (const p of live.map(read)) { for (const e of p.explore || []) e.opts.forEach(o => set.add(o[1] + '.')); for (const st of p.story || []) st.qs.forEach(q => q.opts.forEach(o => set.add(o[1] + '.'))); for (const c of p.creatures || []) if (c.more) set.add(c.more); for (const q of p.quests || []) q.steps.forEach(s => set.add(s.show + '.')); }
for (const q of starterQuests()) q.steps.forEach(s => set.add(s.show + '.'));
DEFAULT_MOVES.forEach(m => set.add(m.say));
fs.writeFileSync(root + 'voice/lines.json', JSON.stringify([...set].sort(), null, 1)); console.log(set.size, 'lines');
