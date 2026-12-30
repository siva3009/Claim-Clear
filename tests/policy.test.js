import test from 'node:test';
import assert from 'node:assert/strict';
import { estimate, costErrors, findClause, coverUsed, EXAMPLE_COSTS, BLANK_COSTS } from '../src/lib/policy.js';

test('example bill: 81,000 billed, 66,000 insurer, 15,000 patient', () => {
  const r = estimate(EXAMPLE_COSTS, 234000);
  assert.deepEqual([r.billed, r.insurer, r.you, r.over], [81000, 66000, 15000, 0]);
});
test('room rent inside the limit costs the patient nothing', () => {
  assert.equal(estimate({ roomRate: 4000, roomDays: 2 }).you, 0);
});
test('cataract limit is per eye', () => {
  assert.equal(estimate({ kind: 'cataract', eyes: 1, surgery: 50000 }).you, 20000);
  assert.equal(estimate({ kind: 'cataract', eyes: 2, surgery: 50000 }).you, 0);
});
test('ambulance above the limit', () => assert.equal(estimate({ ambulance: 2500 }).you, 500));
test('earlier illness under 3 years: patient pays all', () => {
  assert.equal(estimate({ ...EXAMPLE_COSTS, pre: true }).you, 81000);
});
test('cover left caps what the insurer pays', () => {
  const r = estimate(EXAMPLE_COSTS, 50000);
  assert.deepEqual([r.insurer, r.you, r.over], [50000, 31000, 16000]);
});
test('missing days gives a field error', () => {
  assert.deepEqual(costErrors({ ...BLANK_COSTS, roomRate: '6000' }), { roomDays: 'Enter the days' });
  assert.ok(costErrors(BLANK_COSTS).surgery);
});
test('questions match the right clause', () => {
  assert.equal(findClause('Is cataract surgery covered?').id, '3.4');
  assert.equal(findClause('How much room rent is paid?').id, '2.1');
  assert.equal(findClause('Are gloves and masks covered?').id, '5.7');
  assert.equal(findClause('By when should I submit?').id, '4.3');
  assert.equal(findClause('Dental filling').id, '5.2');
  assert.equal(findClause('hello'), null);
});
test('only claims in this policy year use up cover', () => {
  assert.equal(coverUsed([{ discharged: '2026-12-18', insurer: 66000 }, { discharged: '2025-08-09', insurer: 28000 }]), 66000);
});
