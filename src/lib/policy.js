// The sample policy and the rules that work out who pays what.
// Fixed rules, no AI: the same numbers in always give the same answer out.
// The backend can import this file as it is, so both sides stay in step.

export const LIMITS = { sum: 300000, roomDay: 4000, icuDay: 8000, ambulance: 2000, copay: 10, cataractEye: 30000, claimDays: 30 };
export const POLICY_YEAR = { from: '2026-04-01', to: '2027-03-31' };

export const money = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
const num = v => Math.max(0, Math.round(Number(v) || 0));

// words: used to match a typed question, in English or Tamil, to a clause when AI is not connected.
export const CLAUSES = [
  { id: '2.1', label: 'Partly covered', short: `Yes, up to ${money(LIMITS.roomDay)} a day`, group: 'Hospital stay', title: 'Room rent', status: 'partly', text: `Room rent: up to ${money(LIMITS.roomDay)} a day. The patient pays the difference.`, plain: `If your room costs ${money(6000)} a day, the plan pays ${money(4000)} and you pay ${money(2000)} for each day.`, words: ['room', 'rent', 'bed', 'ward', 'nursing', 'அறை', 'வாடகை', 'படுக்கை'] },
  { id: '2.2', label: 'Partly covered', short: `Yes, up to ${money(LIMITS.icuDay)} a day`, group: 'Hospital stay', title: 'ICU', status: 'partly', text: `ICU: up to ${money(LIMITS.icuDay)} a day. The patient pays the difference.`, plain: 'Intensive care has its own daily limit, higher than a normal room.', words: ['icu', 'intensive', 'critical', 'ventilator', 'ஐசியு', 'ஐசியூ', 'தீவிர சிகிச்சை'] },
  { id: '2.6', label: 'Partly covered', short: `Yes, up to ${money(LIMITS.ambulance)} for each stay`, group: 'Hospital stay', title: 'Ambulance', status: 'partly', text: `Ambulance: up to ${money(LIMITS.ambulance)} per admission.`, plain: 'One limit for each hospital stay, not for each trip.', words: ['ambulance', 'transport', 'ஆம்புலன்ஸ்'] },
  { id: '3.1', label: 'Partly covered', short: `Yes, and you pay ${LIMITS.copay}% of it`, group: 'Treatment', title: 'Surgery', status: 'partly', text: `Surgery needing admission is covered with a ${LIMITS.copay}% co-pay.`, plain: `You pay ${LIMITS.copay}% of the surgery cost. The plan pays the rest.`, words: ['surgery', 'operation', 'appendix', 'knee', 'hernia', 'co-pay', 'copay', 'bypass', 'replacement', 'operate', 'அறுவை', 'ஆபரேஷன்', 'முழங்கால்', 'குடல்வால்'] },
  { id: '3.4', label: 'Partly covered', short: `Yes, up to ${money(LIMITS.cataractEye)} for each eye`, group: 'Treatment', title: 'Cataract surgery', status: 'partly', text: `Cataract surgery: up to ${money(LIMITS.cataractEye)} per eye.`, plain: 'You pay anything above the limit for each eye.', words: ['cataract', 'eye', 'lens', 'கண்புரை', 'கண் அறுவை', 'கண் ஆபரேஷன்'] },
  { id: '4.1', label: 'Approval needed', short: 'Get approval before a planned stay', group: 'Rules to follow', title: 'Planned admission', status: 'info', text: 'Pre-authorisation: needed before planned admission.', plain: 'Ask the insurer for approval before a planned hospital stay.', words: ['pre-authorisation', 'preauthorisation', 'authorisation', 'approval', 'planned', 'permission', 'pre-auth', 'ஒப்புதல்', 'முன் அனுமதி'] },
  { id: '4.3', label: '30 days', short: `Send it within ${LIMITS.claimDays} days of leaving hospital`, group: 'Rules to follow', title: 'Claim deadline', status: 'info', text: `Claims must be sent within ${LIMITS.claimDays} days of discharge.`, plain: 'Count from the day you leave the hospital.', words: ['submit', 'deadline', 'when', 'days', 'late', 'discharge', 'send', 'how long', 'last date', 'கடைசி', 'எப்போது', 'எத்தனை நாள்', 'நாட்களுக்குள்', 'சமர்ப்பி', 'டிஸ்சார்ஜ்'] },
  { id: '5.2', label: 'Not covered', short: 'No, unless an accident caused it', group: 'Not covered', title: 'Dental treatment', status: 'not', text: 'Dental: not covered unless caused by an accident.', plain: 'Fillings, cleaning and braces are your own cost.', words: ['dental', 'dentist', 'tooth', 'teeth', 'filling', 'braces', 'root canal', 'பல் சிகிச்சை', 'பல் அடை', 'பல் மருத்துவ', 'பற்கள்'] },
  { id: '5.7', label: 'Not covered', short: 'No, you pay for these', group: 'Not covered', title: 'Gloves and masks', status: 'not', text: 'Consumables such as gloves and masks: not covered.', plain: 'Hospitals list these separately. You pay for all of them.', words: ['consumable', 'glove', 'mask', 'syringe', 'ppe', 'cotton', 'disposable', 'கையுறை', 'முகக்கவச', 'மாஸ்க்', 'சிரிஞ்ச்'] },
  { id: '6.1', label: 'Covered after 3 years', short: 'Yes, after 3 years in the plan', group: 'Rules to follow', title: 'Earlier illness', status: 'info', text: 'Pre-existing conditions are covered after 3 years.', plain: 'An illness you had before joining is covered once you complete 3 years in the plan.', words: ['pre-existing', 'preexisting', 'existing', 'diabetes', 'earlier', 'illness', 'condition', 'waiting period', 'years', 'blood pressure', 'asthma', 'thyroid', 'சர்க்கரை நோய்', 'நீரிழிவு', 'ரத்த அழுத்த', 'முன்பே இருந்த', 'ஏற்கனவே', 'ஆஸ்துமா', 'தைராய்டு'] },
];
export const clause = id => CLAUSES.find(c => c.id === id);

