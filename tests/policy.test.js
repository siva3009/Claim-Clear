import test from 'node:test';
import assert from 'node:assert/strict';
import { billToCosts } from '../src/lib/ai.js';
import { readText } from '../src/lib/billText.js';
import { estimate, costErrors, deadline, findClause, coverUsed, EXAMPLE_COSTS, BLANK_COSTS } from '../src/lib/policy.js';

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
test('days left to submit are counted from discharge', () => {
  const d = (a, b) => { const x = deadline(a, b); return x && [x.left, x.last]; };
  assert.deepEqual(d('2026-12-05', '2026-12-05'), [30, '2027-01-04']); assert.deepEqual(d('2026-12-05', '2027-01-04'), [0, '2027-01-04']);
  assert.deepEqual(d('2026-12-05', '2027-01-05'), [-1, '2027-01-04']); assert.equal(deadline('2026-12-05', '2027-01-03').text, '1 day left to submit this claim.');
  assert.equal(d('2026-12-06', '2026-12-05'), null); assert.equal(d('', '2026-12-05'), null); assert.equal(d(undefined, '2026-12-05'), null);
});
test('dental is not paid', () => assert.equal(estimate({ kind: 'dental', surgery: 9000 }).you, 9000));
test('words on a bill become costs', () => {
  const r = billToCosts(readText('Sample City Hospital\nBill no: B-2044  Date: 05/12/2026\nDate of discharge: 05 Dec 2026\nRoom rent (3 days) 18,000\nAppendix surgery 60,000\nGloves and masks 3,000\nMedicines 2,000\nTotal 83,000'));
  assert.deepEqual([r.costs.roomRate, r.costs.roomDays, r.costs.surgery, r.costs.consumables, r.costs.others, r.mismatch, r.discharged], ['6000', '3', '60000', '3000', [{ name: 'Medicines', amount: 2000 }], false, '2026-12-05']);
});
