// Writing pages to print. Each page is drawn once at A4 size, then shown, printed or shared as a PDF,
// so what a parent sees is exactly what comes out. White paper, thick black lines, one task per page.
import { draw } from './art.js';

export const LEVELS = [
  { id: 1, name: 'Trace', about: 'She writes over grey letters.' },
  { id: 2, name: 'Copy', about: 'She sees the word and writes it underneath.' },
  { id: 3, name: 'On her own', about: 'Pictures and questions only. She writes from memory.' },
];
export const KINDS = [{ id: 'words', name: 'Topic words' }, { id: 'pictures', name: 'Name it' }, { id: 'own', name: 'My own words' }];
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
const model = (g, t, x, y, size, level, max) => text(g, t, x + 14, y, size, { colour: level === 1 ? GREY : INK, max: max && max - 28 });
// Break a sentence into lines that fit at full writing size.
function wrap(g, t, size, max) { g.font = `400 ${size}px ${FONT}`; const out = []; for (const w of t.split(/\s+/)) { const last = out.at(-1); if (last && g.measureText(last + ' ' + w).width <= max) out[out.length - 1] = last + ' ' + w; else out.push(w); } return out; }

const DO = { words: ['Trace each word.', 'Copy each word.', 'Write each word in a sentence.'], pictures: ['Trace the names.', 'Copy the names.', 'Write the names.'], own: ['Say it. Then trace it.', 'Say it. Then copy it.', 'Say it. Then write it.'] };

// said: her own spoken answer to this idea, if she gave one. Writing her own words is the point of page 3.
export function page(kind, topic, { level = 1, count = 4, idea, said } = {}) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  const full = W - 2 * M, n = KINDS.findIndex(k => k.id === kind);
  draw(g, topic.pic, W - M - 75, 150, 150, { t: 1.3, ink: true }); text(g, topic.name, M, 140, 66, { font: 'Sora', weight: 700, max: full - 190 }); text(g, DO[kind][level - 1], M, 212, 44, { font: 'Sora', weight: 600, max: full - 190 });
  g.fillStyle = INK; g.fillRect(M, 252, full, 5); const top = 290, bottom = H - 110, area = bottom - top;
  if (kind === 'words') {
    const list = topic.sheets.words.slice(0, count), row = area / list.length, size = Math.min(150, row * (level === 2 ? .36 : .5));
    list.forEach((w, i) => { const y = top + row * i;
      if (level === 1) { const b = y + row * .72; rule(g, M, b, full, size); g.font = `400 ${size}px ${FONT}`; const step = Math.max(g.measureText(w).width + 70, full / 2); model(g, w, M, b, size, 1); if (step < full - 100) { g.fillStyle = INK; } } // word, then room to write it again
      else if (level === 2) { text(g, w, M + 14, y + row * .4, size); rule(g, M, y + row * .86, full, size); }
      else { text(g, w, M, y + row * .26, size * .5, { weight: 400 }); rule(g, M, y + row * .82, full, size * .85); } });
  } else if (kind === 'pictures') {
    const list = topic.sheets.pictures.slice(0, count), row = area / list.length, art = Math.min(300, row * .86), x = M + 340, size = Math.min(140, row * (level === 2 ? .34 : .44));
    list.forEach((p, i) => { const y = top + row * i; draw(g, p.pic, M + 150, y + row * .5, art, { t: 1.3, ink: true }); const b = y + row * (level === 2 ? .86 : .68); if (level === 2) text(g, p.word, x + 14, y + row * .4, size); rule(g, x, b, full - 340, size); if (level === 1) model(g, p.word, x, b, size, 1, full - 340); });
  } else {
    const q = wrap(g, idea.ask, 56, full), size = 120, step = 235; q.forEach((l, i) => text(g, l, M, top + 66 + i * 74, 56)); let y = top + 66 + q.length * 74 + 110;
    const words = (said || idea.write || idea.show).trim().split(/\s+/).slice(0, 8).join(' '), lines = wrap(g, words, size, full - 28);
    if (level < 3) for (const l of lines) { if (level === 1) { if (y > bottom) break; rule(g, M, y, full, size); model(g, l, M, y, size, 1, full); y += step; } else { if (y + step * .8 > bottom) break; model(g, l, M, y - 20, size * .8, 2, full); y += step * .72; rule(g, M, y, full, size); y += step * .92; } }
    while (y <= bottom && level !== 2) { rule(g, M, y, full, size); y += step; if (level === 1 && y > top + area * .72) break; }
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
