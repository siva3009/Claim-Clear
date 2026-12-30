// Every screen gets its data through request(). Nothing else touches storage.
// With VITE_API_URL set, requests go to your backend. Without it, the small
// stand-in below answers from this browser, using the same paths and shapes.
// docs/BACKEND.md lists every path to build.
import { estimate, findClause, coverUsed, clause, EXAMPLE_COSTS, LIMITS, POLICY_YEAR, money } from './policy.js';
import { ai, billToCosts, checkAnswer, checkLetter } from './ai.js';

const BASE = import.meta.env.VITE_API_URL;
export const isDemo = !BASE;
export const STAGES = ['Submitted', 'Documents checked', 'Insurer review', 'Approved', 'Paid'];
export const DOCS = ['Discharge summary', 'Final bill', 'ID proof'];

export async function request(method, path, body) {
  if (!BASE) { await new Promise(r => setTimeout(r, 120)); return standIn(method, path, body); }
  const r = await fetch(BASE + path, { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = r.status === 204 ? null : await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.error || 'Something went wrong. Try again.');
  return data;
}

// ---------- Stand-in for the backend ----------
const KEY = 'claimclear-web-v2';
let memory;
const seedClaim = (id, treatment, hospital, discharged, stage, costs, submitted) => {
  const r = estimate(costs);
  return { id, treatment, hospital, discharged, submitted, stage, costs, lines: r.lines, billed: r.billed, insurer: r.insurer, you: r.you, documents: DOCS.map(name => ({ name, file: name.toLowerCase().replace(/ /g, '-') + '.pdf' })), letters: [] };
};
const seed = () => ({
  user: null, questions: [],
  claims: [
    seedClaim('SC-1024', 'Appendix surgery', 'Sample City Hospital', '2026-12-18', 2, EXAMPLE_COSTS, '2026-12-21'),
    seedClaim('SC-0987', 'Cataract surgery, 1 eye', 'Sample Eye Centre', '2025-08-09', 4, { kind: 'cataract', eyes: 1, surgery: '28000' }, '2025-08-14'),
  ],
});
const read = () => { if (memory) return memory; try { memory = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ } return memory ||= seed(); };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* keep in memory */ } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fail = m => { throw new Error(m); };

async function standIn(method, path, body = {}) {
  const db = read(), [, root, id, sub] = path.split('/'), op = `${method} /${root}${id ? '/:id' : ''}${sub ? '/' + sub : ''}`;
  const find = () => byId(db, id);
  const left = () => Math.max(0, LIMITS.sum - coverUsed(db.claims));
  const out = await (async () => {
    switch (op) {
      case 'GET /session': return db.user;
      // The password is never read or kept here. Real sign-in needs the backend.
      case 'POST /session': return db.user = { name: body.name || 'Asha Kumar', email: body.email };
      case 'DELETE /session': db.user = null; return null;
      case 'PATCH /session': Object.assign(db.user, body); return db.user;
      case 'GET /policy': return { name: 'Sample Health Plan', number: 'SHP-000-SAMPLE', sum: LIMITS.sum, left: left(), used: LIMITS.sum - left(), ...POLICY_YEAR };
      case 'GET /claims': return db.claims;
      case 'POST /claims': {
        const r = estimate(body.costs, left());
        const n = Math.max(...db.claims.map(c => +c.id.slice(3))) + 1;
        const c = { ...body, id: 'SC-' + n, submitted: today(), stage: 0, lines: r.lines, billed: r.billed, insurer: r.insurer, you: r.you, letters: [] };
        db.claims.unshift(c); return c;
      }
      case 'GET /claims/:id': return find();
      case 'POST /claims/:id/advance': { const c = find(); c.stage = Math.min(4, c.stage + 1); return c; }
      case 'POST /claims/:id/letters': { const c = find(); c.letters.unshift({ text: body.text, date: today() }); return c; }
      case 'GET /questions': return db.questions;
      case 'POST /questions': {
        const a = await answer(body.text);
        db.questions = [{ text: body.text, ...a }, ...db.questions.filter(q => q.text !== body.text)].slice(0, 12);
        return db.questions;
      }
      case 'DELETE /questions': return db.questions = [];
      case 'POST /bill-read': return billToCosts(await ai('bill', '', body.image));
      case 'POST /letter-draft': return writeLetter(byId(db, body.claimId), body.line, db.user?.name);
      case 'POST /reset': memory = { ...seed(), user: db.user }; return null;
      default: return fail('Unknown request: ' + op);
    }
  })();
  write();
  return structuredClone(out);
}
const byId = (db, id) => db.claims.find(c => c.id === id) || fail('We could not find that claim.');

// by: 'ai' when the AI answered and passed the checks, 'rules' when words were matched.
async function answer(text) {
  try { const r = checkAnswer(await ai('policy', text)); if (r) return { ...r, by: 'ai' }; } catch { /* use the rules */ }
  return { clause: findClause(text)?.id || null, answer: '', by: 'rules' };
}
async function writeLetter(c, key, name) {
  const x = c.lines.find(l => l.key === key) || c.lines.find(l => l.you) || c.lines[0];
  const facts = `Claim ${c.id}. Treatment: ${c.treatment}. Hospital: ${c.hospital}. Item: ${x.name}. Billed ${money(x.billed)}. Plan pays ${money(x.paid)}. Patient pays ${money(x.you)}.${x.clause ? ` Clause ${x.clause}.` : ''} Signed by ${name}.`;
  try { const t = checkLetter(await ai('letter', facts), c); if (t) return { text: t, by: 'ai' }; } catch { /* use the rules */ }
  return { text: draft(c, x, name), by: 'rules' };
}
export const draft = (c, x, name) => `To the claims team,

I am writing about claim ${c.id} for ${c.treatment.toLowerCase()} at ${c.hospital}.

The bill for ${x.name.toLowerCase()} was ${money(x.billed)}. The plan pays ${money(x.paid)} and I am asked to pay ${money(x.you)}${x.clause ? `, under clause ${x.clause}: “${clause(x.clause).text}”` : '. I could not find this item in my policy.'}

Please confirm how this amount was worked out, and tell me if any document would change it.

Thank you,
${name || ''}`;
