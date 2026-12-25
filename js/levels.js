// How hard each activity is. One list for the games, the day opening, topics, quests and writing, so parents
// see and change exactly what the app uses. Level 1 is the gentle step, level 2 is where everyone starts, and it climbs from there.
import * as S from './store.js';

export const START = 2;
export const SKILLS = [
  { id: 'listen', name: 'Listen', up: 'after 3 right in a row without help', steps: ['1 sound, 2 pictures', '1 sound, 3 pictures', '1 sound, 4 pictures', '2 sounds to put in order, 4 pictures', '3 sounds to put in order, 5 pictures'] },
  { id: 'feed', name: 'Feed, Pack or Collect', up: 'after 3 right in a row without help', steps: ['Remember 2, the order stays on screen', 'Remember 3, the order hides once she starts', 'Remember 3, the order hides before she starts', 'Remember 4, the order hides before she starts', 'Remember 5, the order hides before she starts', 'Remember 4, then do them backwards'] },
  { id: 'art', name: 'Create', up: 'after 3 finished patterns without help', steps: ['Follow a 2-part pattern, then draw anything', 'Follow a 3-part pattern, then draw anything', 'Follow a 3-part pattern in order', 'Remember a 3-part pattern, in order', 'Remember a 4-part pattern, in order'] },
  { id: 'reels', name: 'Story', up: 'after 3 stories with every question right first time', steps: ['A 3-minute story, questions with 2 answers', 'Questions with 3 answers', 'Questions with 3 answers, the picture hides', 'Questions with 4 answers, the picture hides', '4 answers, then she tells the best part in her own words'] },
  { id: 'explore', name: 'Explore', up: 'after 3 right in a row without help', steps: ['Hear a fact, 2 answers to choose from', 'Hear a fact, 3 answers to choose from', 'Also remember one from another day', 'Predict the answer before hearing the fact, 3 answers', 'Predict the answer, 4 answers'] },
  { id: 'today', name: 'Day, date and weather', up: 'after 3 days of saying the day and date herself', steps: ['Day, date and weather, 3 choices', 'Also work out tomorrow, 4 choices', 'Also name the month', 'Also count the days to the weekend'] },
  { id: 'topic', name: 'Topic questions', up: 'after you rate 3 answers in a row "Remembered"', steps: ["Today's idea", "Today's idea and one from an earlier day", "Today's idea and two from earlier days"] },
  { id: 'quest', name: 'Quest steps', up: 'after 3 right in a row without help', steps: ['The voice says each step', 'She picks what comes next, twice', 'She picks what comes next, every second step', 'She picks what comes next, every step'] },
  { id: 'writing', name: 'Writing pages', up: 'after 3 pages rated "On her own" or "Supervision only"', steps: ['Trace', 'Copy', 'Copy and add', 'Key words', 'On her own'], start: 3 },
];
export const skill = id => SKILLS.find(s => s.id === id);
const startOf = id => skill(id).start || START, lv = id => S.get().adv.levels[id] || { l: startOf(id), win: 0, help: 0 };
export const set = id => lv(id); // what's stored: { l, win, help, lock }
// Tired days sit one step lower, and nothing she does on a tired day moves a level.
export const tired = () => S.day().energy === 'low';
export const level = id => (tired() ? (id === 'writing' ? 1 : Math.max(1, lv(id).l - 1)) : lv(id).l);
export const save = (id, x) => S.update(s => { s.adv.levels[id] = { ...lv(id), win: 0, help: 0, ...x }; });
export const move = (id, d) => save(id, { l: Math.max(1, Math.min(skill(id).steps.length, lv(id).l + d)) });
// Up after 3 clean goes, down after 2 that needed help. A level a parent has locked stays where it is.
export function scored(id, clean) {
  const x = { ...lv(id) }, top = skill(id).steps.length, was = x.l; if (x.lock || tired()) return null;
  if (clean) { x.help = 0; if (++x.win >= 3) { x.win = 0; x.l = Math.min(top, x.l + 1); } } else { x.win = 0; if (++x.help >= 2) { x.help = 0; x.l = Math.max(1, x.l - 1); } }
  S.update(s => { s.adv.levels[id] = x; }); return x.l > was ? 'up' : x.l < was ? 'down' : null;
}
