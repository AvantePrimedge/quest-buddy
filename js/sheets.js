// Writing pages to print. Each page is drawn once at A4 size, then shown, printed or shared as a PDF,
// so what a parent sees is exactly what comes out. White paper, thick black lines, one task per page.
import { draw } from './art.js';

export const LEVELS = [
  { id: 1, name: 'Trace', about: 'She writes over grey letters. Tired days always use this one.' },
  { id: 2, name: 'Copy', about: 'Each line of her words sits right above the line she writes on.' },
  { id: 3, name: 'Copy and add', about: 'Her words are at the top and she writes them below, then adds something new. On "Name it" she fills in the missing letters.' },
  { id: 4, name: 'Key words', about: 'She gets a few of her words to help, and builds the sentence herself. On "Name it" she gets the first letter.' },
  { id: 5, name: 'On her own', about: 'Pictures and questions only. She writes from memory, and puts a word into a sentence.' },
];
// Every page starts with her saying it. The first two print her own words.
export const KINDS = [{ id: 'own', name: 'My answer', speak: true }, { id: 'tell', name: 'My idea', speak: true }, { id: 'pictures', name: 'Name it' }];
export const maxWords = level => (level < 3 ? 8 : 10); // on one page
const W = 1240, H = 1754, M = 90, INK = '#000', GREY = '#a8a8a8', FONT = 'Andika'; // A4 at 150 dots per inch
let ready = null;
export const fonts = () => ready || (ready = Promise.all([document.fonts.load(`100px ${FONT}`), document.fonts.load('600 40px Sora'), document.fonts.load('700 40px Sora')]));

function text(g, t, x, y, size, { font = FONT, weight = 400, colour = INK, align = 'left', max } = {}) {
  g.font = `${weight} ${size}px ${font}`; if (max) { const w = g.measureText(t).width; if (w > max) g.font = `${weight} ${size * max / w}px ${font}`; } g.fillStyle = colour; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(t, x, y);
}
// One writing line: a thick line to sit on, a dashed one for the middle and a thin one for tall letters.
function rule(g, x, y, w, size) {
  g.strokeStyle = INK; g.lineCap = 'butt'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y); g.stroke();
  g.lineWidth = 2.5; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(x, y - size * .5); g.lineTo(x + w, y - size * .5); g.stroke(); g.setLineDash([]); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - size * .76); g.lineTo(x + w, y - size * .76); g.stroke();
}
const trace = (g, t, x, y, size, max) => text(g, t, x + 14, y, size, { colour: GREY, max: max && max - 28 });
// Break a sentence into lines that fit at full writing size.
function wrap(g, t, size, max) { g.font = `400 ${size}px ${FONT}`; const out = []; for (const w of t.split(/\s+/)) { const last = out.at(-1); if (last && g.measureText(last + ' ' + w).width <= max) out[out.length - 1] = last + ' ' + w; else out.push(w); } return out; }

