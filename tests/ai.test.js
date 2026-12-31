import test from 'node:test';
import assert from 'node:assert/strict';
import { billToCosts, checkAnswer, checkLetter, parse } from '../src/lib/ai.js';
import { estimate, EXAMPLE_COSTS, findClause } from '../src/lib/policy.js';
import { QUESTIONS } from './questions.js';
import handler, { TASKS } from '../api/ai.js';

test('20 questions: the rules find the right clause', () => {
  const wrong = QUESTIONS.filter(([q, id]) => (findClause(q)?.id || null) !== id).map(([q, id]) => `${q} expected ${id}, got ${findClause(q)?.id || null}`);
  assert.deepEqual(wrong, []);
});
test('an AI answer is used only when its clause and amounts are real', () => {
  assert.equal(checkAnswer({ answer: 'Yes, up to Rs 30,000 per eye.', clause: 'Clause 3.4', found: true }).clause, '3.4');
  assert.equal(checkAnswer({ answer: 'Up to Rs 50,000.', clause: '3.4', found: true }), null);
  assert.equal(checkAnswer({ answer: 'Covered.', clause: '9.9', found: true }), null);
  assert.equal(checkAnswer({ answer: 'I am not sure.', clause: '', found: false }).clause, null);
});
test('kit sample bill photo: AI reads the lines, rules give 15,500', () => {
  const r = billToCosts({ items: [{ name: 'Room rent', kind: 'room', amount: 18000, days: 3 }, { name: 'Appendix surgery', kind: 'surgery', amount: 60000 }, { name: 'Gloves and masks', kind: 'consumables', amount: 3000 }, { name: 'Ambulance', kind: 'ambulance', amount: 2500 }], total: 83500 });
  assert.equal(r.mismatch, false); assert.equal(estimate(r.costs).you, 15500);
});
test('bill: a wrong total is flagged, unknown items are kept, an empty bill is refused', () => {
  const r = billToCosts({ items: [{ name: 'Medicines', kind: 'other', amount: 900 }], total: 1900 });
  assert.equal(r.mismatch, true); assert.deepEqual([estimate(r.costs).you, estimate(r.costs).lines[0].clause], [900, null]);
  assert.throws(() => billToCosts({ items: [] }));
});
test('a letter with a wrong amount, claim number or clause is thrown away', () => {
  const e = estimate(EXAMPLE_COSTS), c = { id: 'SC-1024', ...e };
  const ok = 'To the claims team, please explain why ₹6,000 of the room rent of ₹18,000 on claim SC-1024 was not paid under clause 2.1.';
  assert.equal(checkLetter({ letter: ok }, c), ok);
  for (const bad of [ok.replace('6,000', '7,500'), ok.replace('1024', '9999'), ok.replace('2.1', '8.8')]) assert.equal(checkLetter({ letter: bad }, c), null);
});
test('server function refuses bad requests and hides the missing key', async () => {
  const call = async (method, body) => { let out = {}; await handler({ method, body }, { status(s) { out.s = s; return this; }, json(j) { out.j = j; } }); return out.s; };
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual([await call('GET'), await call('POST', { task: 'constructor' }), await call('POST', { task: 'policy', input: 'x'.repeat(2000) }), await call('POST', { task: 'policy' })], [405, 400, 413, 500]);
  assert.ok(TASKS.policy('hi').includes('3.4 Cataract')); assert.deepEqual(parse('```json\n{"a":1}\n```'), { a: 1 });
});

test('a clause sent with its title still counts', () => assert.equal(checkAnswer({ answer: 'Yes, up to ₹30,000 per eye.', clause: '3.4 Cataract surgery: up to ₹30,000 per eye.', found: true }).clause, '3.4'));

test('medicines never count as gloves and masks', () => { const c = billToCosts({ items: [{ name: 'Medicines', kind: 'consumables', amount: 6400 }] }).costs; assert.equal(c.consumables, ''); assert.deepEqual(c.others, [{ name: 'Medicines', amount: 6400 }]); });

test('a letter that cites the wrong clause is not used', () => {
  const c = { id: 'SC-1024', billed: 81000, insurer: 66000, you: 15000, lines: [{ billed: 60000, paid: 54000, you: 6000, clause: '3.1' }] };
  const say = id => ({ letter: `To the claims team, please explain the unpaid ₹6,000 on claim SC-1024 for surgery under clause ${id}. Thank you.` });
  assert.ok(checkLetter(say('3.1'), c, c.lines[0])); assert.equal(checkLetter(say('2.1'), c, c.lines[0]), null);
});
