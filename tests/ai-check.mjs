// Asks the real AI the 20 questions and writes a CSV you can copy into the "AI Checks" sheet.
// Run: GEMINI_API_KEY=your-key npm run ai-check
import { writeFileSync } from 'node:fs';
import { gemini } from '../api/ai.js';
import { checkAnswer, parse } from '../src/lib/ai.js';
import { QUESTIONS } from './questions.js';

if (!process.env.GEMINI_API_KEY) { console.log('Set GEMINI_API_KEY first. Nothing was checked.'); process.exit(1); }
const rows = [['App', 'Feature', 'Input you gave', 'Expected', 'What the AI said', 'Clause it gave', 'Right clause (Y/N)', 'Passed the app check (Y/N)']]; let right = 0;
for (const [q, want] of QUESTIONS) {
  let r = {}, err = ''; try { r = parse(await gemini('policy', q)); } catch (e) { err = e.message; }
  const got = r.found === false ? null : String(r.clause || '').replace(/clause/i, '').trim() || null, ok = !err && got === want; right += ok;
  rows.push(['claimclear', 'Cover check and Ask', q, want ? 'Clause ' + want : 'Not sure', err || r.answer, got || 'none', ok ? 'Y' : 'N', checkAnswer(r) ? 'Y' : 'N']);
  await new Promise(s => setTimeout(s, 1500));
}
writeFileSync('ai-check.csv', '\ufeff' + rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'));
console.log(`${right} of ${QUESTIONS.length} right. Read each answer yourself too: see ai-check.csv`);