const DO = { own: ['Say it. Then trace it.', 'Say it. Then copy it.', 'Say it. Copy it. Add more.', 'Say it. Then build it.', 'Say it. Then write it.'], pictures: ['Name it. Then trace it.', 'Name it. Then copy it.', 'Find the missing letters.', 'What is the word?', 'Name them. Then use one.'] };
const SMALL = new Set('a an the and or but so if of to in on at it is its was i we you he she they be am are my me that this with for would will can do did have has had not there because'.split(' '));
// Her longest few words, in the order she said them.
export function keyWords(words, n = 4) { const all = [...new Set(words.replace(/[^\w\s'-]/g, '').split(/\s+/).filter(w => w && !SMALL.has(w.toLowerCase())))], top = new Set(all.slice().sort((a, b) => b.length - a.length).slice(0, n)); return all.filter(w => top.has(w)); }
// "rocket" becomes "r_ck_t": up to two vowels after the first letter.
export const gaps = w => { let n = 0; return [...w].map((c, i) => (i && n < 2 && /[aeiou]/i.test(c) ? (n++, '_') : c)).join(''); };
const starter = w => w[0] + ' _'.repeat(w.length - 1);

// ask: the question at the top. words: what she said out loud, checked by a grown-up.
export function page(kind, topic, { level = 1, count = 4, ask, words = '' } = {}) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const full = W - 2 * M, n = KINDS.findIndex(k => k.id === kind), size = 120;
  draw(g, topic.pic, W - M - 75, 150, 150, { t: 1.3, ink: true }); text(g, topic.name, M, 140, 66, { font: 'Sora', weight: 700, max: full - 190 }); text(g, (DO[kind] || DO.own)[level - 1], M, 212, 44, { font: 'Sora', weight: 600, max: full - 190 });
  g.fillStyle = INK; g.fillRect(M, 252, full, 5); const top = 290, bottom = H - 110, area = bottom - top;
  if (kind === 'pictures') {
    const all = topic.sheets.pictures.slice(0, count), use = level === 5, list = use ? all.slice(0, 3) : all, row = (use ? area * .66 : area) / list.length, art = Math.min(300, row * .86), x = M + 340, model = [0, .44, .34, .34, .34, .44][level], big = Math.min(140, row * model), two = level > 1 && level < 5;
    list.forEach((p, i) => { const y = top + row * i, b = y + row * (two ? .86 : .68); draw(g, p.pic, M + 150, y + row * .5, art, { t: 1.3, ink: true }); if (two) text(g, [p.word, gaps(p.word), starter(p.word)][level - 2], x + 14, y + row * .4, big, { max: full - 354 }); rule(g, x, b, full - 340, big); if (level === 1) trace(g, p.word, x, b, big, full - 340); });
    if (use) { const y = top + area * .66 + 66; text(g, 'Pick one. Put it in a sentence.', M, y, 56, { max: full }); rule(g, M, y + 170, full, size); rule(g, M, y + 355, full, size); }
  } else {
    const q = wrap(g, ask, 56, full), said = words.trim().split(/\s+/).slice(0, maxWords(level)).join(' '), has = !!said, copy = size * .8; q.forEach((l, i) => text(g, l, M, top + 66 + i * 74, 56)); let y = top + 66 + (q.length - 1) * 74;
    const lines = (step, k) => { for (let i = 0; i < k && y + step <= bottom + 4; i++) { y += step; rule(g, M, y, full, size); } };
    if (level === 1 && has) for (const l of wrap(g, said, size, full - 28)) { y += y === top + 66 + (q.length - 1) * 74 ? 184 : 235; if (y > bottom) break; rule(g, M, y, full, size); trace(g, l, M, y, size, full); }
    else if (level === 2 && has) { y += 164; for (const l of wrap(g, said, size, full - 28)) { if (y + 188 > bottom) break; text(g, l, M + 14, y, copy, { max: full - 28 }); y += 169; rule(g, M, y, full, size); y += 216; } }
    else if (level === 3 && has) { // her whole answer first, then the lines, then something new
      const model = wrap(g, said, copy, full - 40), rows = wrap(g, said, size, full - 28).length, add = kind === 'tell' ? 'because' : 'One more thing:', h1 = model.length * 112 + 40; g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(M, y + 34, full, h1); model.forEach((l, i) => text(g, l, M + 20, y + 124 + i * 112, copy)); y += 34 + h1;
      const step = Math.min(225, (bottom - y - 80) / (rows + 1)); lines(Math.max(172, step), rows); if (y + 80 + 172 <= bottom + 8) { y += 74; text(g, add, M, y, 56); lines(Math.min(200, Math.max(165, bottom - y)), 1); }
    } else if (level === 4 && has) { // a word box to build from
      const box = wrap(g, keyWords(said).join('   '), copy, full - 40), h1 = box.length * 112 + 40; g.lineWidth = 4; g.strokeStyle = INK; g.strokeRect(M, y + 34, full, h1); box.forEach((l, i) => text(g, l, M + 20, y + 124 + i * 112, copy)); y += 34 + h1; lines(215, 9);
    } else lines(level === 5 ? 215 : 235, 9);
  }
  text(g, `Page ${n + 1} of 3`, M, H - 56, 28, { font: 'Sora', weight: 600 }); text(g, 'Quest Buddy', W - M, H - 56, 28, { font: 'Sora', weight: 600, align: 'right' });
  return c;
}

// A small PDF with one picture per A4 page. The iPad's share sheet can print it, save it or send it.
export async function pdf(canvases) {
  const enc = new TextEncoder(), parts = [], at = []; let len = 0; const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }, obj = (id, x) => { at[id] = len; put(`${id} 0 obj\n${x}`); };
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, `<</Type/Pages/Count ${canvases.length}/Kids[${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
  for (const [i, c] of canvases.entries()) {
    const jpg = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .9))).arrayBuffer()), id = 3 + i * 3, body = 'q 595.28 0 0 841.89 0 0 cm /I Do Q';
    obj(id, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Resources<</XObject<</I ${id + 2} 0 R>>>>/Contents ${id + 1} 0 R>>\nendobj\n`); obj(id + 1, `<</Length ${body.length}>>\nstream\n${body}\nendstream\nendobj\n`);
    obj(id + 2, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`); put(jpg); put('\nendstream\nendobj\n');
  }
  const x = len; put(`xref\n0 ${at.length}\n0000000000 65535 f \n${at.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${at.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
