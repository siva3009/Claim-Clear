// Talks to the AI server function (api/ai.js) and checks every reply against
// the policy before the page shows it. A reply that fails a check is thrown
// away and the fixed rules answer instead.
import { CLAUSES, clause, BLANK_COSTS } from './policy.js';

const env = import.meta.env || {};
const URL = env.MODE === 'single' ? '' : env.VITE_AI_URL || '/api/ai';

export async function ai(task, input = '', image) {
  if (!URL) throw new Error('AI is not connected.');
  const r = await fetch(URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ task, input, image }), signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('AI is not connected.');
  return parse((await r.json()).text);
}
export const parse = text => JSON.parse(String(text).match(/\{[\s\S]*\}/)?.[0]); // only the JSON, without any marks around it

const amounts = t => [...String(t).matchAll(/(?:₹|\bRs\.?|\bINR)\s*([\d,]+)/gi)].map(m => +m[1].replace(/,/g, ''));

// Returns { clause, answer } or null when the reply cannot be trusted.
export function checkAnswer(r) {
  if (!r || typeof r.answer !== 'string' || !r.answer.trim()) return null;
  if (r.found === false) return { clause: null, answer: r.answer.trim() };
  const c = clause(String(r.clause).match(/\d+\.\d+/)?.[0]); // the AI sometimes sends "3.4 Cataract surgery"
  if (!c) return null;
  const known = amounts(c.text + c.plain);
  return amounts(r.answer).every(n => known.includes(n)) ? { clause: c.id, answer: r.answer.trim() } : null;
}

// Turns the lines the AI read into the cost fields. The AI only reads the bill;
// the rules in policy.js work out who pays.
export function billToCosts(r) {
  const out = { ...BLANK_COSTS, others: [] };
  const items = Array.isArray(r?.items) ? r.items.map(x => ({ name: String(x.name || 'Item').slice(0, 60), kind: x.kind, amount: Math.round(+x.amount), days: Math.round(+x.days) || 0 }))
    .map(x => x.kind === 'consumables' && /medicine|drug|pharmac|tablet|injection/i.test(x.name) ? { ...x, kind: 'other' } : x).filter(x => x.amount > 0 && x.amount < 1e8) : [];
  if (!items.length) throw new Error('No amounts could be read. Try a clearer photo, or type the costs.');
  const plus = (k, n) => { out[k] = String((+out[k] || 0) + n); };
  for (const x of items) {
    if ((x.kind === 'room' || x.kind === 'icu') && !out[x.kind + 'Rate']) { out[x.kind + 'Rate'] = String(Math.round(x.amount / (x.days || 1))); out[x.kind + 'Days'] = x.days ? String(x.days) : ''; }
    else if (['surgery', 'cataract', 'dental'].includes(x.kind)) { if (x.kind !== 'surgery') out.kind = x.kind; if (/2 eyes|both eyes/i.test(x.name)) out.eyes = 2; plus('surgery', x.amount); }
    else if (x.kind === 'consumables' || x.kind === 'ambulance') plus(x.kind, x.amount);
    else out.others.push({ name: x.name, amount: x.amount });
  }
  const sum = items.reduce((s, x) => s + x.amount, 0), total = Math.round(+r.total) || 0;
  const date = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  return { costs: out, words: items.map(x => x.name).join(' '), sum, total, mismatch: total > 0 && total !== sum, hospital: String(r.hospital || '').slice(0, 80), admitted: date(r.admitted), discharged: date(r.discharged) };
}

// A letter may only use this claim's number and amounts, and must cite the clause behind the amount asked about.
export function checkLetter(r, claim, line) {
  const t = typeof r?.letter === 'string' ? r.letter.trim() : '';
  if (t.length < 60 || !t.includes(claim.id)) return null;
  const known = [claim.billed, claim.insurer, claim.you, ...claim.lines.flatMap(l => [l.billed, l.paid, l.you]), ...amounts(CLAUSES.map(c => c.text).join(' '))];
  const cited = [...t.matchAll(/clause\s+(\d+\.\d+)/gi)].map(m => m[1]);
  return amounts(t).every(n => known.includes(n)) && cited.every(clause) && (!line?.clause || cited.length > 0 && cited.every(id => id === line.clause)) ? t : null;
}

// A photo or bill page, small enough to send. Returns base64 without the prefix.
export function shrink(canvas) {
  const k = Math.min(1, 1400 / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas');
  c.width = canvas.width * k; c.height = canvas.height * k; c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .82).split(',')[1];
}
// Makes a large photo smaller before it is saved. PDFs and small photos stay as they are.
export async function compact(file) {
  if (file.type === 'application/pdf' || file.size < 1048576) return file;
  let img; try { img = await createImageBitmap(file); } catch { throw new Error(`We could not open ${file.name}. Choose another photo.`); }
  const k = Math.min(1, 2400 / Math.max(img.width, img.height)), c = document.createElement('canvas'), ctx = c.getContext('2d');
  c.width = img.width * k; c.height = img.height * k; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(done => c.toBlob(done, 'image/jpeg', .85));
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
}
