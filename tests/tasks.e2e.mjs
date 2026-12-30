// Walks the four tasks from the Evernorth usability sheet, on desktop and phone.
// This proves the app can do each task. It does not replace testing with people.
// Run: npm run build && npm run test:tasks   (set CHROME to a browser path if needed)
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const ONLY = process.env.ONLY, PORT = ONLY === 'phone' ? 4180 : 4179; // ONLY=phone or ONLY=desktop runs half, so both halves can run at once
const SHOTS = process.env.SHOTS; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const server = await preview({ preview: { port: PORT } }), base = `http://localhost:${PORT}`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' });
let failed = 0;
const AI = {
  policy: q => /cataract/i.test(q) ? { answer: 'Yes, up to Rs 30,000 per eye.', clause: '3.4', found: true } : { answer: 'Up to Rs 99,000.', clause: '2.1', found: true },
  bill: () => ({ items: [{ name: 'Room rent', kind: 'room', amount: 18000, days: 3 }, { name: 'Appendix surgery', kind: 'surgery', amount: 60000 }, { name: 'Gloves and masks', kind: 'consumables', amount: 3000 }, { name: 'Medicines', kind: 'other', amount: 2000 }], total: 83000 }),
  letter: () => ({ letter: 'x' }),
};
for (const [size, viewport] of [['desktop', { width: 1440, height: 960 }], ['phone', { width: 390, height: 844 }]].filter(x => !ONLY || x[0] === ONLY)) for (const withAI of [false, true]) {
  const ctx = await browser.newContext({ viewport, isMobile: size === 'phone', hasTouch: size === 'phone' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(2500);
  if (withAI) await page.route('**/api/ai', r => { const b = r.request().postDataJSON(); r.fulfill({ json: { text: JSON.stringify(AI[b.task](b.input)) } }); });
  const shot = async n => { if (!SHOTS || withAI) return; await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${size}-${n}.png`, fullPage: true });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 0, `${n} scrolls sideways by ${over}px`); };
  const task = async (name, fn) => { const label = `${size}, AI ${withAI ? 'stand-in' : 'off'}: ${name}`; try { await fn(); console.log('PASS', label); } catch (e) { failed++; console.log('FAIL', label, '\n    ', e.message.split('\n').slice(0, 6).join('\n     ')); } };
  const has = t => page.getByText(t).first().waitFor();
  const home = () => page.goto(base + '/#/app');

  await page.goto(base); await shot('0-landing'); await page.getByRole('link', { name: 'Sign in' }).click(); await shot('0-signin');
  await page.getByRole('button', { name: 'Use the sample account' }).click(); await has('Hello, Asha'); await shot('1-home');

  await task('Home shows other claims and the plan card', async () => {
    await home(); await page.getByRole('link', { name: /SC-0987/ }).waitFor(); await has('Plan pays 81%');
    await page.getByRole('button', { name: 'Show my plan card' }).click(); const card = page.getByRole('dialog'); await card.getByText('SHP-000-SAMPLE').waitFor(); await card.getByText('Asha Kumar').waitFor();
    if (SHOTS && !withAI) { await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${size}-1-card.png` }); }
    await card.getByRole('button', { name: 'Close' }).click(); assert.ok(!await card.isVisible(), 'card stays open'); await page.getByRole('link', { name: 'See all claims' }).click(); await page.getByRole('heading', { name: 'My claims' }).waitFor();
  });
  await task('Find out if cataract surgery is covered', async () => {
    await home(); await page.getByLabel('Treatment, item or question').fill('cataract surgery'); await page.getByRole('button', { name: 'Check' }).click();
    await has('Yes, up to ₹30,000 for each eye'); await has('Clause 3.4'); await has(withAI ? 'Answered by AI' : 'not by AI'); await shot('2-cover');
    if (withAI) { await page.getByLabel('Treatment, item or question').fill('room rent'); await page.getByRole('button', { name: 'Check' }).click(); await has('Yes, up to ₹4,000 a day'); assert.equal(await page.getByText('99,000').count(), 0, 'a wrong AI amount was shown'); }
  });
  await task('Submit a claim with documents', async () => {
    await home(); await page.getByRole('link', { name: 'Send a claim' }).click();
    await page.getByRole('button', { name: 'Next, the bill' }).click(); await has('Enter the treatment');
    await page.getByLabel('What was the treatment?').fill('Appendix surgery'); await page.getByLabel('Which hospital?').fill('Sample City Hospital');
    const d = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10); await page.getByLabel('When did you leave hospital?').fill(d); await shot('3-claim-stay');
    await page.getByRole('button', { name: 'Next, the bill' }).click();
    if (withAI) { await page.locator('input[type=file]').setInputFiles({ name: 'bill.png', mimeType: 'image/png', buffer: await page.screenshot() }); await has('Bill read by AI'); await has('does not mention this'); }
    else await page.getByRole('button', { name: 'Use the sample bill' }).click();
    await shot('4-claim-bill'); await page.getByRole('button', { name: 'Next, the papers' }).click();
    assert.ok(await page.getByRole('button', { name: 'Send claim' }).isDisabled(), 'claim can be sent without papers');
    for (const n of ['Discharge summary', 'Final bill', 'ID proof']) { if (n === 'ID proof') await shot('5-claim-papers'); await page.getByLabel('Choose file for ' + n).setInputFiles({ name: n + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }); }
    await page.getByRole('button', { name: 'Send claim' }).click(); await page.waitForURL(/claims\/SC-1025/); await has('You are here');
  });
  await task('Find why money was not paid', async () => {
    await page.goto(base + '/#/app/claims'); await shot('6-claims'); await page.getByRole('link', { name: /SC-1024/ }).click();
    await has('Why some of it is not paid'); await has('₹15,000'); await has('The plan pays up to ₹4,000 a day.'); await has('The plan does not pay for these.');
    await page.getByText('Read clause 2.1').click(); await has('Room rent: up to ₹4,000 a day.'); await page.getByText('Read clause 2.1').click(); await shot('7-claim');
  });
  await task('Draft a query letter', async () => {
    await page.goto(base + '/#/app/claims/SC-1024'); await page.getByRole('link', { name: 'Write to the insurer about this' }).click();
    await page.waitForFunction(() => document.querySelector('#letter')?.value.length > 100); const t = await page.locator('#letter').inputValue();
    for (const s of ['SC-1024', '₹6,000', 'clause', 'Asha Kumar']) assert.ok(t.includes(s), 'letter lacks ' + s);
    await shot('8-letter'); await page.getByRole('button', { name: 'Save with the claim' }).click(); await page.waitForURL(/claims\/SC-1024$/); await has('Letter saved');
  });
  if (!withAI) await task('Other pages open and fit', async () => { await page.goto(base + '/#/app/estimate'); await page.getByRole('heading', { name: 'Read my bill' }).waitFor(); await shot('9-bill'); await page.goto(base + '/#/app/settings'); await has('Large text'); await shot('9-settings');
    if (size === 'desktop') { await page.getByRole('button', { name: 'Dark' }).click(); await page.goto(base + '/#/app/claims/SC-1024'); await has('Why some'); await shot('9-dark'); } });
  if (errors.length) { failed++; console.log('FAIL page errors:', errors.slice(0, 3)); }
  await ctx.close();
}
await browser.close(); await server.close?.(); console.log(failed ? `${failed} failed` : 'All passed'); process.exit(failed ? 1 : 0);
