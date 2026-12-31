import test from 'node:test';
import assert from 'node:assert/strict';
import { gemini } from '../api/ai.js';
const reply = t => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }));
const withFetch = async (f, run) => { const old = globalThis.fetch, log = console.error; globalThis.fetch = f; console.error = () => {}; try { return await run(); } finally { globalThis.fetch = old; console.error = log; } };
test('one model is enough when it answers', async () => { let n = 0; assert.equal(await withFetch(async () => { n++; return reply('a'); }, () => gemini('policy', 'q', null, 'k')), 'a'); await new Promise(r => setTimeout(r, 20)); assert.equal(n, 1); });
test('a busy or silent first model hands over to the second', async () => {
  const busy = async u => u.includes('lite') ? reply('b') : new Response('{}', { status: 503 });
  assert.equal(await withFetch(busy, () => gemini('policy', 'q', null, 'k')), 'b');
  const silent = (u, o) => u.includes('lite') ? Promise.resolve(reply('c')) : new Promise((_, no) => o.signal.addEventListener('abort', () => no(new Error('x'))));
  assert.equal(await withFetch(silent, () => gemini('policy', 'q', null, 'k')), 'c');
});
test('a wrong key is reported', async () => { await assert.rejects(withFetch(async () => new Response('{}', { status: 400 }), () => gemini('policy', 'q', null, 'k')), /400/); });