export const TERMS = {
  'Co-pay': 'Your share of each bill. With a 10% co-pay on ₹10,000, you pay ₹1,000.',
  'Sum insured': 'The most the policy pays in one year.',
  'Sub-limit': 'A smaller cap on one item, such as room rent.',
  'Pre-authorisation': 'Approval from the insurer before a planned admission.',
};

export const BLANK_COSTS = { kind: 'surgery', eyes: 1, pre: false, roomRate: '', roomDays: '', icuRate: '', icuDays: '', surgery: '', consumables: '', ambulance: '', others: [] };
export const EXAMPLE_COSTS = { ...BLANK_COSTS, roomRate: '6000', roomDays: '3', surgery: '60000', consumables: '3000' };

export function estimate(costs, left = LIMITS.sum) {
  const e = { ...BLANK_COSTS, ...costs }, lines = [];
  const add = (key, name, billed, paid, id, why) => {
    if (!billed) return;
    const p = e.pre ? 0 : Math.round(paid);
    lines.push({ key, name, billed, paid: p, you: billed - p, clause: e.pre ? '6.1' : id, why: e.pre ? 'Earlier illness, under 3 years in the plan.' : why });
  };
  const stay = (key, name, rate, days, cap, id) => add(key, `${name} (${days} ${days === 1 ? 'day' : 'days'})`, rate * days, Math.min(rate, cap) * days, id,
    rate > cap ? `The plan pays up to ${money(cap)} a day.` : 'Within the daily limit.');
  stay('room', 'Room rent', num(e.roomRate), num(e.roomDays), LIMITS.roomDay, '2.1');
  stay('icu', 'ICU', num(e.icuRate), num(e.icuDays), LIMITS.icuDay, '2.2');
  const op = num(e.surgery);
  if (e.kind === 'cataract') {
    const cap = LIMITS.cataractEye * e.eyes;
    add('surgery', `Cataract surgery (${e.eyes === 1 ? '1 eye' : '2 eyes'})`, op, Math.min(op, cap), '3.4', op > cap ? `The plan pays up to ${money(cap)}.` : 'Within the limit.');
  } else if (e.kind === 'dental') add('surgery', 'Dental treatment', op, 0, '5.2', 'The plan pays for dental only after an accident.');
  else add('surgery', 'Surgery', op, op * (100 - LIMITS.copay) / 100, '3.1', `Your ${LIMITS.copay}% share is called a co-pay.`);
  add('consumables', 'Gloves and masks', num(e.consumables), 0, '5.7', 'The plan does not pay for these.');
  const amb = num(e.ambulance);
  add('ambulance', 'Ambulance', amb, Math.min(amb, LIMITS.ambulance), '2.6', amb > LIMITS.ambulance ? `The plan pays up to ${money(LIMITS.ambulance)}.` : 'Within the limit.');
  // Items read from a bill that no clause mentions. Counted as the patient's cost until the insurer confirms.
  e.others.forEach((o, i) => add('other' + i, o.name, num(o.amount), 0, null, 'The sample policy does not mention this. Ask the insurer.'));
  const billed = lines.reduce((s, x) => s + x.billed, 0), covered = lines.reduce((s, x) => s + x.paid, 0);
  const insurer = Math.min(covered, Math.max(0, left));
  return { lines, billed, insurer, you: billed - insurer, over: covered - insurer };
}

// Returns { fieldName: message }. Empty when the costs can be worked out.
export function costErrors(e) {
  const out = {};
  if (num(e.roomRate) && !num(e.roomDays)) out.roomDays = 'Enter the days';
  if (num(e.roomDays) && !num(e.roomRate)) out.roomRate = 'Enter the room rent';
  if (num(e.icuRate) && !num(e.icuDays)) out.icuDays = 'Enter the days';
  if (num(e.icuDays) && !num(e.icuRate)) out.icuRate = 'Enter the ICU cost';
  if (!Object.keys(out).length && !estimate(e).billed) out.surgery = 'Enter at least one cost';
  return out;
}

// Days left to send a claim (clause 4.3). Below 0 means the last day has passed. Dates are YYYY-MM-DD.
export function deadline(discharged, today) {
  const at = Date.parse(discharged); if (Number.isNaN(at) || discharged > today) return null;
  const left = LIMITS.claimDays - Math.round((Date.parse(today) - at) / 864e5);
  return { left, last: new Date(at + LIMITS.claimDays * 864e5).toISOString().slice(0, 10), text: left > 0 ? `${left} ${left === 1 ? 'day' : 'days'} left to submit this claim.` : left === 0 ? 'Today is the last day to submit this claim.' : `The ${LIMITS.claimDays} days to submit this claim have ended.` };
}

export const inPolicyYear = date => date >= POLICY_YEAR.from && date <= POLICY_YEAR.to;
// A claim uses up cover once the insurer has approved it.
export const coverUsed = claims => claims.filter(c => inPolicyYear(c.discharged) && !(c.stage < 2)).reduce((s, c) => s + c.insurer, 0);

// Word matching, not AI. Used until the backend answers questions.
export function findClause(question) {
  const q = question.toLowerCase();
  const scored = CLAUSES.map(c => ({ c, n: c.words.filter(w => new RegExp(`(^|[^a-z])${w}`).test(q)).reduce((s, w) => s + w.length, 0) })).sort((a, b) => b.n - a.n);
  return scored[0].n ? scored[0].c : null;
}
