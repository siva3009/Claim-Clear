// Claim rules used by both the browser stand-in and the server, so both give the same answers.
import { clause, estimate, EXAMPLE_COSTS, findClause, LIMITS, money } from './policy.js';
import { checkAnswer, checkLetter } from './ai.js';

export const DOCS = ['Discharge summary', 'Final bill', 'ID proof'];
const seedClaim = (id, treatment, hospital, discharged, dates, costs) => {
  const r = estimate(costs);
  return { id, treatment, hospital, discharged, submitted: dates[0], dates, stage: dates.length - 1, costs, lines: r.lines, billed: r.billed, insurer: r.insurer, you: r.you, documents: DOCS.map(name => ({ name, file: name.toLowerCase().replace(/ /g, '-') + '.pdf' })), letters: [] };
};
export const sampleClaims = () => [
  seedClaim('SC-1024', 'Appendix surgery', 'Sample City Hospital', '2026-12-05', ['2026-12-08', '2026-12-09', '2026-12-12', '2026-12-14'], EXAMPLE_COSTS),
  seedClaim('SC-0987', 'Cataract surgery, 1 eye', 'Sample Eye Centre', '2026-11-26', ['2026-11-29', '2026-11-30', '2026-12-03', '2026-12-05'], { kind: 'cataract', eyes: 1, surgery: '28000' }),
  seedClaim('SC-1031', 'Knee surgery', 'Sample City Hospital', '2026-12-20', ['2026-12-23', '2026-12-24'], { surgery: '120000' }),
];
// Amounts are always worked out here. Totals sent by a page are ignored.
export function buildClaim(body, claims, left, today) {
  const text = (v, what) => { const t = String(v || '').trim().slice(0, 120); if (!t) throw new Error(`${what} is missing.`); return t; };
  const { kind, eyes, pre, roomRate, roomDays, icuRate, icuDays, surgery, consumables, ambulance, others } = body.costs || {};
  const costs = { kind: ['cataract', 'dental'].includes(kind) ? kind : 'surgery', eyes: eyes === 2 ? 2 : 1, pre: !!pre, roomRate, roomDays, icuRate, icuDays, surgery, consumables, ambulance, others: (Array.isArray(others) ? others : []).slice(0, 40).map(o => ({ name: String(o?.name || 'Item').slice(0, 60), amount: Number(o?.amount) || 0 })) };
  for (const k of ['roomRate', 'roomDays', 'icuRate', 'icuDays', 'surgery', 'consumables', 'ambulance']) if (Number(costs[k]) > 99999999) throw new Error('One of the amounts is too large.');
  const r = estimate(costs, left), discharged = String(body.discharged || '');
  if (!r.billed) throw new Error('Enter at least one cost.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(discharged) || Number.isNaN(Date.parse(discharged))) throw new Error('Choose the date you left hospital.');
  const documents = DOCS.map(name => { const d = body.documents?.find(x => x?.name === name); return { name, file: text(d?.file, name), id: typeof d?.id === 'string' ? d.id : null }; }); // id: the saved file, if there is one
  return { id: 'SC-' + (Math.max(1000, ...claims.map(c => +c.id.slice(3))) + 1), treatment: text(body.treatment, 'Treatment'), hospital: text(body.hospital, 'Hospital'), discharged, submitted: today, dates: [today, today], stage: 1, costs, lines: r.lines, billed: r.billed, insurer: r.insurer, you: r.you, documents, letters: [] };
}
export const PLAN = { name: 'Essential Plus', number: 'CC-481920', sum: LIMITS.sum };

// by: 'ai' when the AI answered and passed the checks, 'rules' when words were matched.
export async function answer(text, ai) {
  try { const r = checkAnswer(await ai('policy', text)); if (r) return { ...r, by: 'ai' }; } catch { /* use the rules */ }
  return { clause: findClause(text)?.id || null, answer: '', by: 'rules' };
}
export async function writeLetter(c, key, name, ai) {
  const x = c.lines.find(l => l.key === key);
  if (!x) return { text: statusLetter(c, name), by: 'rules' };
  const facts = `Claim ${c.id}. Treatment: ${c.treatment}. Hospital: ${c.hospital}. Item: ${x.name}. Billed ${money(x.billed)}. Plan pays ${money(x.paid)}. Patient pays ${money(x.you)}.${x.clause ? ` Clause ${x.clause}.` : ''} Signed by ${name}.`;
  try { const t = checkLetter(await ai('letter', facts), c, x); if (t) return { text: t, by: 'ai' }; } catch { /* use the rules */ }
  return { text: draft(c, x, name), by: 'rules' };
}
// For a claim with no unpaid amount to ask about.
const statusLetter = (c, name) => { const l = c.lines[0]; return `Subject: ${c.stage === 3 ? 'Payment details' : 'Status update'} | Claim ${c.id}

To the claims team,

I am writing about claim ${c.id} for ${c.treatment.toLowerCase()} at ${c.hospital}, for ${money(c.billed)}.

${c.stage === 3 ? `My statement shows full payment.${l?.clause ? ` Please confirm how clause ${l.clause} was applied.` : ''}` : 'Please tell me when to expect a decision, and whether you need any more documents from me.'}

Thank you,
${name || ''}`; };
export const draft = (c, x, name) => `Subject: ${x.name}, ${money(x.you)} | Claim ${c.id}

To the claims team,

I am writing about claim ${c.id} for ${c.treatment.toLowerCase()} at ${c.hospital}.

The bill for ${x.name.toLowerCase()} was ${money(x.billed)}. The plan pays ${money(x.paid)} and I am asked to pay ${money(x.you)}${x.clause ? `, under clause ${x.clause}: “${clause(x.clause).text}”` : '. I could not find this item in my policy.'}

Please confirm how this amount was worked out, and tell me if any document would change it.

Thank you,
${name || ''}`;
