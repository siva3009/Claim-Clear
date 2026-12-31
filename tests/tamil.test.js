import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLAUSES, findClause } from '../src/lib/policy.js';
import { pickVoice, pieces } from '../src/lib/speak.js';
import { CLAUSES_TA, clauseIn, PAGE_TA } from '../src/lib/tamil.js';

const numbers = s => (s.match(/\d[\d,.]*\d|\d/g) || []).sort();
test('every clause has Tamil wording with the same numbers as the English', () => {
  assert.deepEqual(Object.keys(CLAUSES_TA), CLAUSES.map(c => c.id));
  for (const c of CLAUSES) for (const k of ['title', 'label', 'short', 'text', 'plain']) { const ta = CLAUSES_TA[c.id][k]; assert.match(ta, /[\u0B80-\u0BFF]/); assert.deepEqual(numbers(ta), numbers(c[k]), `${c.id} ${k}`); }
  assert.equal(clauseIn(CLAUSES[0], 'en'), CLAUSES[0]);
});
test('every translated line is still used on the page, word for word', () => {
  const page = readFileSync(new URL('../src/pages/Cover.jsx', import.meta.url), 'utf8');
  assert.deepEqual(Object.keys(PAGE_TA).filter(s => !page.includes(`'${s}'`)), []);
});
test('questions typed in Tamil find the right clause without AI', () => {
  for (const [q, id] of [['கண்புரை அறுவை சிகிச்சைக்கு காப்பீடு உண்டா?', '3.4'], ['அறை வாடகை எவ்வளவு கிடைக்கும்?', '2.1'], ['ஐசியு செலவு கிடைக்குமா?', '2.2'], ['ஆம்புலன்ஸ் செலவு கிடைக்குமா?', '2.6'], ['முழங்கால் அறுவை சிகிச்சைக்கு நான் எவ்வளவு தர வேண்டும்?', '3.1'], ['முன் ஒப்புதல் தேவையா?', '4.1'], ['எத்தனை நாட்களுக்குள் சமர்ப்பிக்க வேண்டும்?', '4.3'], ['பல் சிகிச்சைக்கு காப்பீடு உண்டா?', '5.2'], ['கையுறைக்கு பணம் கிடைக்குமா?', '5.7'], ['எனக்கு ஏற்கனவே சர்க்கரை நோய் உள்ளது', '6.1'], ['கண்ணாடிக்கு காப்பீடு உண்டா?', null], ['பிரசவத்திற்கு காப்பீடு உண்டா?', null]])
    assert.equal(findClause(q)?.id || null, id, q);
});
test('read aloud says rupees in words and keeps clause numbers whole', () => {
  assert.deepEqual(pieces('Yes, up to ₹30,000. Clause 3.4. Fine.', 'en'), ['Yes, up to 30000 rupees.', 'Clause 3.4.', 'Fine.']);
  assert.deepEqual(pieces('₹4,000 வரை.', 'ta'), ['4000 ரூபாய் வரை.']);
  const v = l => ({ lang: l }); assert.equal(pickVoice([v('en-US'), v('ta_IN'), v('en-IN')], 'ta').lang, 'ta_IN'); assert.equal(pickVoice([v('en-US'), v('en-IN')], 'en').lang, 'en-IN'); assert.equal(pickVoice([v('en-US')], 'ta'), undefined);
});
