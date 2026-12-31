// Walks the four tasks from the Evernorth usability sheet, on desktop and phone.
// This proves the app can do each task. It does not replace testing with people.
// Run: npm run build && npm run test:tasks   (set CHROME to a browser path if needed)
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const ONLY = process.env.ONLY, PORT = ONLY === 'phone' ? 4180 : 4179; // ONLY=phone or ONLY=desktop runs half, so both halves can run at once
const SHOTS = process.env.SHOTS; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const BASE = process.env.BASE; // BASE=http://localhost:3000 tests a running server with its database
const server = BASE ? {} : await preview({ preview: { port: PORT } }), base = BASE || `http://localhost:${PORT}`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
let failed = 0;
const AI = {
  policy: q => /cataract/i.test(q) ? { answer: 'Yes, up to Rs 30,000 per eye.', clause: '3.4', found: true } : { answer: 'Up to Rs 99,000.', clause: '2.1', found: true },
  bill: () => ({ items: [{ name: 'Room rent', kind: 'room', amount: 18000, days: 3 }, { name: 'Appendix surgery', kind: 'surgery', amount: 60000 }, { name: 'Gloves and masks', kind: 'consumables', amount: 3000 }, { name: 'Medicines', kind: 'other', amount: 2000 }], total: 83000 }),
  letter: () => ({ letter: 'x' }),
};
for (const [size, viewport] of [['desktop', { width: 1440, height: 960 }], ['phone', { width: 390, height: 844 }]].filter(x => !ONLY || x[0] === ONLY)) for (const withAI of BASE ? [false] : [false, true]) {
  const ctx = await browser.newContext({ viewport, isMobile: size === 'phone', hasTouch: size === 'phone' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(+process.env.WAIT || 2500);
  if (withAI) await page.route('**/api/ai', r => { const b = r.request().postDataJSON(); r.fulfill({ json: { text: JSON.stringify(AI[b.task](b.input)) } }); });
  const shot = async n => { if (!SHOTS || withAI) return; await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${size}-${n}.png`, fullPage: true });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 0, `${n} scrolls sideways by ${over}px`); };
  const task = async (name, fn) => { const label = `${size}, AI ${withAI ? 'stand-in' : 'off'}: ${name}`; try { await fn(); console.log('PASS', label); } catch (e) { failed++; console.log('FAIL', label, '\n    ', e.message.split('\n').slice(0, 6).join('\n     ')); } };
  const has = t => page.getByText(t).first().waitFor();
  const ago = n => { const d = new Date(Date.now() - n * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const home = () => page.goto(base + '/#/app');

  await page.goto(base); await shot('0-landing'); await page.getByRole('link', { name: 'Sign in' }).click(); await shot('0-signin');
  await page.getByRole('button', { name: 'Use the sample account' }).click(); await has('Welcome back, Asha'); await shot('1-home');

  await task('Home opens each part and the member card', async () => {
    await home(); await page.getByRole('link', { name: /SC-0987/ }).waitFor(); await page.getByRole('button', { name: 'View member card' }).click(); const card = page.getByRole('dialog'); await card.getByText('CC-481920').waitFor(); await card.getByText('Asha Kumar').waitFor();
    if (SHOTS && !withAI) { await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${size}-1-card.png` }); }
    await card.getByRole('button', { name: 'Close' }).click(); assert.ok(!await card.isVisible(), 'card stays open');
    if (size === 'phone') { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'My claims' }).click(); } else await page.getByRole('navigation').getByRole('link', { name: 'My claims' }).click();
    await page.getByRole('heading', { name: 'My claims' }).waitFor(); await page.getByLabel('Search by claim number, hospital or treatment').fill('knee'); await has('1 claims found'); assert.equal(await page.getByRole('link', { name: /SC-1024/ }).count(), 0);
  });
  await task('Find out if cataract surgery is covered', async () => {
    await home(); await page.getByRole('link', { name: /Check cover/ }).click(); const ask = page.getByLabel('Treatment, item or question'), go = page.getByRole('button', { name: 'Search', exact: true });
    await ask.fill('Is cataract surgery covered?'); await go.click();
    await has('Yes, up to ₹30,000 for each eye'); await has('Clause 3.4'); await has(withAI ? 'Answered by AI' : 'not by AI'); await shot('2-cover');
    if (withAI) { await ask.fill('room rent'); await go.click(); await has('Yes, up to ₹4,000 a day'); assert.equal(await page.getByText('99,000').count(), 0, 'a wrong AI amount was shown'); }
    await ask.fill('zzzz'); await go.click(); await has(withAI ? 'Yes, up to' : 'Not sure');
  });
  await task('Submit a claim with documents', async () => {
    await home(); await page.getByRole('link', { name: /Submit a claim/ }).click(); await shot('3-claim-upload');
    if (withAI) { await page.getByLabel('Choose your bill').setInputFiles({ name: 'bill.png', mimeType: 'image/png', buffer: await page.screenshot() }); await has('Bill read by AI'); await has('does not mention these');
      await page.getByRole('button', { name: 'Continue' }).click(); await has('Enter the hospital'); await page.getByLabel('Hospital', { exact: true }).fill('Sample City Hospital'); const d = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10); await page.getByLabel('Date of treatment').fill(d(8)); await page.getByLabel('Date you left hospital').fill(d(5)); }
    else await page.getByRole('button', { name: 'Try a sample bill' }).click();
    await has('25 days left to submit this claim.'); await shot('4-claim-check');
    await page.getByLabel('Date you left hospital').fill(ago(27)); await has('3 days left'); await page.waitForTimeout(900);
    await home(); await has('You have an unfinished claim for appendix surgery.'); await has('3 days left'); await shot('4-home-unfinished'); await page.getByRole('button', { name: 'Notifications' }).click(); await page.getByRole('dialog').getByText('You have an unfinished claim. 3 days left').waitFor(); await page.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('link', { name: 'Continue this claim' }).click(); await page.getByLabel('Date you left hospital').fill(ago(40)); await has('The 30 days to submit this claim have ended.'); await page.getByLabel('Date of treatment').fill(ago(8)); await page.getByLabel('Date you left hospital').fill(ago(5)); await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('button', { name: 'Submit claim' }).click(); await has('Missing documents: Discharge summary, Final bill, ID proof'); await shot('5-claim-papers');
    for (const n of ['Discharge summary', 'Final bill', 'ID proof']) await page.getByLabel('Add ' + n).setInputFiles({ name: n + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 ' + n) });
    await page.getByLabel('These details match my bill.').check(); await page.getByRole('button', { name: 'Submit claim' }).click(); await has('Claim submitted'); await has('SC-1032'); await shot('5-claim-done');
    await page.getByRole('link', { name: 'Track my claim' }).click(); await has('Not decided yet.'); await has('ID proof.pdf'); if (BASE) { const href = await page.getByRole('link', { name: /ID proof\.pdf/ }).getAttribute('href'); assert.equal(await page.evaluate(u => fetch(u).then(r => r.text()), href), '%PDF-1.4 ID proof'); } await has(withAI ? '₹17,000' : '₹15,000'); await shot('5-claim-new');
  });
  await task('Help explains the insurance words', async () => { await home(); await has('Welcome back'); assert.equal(await page.getByText('unfinished claim').count(), 0, 'the sent claim still shows as unfinished'); if (size === 'phone') { await page.getByRole('button', { name: 'Menu' }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Help' }).click(); } else await page.getByRole('button', { name: 'Help' }).click(); await has('What is the sum insured?'); await has('What is pre-authorisation?'); if (SHOTS && !withAI) { await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${size}-11-help.png` }); } await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click(); });
  await task('Find why money was not paid', async () => {
    await home(); await page.getByRole('link', { name: /Track a claim/ }).click(); await page.getByRole('heading', { name: 'My claims' }).waitFor(); await shot('6-claims'); await page.getByRole('link', { name: /SC-1024/ }).click();
    await has('Why wasn’t this paid?'); await has('₹15,000'); await has('The plan pays up to ₹4,000 a day.'); await has('The plan does not pay for these.');
    await page.getByText('Clause 2.1').click(); await has('Room rent: up to ₹4,000 a day.'); await shot('7-claim');
  });
  await task('Draft a query letter', async () => {
    await page.goto(base + '/#/app/claims/SC-1024'); await page.getByRole('link', { name: 'Write a query letter' }).click();
    await page.waitForFunction(() => document.querySelector('#letter')?.value.length > 100); const t = await page.locator('#letter').inputValue();
    for (const s of ['SC-1024', '₹6,000', 'clause 2.1', 'Asha Kumar']) assert.ok(t.includes(s), 'letter lacks ' + s);
    await page.getByLabel(/Gloves and masks/).check(); await page.waitForFunction(() => document.querySelector('#letter').value.includes('5.7')); await shot('8-letter');
    await page.getByRole('button', { name: 'Save with the claim' }).click(); await page.waitForURL(/claims\/SC-1024$/); await has('Letter saved');
    await page.goto(base + '/#/app/claims/SC-1031/letter'); await page.waitForFunction(() => /when to expect a decision/.test(document.querySelector('#letter')?.value)); await page.goto(base + '/#/app/claims/SC-0987'); await has('Paid in full');
  });
  await task('Read the cover answer in Tamil and hear it', async () => {
    // Stands in for the voices on a device, because test browsers have none.
    await page.evaluate(() => { const list = [{ lang: 'en-IN' }]; window.said = []; window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } }; Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { list, getVoices: () => list, cancel() { window.said.push('stop'); }, speak(u) { window.said.push(u.text); } } }); });
    const go = h => page.evaluate(x => { location.hash = x; }, h), said = () => page.evaluate(() => window.said.join(' '));
    await go('/app/cover'); await page.getByRole('button', { name: 'Read aloud' }).click(); await page.getByRole('button', { name: 'Stop' }).click(); assert.match(await said(), /up to 30000 rupees for each eye\..*Clause 3\.4\..* stop$/);
    await go('/app/settings'); await page.getByRole('button', { name: 'தமிழ்' }).click(); if (SHOTS && !withAI) await shot('10-settings-tamil');
    await go('/app/cover'); await has('ஆம், ஒவ்வொரு கண்ணுக்கும் ₹30,000 வரை'); const left = (await page.locator('main').innerText()).match(/[A-Za-z][A-Za-z ]{2,}/g).filter(x => x !== 'Essential Plus'); assert.deepEqual(left, [], 'English left on the Tamil page');
    const listen = page.getByRole('button', { name: 'படித்துக் காட்டு' }); await listen.click(); await has('தமிழ்க் குரல் இல்லை'); if (SHOTS && !withAI) await shot('10-no-voice');
    await page.evaluate(() => speechSynthesis.list.push({ lang: 'ta-IN' })); await listen.click(); await page.getByRole('button', { name: 'நிறுத்து' }).waitFor(); assert.match(await said(), /30000 ரூபாய் வரை/);
    await page.getByRole('button', { name: 'அறை வாடகை' }).click(); await listen.waitFor(); await has('ஒரு நாளைக்கு ₹4,000 வரை'); await shot('10-cover-tamil');
    await page.getByLabel('சிகிச்சை, பொருள் அல்லது கேள்வி').fill('கையுறைக்கு பணம் கிடைக்குமா?'); await page.getByRole('button', { name: 'தேடு', exact: true }).click(); if (!withAI) await has('AI பயன்படுத்தவில்லை');
    await go('/app/settings'); await page.getByRole('button', { name: 'English' }).click();
  });
  if (!withAI) await task('Other pages open and fit', async () => { await page.goto(base + '/#/app/estimate'); await page.getByRole('heading', { name: 'What will I pay?' }).waitFor(); await has('₹66,000'); await page.getByLabel('Room rent per day').fill('4000'); await page.getByRole('button', { name: 'Calculate estimate' }).click(); await has('₹9,000'); await shot('9-estimate'); await page.goto(base + '/#/app/settings'); await has('Large text'); await shot('9-settings');
    if (size === 'desktop') { await page.getByRole('button', { name: 'Dark' }).click(); await page.goto(base + '/#/app/claims/SC-1024'); await has('Why wasn’t this'); await shot('9-dark'); await home(); await has('Welcome back'); await shot('9-dark-home'); await page.goto(base + '/#/app/cover'); await has('Clause 3.4'); await shot('9-dark-cover'); } });
  if (errors.length) { failed++; console.log('FAIL page errors:', errors.slice(0, 3)); }
  await ctx.close();
}
await browser.close(); await server.close?.(); console.log(failed ? `${failed} failed` : 'All passed'); process.exit(failed ? 1 : 0);
