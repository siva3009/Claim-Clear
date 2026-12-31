// Checks accounts and claims on a running server.  BASE=http://localhost:3000 npm run test:server
import test from 'node:test';
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://localhost:3000';
const person = () => { let cookie = ''; return async (method, path, body, type = 'application/json') => { const r = await fetch(`${BASE}/api/data?path=${encodeURIComponent(path)}`, { method, headers: { 'Content-Type': type, cookie }, body: body && JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) { assert.match(c, /HttpOnly/); cookie = c.split(';')[0]; } return { status: r.status, data: await r.json() }; }; };
const email = `test-${Date.now()}@example.com`, papers = ['Discharge summary', 'Final bill', 'ID proof'].map(name => ({ name, file: 'x.pdf' }));
const claim = { treatment: 'Appendix surgery', hospital: 'Sample City Hospital', discharged: '2026-12-26', documents: papers, costs: { roomRate: '6000', roomDays: '3', surgery: '60000', consumables: '3000' } };

test('signed out people see nothing', async () => { const a = person(); assert.equal((await a('GET', '/status')).data.database, true); assert.equal((await a('GET', '/session')).data, null); assert.equal((await a('GET', '/claims')).status, 401); });
test('account, password and sign out', async () => {
  const a = person();
  assert.equal((await a('POST', '/session', { isNew: true, name: 'Ravi', email, password: 'short' })).status, 400);
  assert.equal((await a('POST', '/session', { isNew: true, name: 'Ravi', email, password: 'long enough 1' })).status, 200);
  assert.equal((await a('GET', '/session')).data.name, 'Ravi');
  await a('DELETE', '/session'); assert.equal((await a('GET', '/claims')).status, 401);
  assert.equal((await a('POST', '/session', { email, password: 'wrong password' })).status, 401);
  assert.equal((await a('POST', '/session', { email, password: 'long enough 1' })).status, 200);
  assert.equal((await person()('POST', '/session', { isNew: true, name: 'X', email, password: 'long enough 1' })).status, 409);
});
test('a claim is saved, worked out on the server and private', async () => {
  const a = person(), b = person(); await a('POST', '/session', { sample: true }); await b('POST', '/session', { sample: true });
  const c = await a('POST', '/claims', { ...claim, insurer: 999999, you: 0 }); assert.deepEqual([c.data.id, c.data.billed, c.data.insurer, c.data.you], ['SC-1032', 81000, 66000, 15000]);
  assert.equal((await a('GET', '/claims/SC-1032')).data.lines.length, 3); assert.equal((await b('GET', '/claims/SC-1032')).status, 404);
  assert.equal((await a('GET', '/claims')).data[0].id, 'SC-1032');
  assert.equal((await a('POST', '/claims', { ...claim, documents: [] })).status, 400);
  const two = await Promise.all([a('POST', '/claims', claim), a('POST', '/claims', claim)]); assert.deepEqual(two.map(x => x.data.id).sort(), ['SC-1033', 'SC-1034']);
  assert.equal((await a('POST', '/claims/SC-1032/letters', { text: 'Hello' })).data.letters[0].text, 'Hello');
  assert.equal((await a('POST', '/claims/SC-1032/advance')).data.dates.length, 3);
  await a('POST', '/reset', {}); assert.equal((await a('GET', '/claims')).data.length, 3);
});
test('questions and letters', async () => {
  const a = person(); await a('POST', '/session', { sample: true });
  assert.equal((await a('POST', '/questions', { text: "Is cataract surgery covered? '; drop table users;--" })).data[0].clause, '3.4');
  assert.match((await a('POST', '/letter-draft', { claimId: 'SC-1024', line: 'room' })).data.text, /₹6,000.*clause 2\.1/s);
  assert.equal((await a('POST', '/questions', { text: 'x' }, 'text/plain')).status, 415);
});
test('ten wrong passwords lock the account', async () => {
  const a = person(), e = 'lock-' + email; await a('POST', '/session', { isNew: true, name: 'L', email: e, password: 'long enough 1' });
  for (let i = 0; i < 10; i++) await a('POST', '/session', { email: e, password: 'wrong password' });
  assert.equal((await a('POST', '/session', { email: e, password: 'long enough 1' })).status, 429);
});
test('papers and the unfinished claim are private to one account', async () => {
  const login = async () => { const r = await fetch(`${BASE}/api/data?path=/session`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"sample":true}' }); return r.headers.get('set-cookie').split(';')[0]; };
  const a = await login(), b = await login(), api = (cookie, method, path, body, type = 'application/json') => fetch(`${BASE}/api/data?path=${path}`, { method, headers: { cookie, 'Content-Type': type, 'X-File-Name': encodeURIComponent('என் bill (1).pdf') }, body });
  const put = (who, data, type = 'application/octet-stream') => api(who, 'POST', '/files', data, type), pdf = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.from([0, 255, 128, 10])]);
  assert.equal((await put('', pdf)).status, 401); assert.equal((await put(a, '<script>')).status, 400); assert.equal((await put(a, pdf, 'text/plain')).status, 415);
  assert.equal((await put(a, Buffer.concat([pdf, Buffer.alloc(4194304)]))).status, 413);
  const { id } = await (await put(a, pdf)).json(), got = await api(a, 'GET', `/files/${id}`);
  assert.deepEqual(Buffer.from(await got.arrayBuffer()), pdf); assert.equal(got.headers.get('content-type'), 'application/pdf'); assert.equal(got.headers.get('x-content-type-options'), 'nosniff'); assert.match(got.headers.get('content-disposition'), /%20bill%20%281%29\.pdf$/);
  assert.equal((await api(b, 'GET', `/files/${id}`)).status, 404); assert.equal((await api('', 'GET', `/files/${id}`)).status, 401);
  const body = JSON.stringify({ ...claim, documents: papers.map((d, i) => i ? d : { ...d, id }) });
  assert.equal((await api(b, 'POST', '/claims', body)).status, 400, 'used another person\'s paper');
  await api(a, 'PUT', '/draft', JSON.stringify({ hospital: 'H', discharged: '2026-12-26' })); assert.equal((await (await api(a, 'GET', '/draft')).json()).hospital, 'H'); assert.equal(await (await api(b, 'GET', '/draft')).json(), null);
  await api(a, 'POST', '/claims', body); assert.equal((await (await api(a, 'GET', '/claims/SC-1032')).json()).documents[0].id, id); assert.equal(await (await api(a, 'GET', '/draft')).json(), null);
  for (let i = 0; i < 6; i++) await put(a, Buffer.concat([pdf, Buffer.alloc(4000000)])); assert.equal((await put(a, Buffer.concat([pdf, Buffer.alloc(4000000)]))).status, 400, 'no limit for one account');
  await api(a, 'POST', '/reset', '{}'); assert.equal((await api(a, 'GET', `/files/${id}`)).status, 404);
});
