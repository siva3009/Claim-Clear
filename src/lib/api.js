// Every screen gets its data through request(). Nothing else touches storage.
// If the server has a database, it answers (api/data.js). If not, the small
// stand-in below answers from this browser, using the same paths and shapes.
import { coverUsed, LIMITS, POLICY_YEAR } from './policy.js';
import { ai, billToCosts } from './ai.js';
import { answer, buildClaim, PLAN, sampleClaims, writeLetter } from './claims.js';
export { DOCS } from './claims.js';

const SERVER = import.meta.env.MODE === 'single' ? '' : '/api/data';
export let isDemo = true; // false once the server says it has a database
let checked;

async function call(method, path, body) {
  const file = body instanceof Blob; // a paper is sent as it is, everything else as JSON
  const r = await fetch(`${SERVER}?path=${encodeURIComponent(path)}`, { method, headers: file ? { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(body.name) } : { 'Content-Type': 'application/json' }, body: file ? body : body && JSON.stringify(body) });
  if (r.status === 413) throw new Error('This file is too large to save.');
  if (!r.headers.get('content-type')?.includes('json') || r.status === 501) return { off: true };
  const data = await r.json(); if (!r.ok) throw new Error(data?.error || 'Something went wrong. Try again.');
  return { data };
}
// Asks once whether there is a server. A server that is there but failing is an error, not a reason to switch.
const check = () => checked ||= (SERVER ? call('GET', '/session') : Promise.resolve({ off: true })).then(r => { isDemo = !!r.off; }).catch(e => { checked = null; throw e; });

export async function request(method, path, body) {
  if (path === '/bill-read') return billToCosts(await ai('bill', '', body.image));
  await check();
  return isDemo ? standIn(method, path, body) : (await call(method, path, body)).data;
}

export const fileUrl = id => `${SERVER}?path=/files/${id}`; // opens only for the account that saved it

// ---------- Stand-in for the server ----------
const KEY = 'claimclear-web-v3';
let memory;
const seed = () => ({ user: null, questions: [], claims: sampleClaims() });
const read = () => { if (memory) return memory; try { memory = JSON.parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ } return memory ||= seed(); };
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* keep in memory */ } };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fail = m => { throw new Error(m); };

async function standIn(method, path, body = {}) {
  const db = read(), [, root, id, sub] = path.split('/'), op = `${method} /${root}${id ? '/:id' : ''}${sub ? '/' + sub : ''}`;
  const find = () => byId(db, id);
  const left = () => Math.max(0, LIMITS.sum - coverUsed(db.claims));
  const out = await (async () => {
    switch (op) {
      case 'GET /session': return db.user;
      // The password is never read or kept here. Real sign-in needs the backend.
      case 'POST /session': return db.user = { name: body.name || 'Asha Kumar', email: body.email };
      case 'DELETE /session': db.user = null; return null;
      case 'PATCH /session': Object.assign(db.user, body); return db.user;
      case 'GET /policy': return { ...PLAN, left: left(), used: LIMITS.sum - left(), ...POLICY_YEAR };
      case 'GET /claims': return db.claims;
      case 'POST /claims': { const c = buildClaim(body, db.claims, left(), today()); db.claims.unshift(c); db.draft = null; return c; }
      case 'POST /files': return { id: null }; // without a server only the file name is kept
      case 'GET /draft': return db.draft ?? null;
      case 'PUT /draft': return db.draft = body;
      case 'DELETE /draft': return db.draft = null;
      case 'GET /claims/:id': return find();
      case 'POST /claims/:id/advance': { const c = find(); if (c.stage < 3) { c.stage++; c.dates.push(today()); } return c; }
      case 'POST /claims/:id/letters': { const c = find(); c.letters.unshift({ text: body.text, date: today() }); return c; }
      case 'GET /questions': return db.questions;
      case 'POST /questions': {
        const a = await answer(body.text, ai);
        db.questions = [{ text: body.text, ...a }, ...db.questions.filter(q => q.text !== body.text)].slice(0, 12);
        return db.questions;
      }
      case 'DELETE /questions': return db.questions = [];
      case 'POST /letter-draft': return writeLetter(byId(db, body.claimId), body.line, db.user?.name, ai);
      case 'POST /reset': memory = { ...seed(), user: db.user }; return null;
      default: return fail('Unknown request: ' + op);
    }
  })();
  write();
  return structuredClone(out);
}
const byId = (db, id) => db.claims.find(c => c.id === id) || fail('We could not find that claim.');
