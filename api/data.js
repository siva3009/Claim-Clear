// Vercel server function: accounts, claims, letters and questions, kept in PostgreSQL.
// Set DATABASE_URL (Vercel adds it when you connect a Neon database).
// Called as /api/data?path=/claims/SC-1024 with the normal GET, POST, PATCH and DELETE methods.
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import pg from 'pg';
import { gemini } from './ai.js';
import { parse } from '../src/lib/ai.js';
import { answer, buildClaim, PLAN, sampleClaims, writeLetter } from '../src/lib/claims.js';
import { coverUsed, POLICY_YEAR } from '../src/lib/policy.js';

const URL_ = process.env.DATABASE_URL || process.env.POSTGRES_URL, DAY = 864e5;
const SCHEMA = URL_ && readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
const pool = URL_ && new pg.Pool({ connectionString: URL_, max: 3 });
pool?.on('error', e => console.error('Database connection lost:', e.message));
let ready;
const setup = () => ready ||= tx(async q => { await q('select pg_advisory_xact_lock(481920)'); await q(SCHEMA); }).catch(e => { ready = null; throw e; });
async function tx(work) {
  const c = await pool.connect();
  try { await c.query('begin'); const out = await work((s, v) => c.query(s, v).then(r => r.rows)); await c.query('commit'); return out; }
  catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
}
const run = (s, v) => pool.query(s, v).then(r => r.rows);
class Bad extends Error { constructor(message, status = 400) { super(message); this.status = status; } }

const derive = promisify(scrypt), sha = t => createHash('sha256').update(t).digest('hex');
const hash = async (p, salt = randomBytes(16).toString('hex')) => `${salt}:${(await derive(p, salt, 64)).toString('hex')}`;
const same = async (p, saved) => { const now = await hash(p, saved.split(':')[0]); return now.length === saved.length && timingSafeEqual(Buffer.from(now), Buffer.from(saved)); };
const ai = async (task, input) => { if (!process.env.GEMINI_API_KEY) throw new Error('AI is not connected.'); return parse(await gemini(task, input)); };
// The first bytes show what a file really is, whatever its name says.
const MB = 1048576, FILE_MAX = 4 * MB, USER_MAX = 25 * MB, ALL_MAX = 300 * MB; // the free database holds 512 MB
const kind = b => b.subarray(0, 5).toString('latin1') === '%PDF-' ? 'application/pdf' : b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ? 'image/png' : b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'image/jpeg' : null;
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

async function insert(q, user, c) {
  await q('insert into claims (user_id,id,treatment,hospital,discharged,submitted,stage,dates,costs,billed,insurer,you) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)', [user, c.id, c.treatment, c.hospital, c.discharged, c.submitted, c.stage, JSON.stringify(c.dates), JSON.stringify(c.costs), c.billed, c.insurer, c.you]);
  for (const [i, l] of c.lines.entries()) await q('insert into claim_lines values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [user, c.id, i, l.key, l.name, l.billed, l.paid, l.you, l.clause, l.why]);
  for (const [i, d] of c.documents.entries()) await q('insert into documents (user_id,claim_id,position,name,file,file_id) values ($1,$2,$3,$4,$5,$6)', [user, c.id, i, d.name, d.file, d.id || null]);
}
const samples = async (q, user) => { for (const c of sampleClaims().reverse()) await insert(q, user, c); };
// Every read asks for one user's rows, so nobody can open another person's claim.
const claimsOf = (q, user, id = null) => q(`select c.id, c.treatment, c.hospital, c.discharged, c.submitted, c.stage, c.dates, c.costs, c.billed, c.insurer, c.you,
  (select coalesce(jsonb_agg(jsonb_build_object('key', l.key, 'name', l.name, 'billed', l.billed, 'paid', l.paid, 'you', l.you, 'clause', l.clause, 'why', l.why) order by l.position), '[]') from claim_lines l where l.user_id = c.user_id and l.claim_id = c.id) as lines,
  (select coalesce(jsonb_agg(jsonb_build_object('name', d.name, 'file', d.file, 'id', d.file_id) order by d.position), '[]') from documents d where d.user_id = c.user_id and d.claim_id = c.id) as documents,
  (select coalesce(jsonb_agg(jsonb_build_object('text', t.text, 'date', t.date) order by t.id desc), '[]') from letters t where t.user_id = c.user_id and t.claim_id = c.id) as letters
  from claims c where c.user_id = $1 and ($2::text is null or c.id = $2) order by c.added desc`, [user, id]);
const one = async (q, user, id) => (await claimsOf(q, user, id))[0] || (() => { throw new Bad('We could not find that claim.', 404); })();
const questions = user => run('select text, clause, answer, by from questions where user_id = $1 order by asked_at desc limit 12', [user]);

async function signIn(b) {
  if (b.sample) return tx(async q => {
    await q("delete from users where password_hash is null and created_at < now() - interval '30 days'");
    const [u] = await q('insert into users (name, email) values ($1, $2) returning id, name, email', ['Asha Kumar', `sample-${randomBytes(6).toString('hex')}@example.com`]);
    await samples(q, u.id); return u;
  });
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200), password = String(b.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Bad('Enter an email like name@example.com.');
  if (password.length < 8 || password.length > 200) throw new Bad('Use a password of 8 characters or more.');
  if (b.isNew) {
    const name = String(b.name || '').trim().slice(0, 80); if (!name) throw new Bad('Enter your name.');
    const hashed = await hash(password);
    return tx(async q => { const [u] = await q('insert into users (name, email, password_hash) values ($1, $2, $3) on conflict (email) do nothing returning id, name, email', [name, email, hashed]); if (!u) throw new Bad('That email already has an account. Sign in instead.', 409); await samples(q, u.id); return u; });
  }
  const [u] = await run('select *, locked_until > now() as locked from users where email = $1', [email]);
  if (u?.locked) throw new Bad('Too many tries. Wait 15 minutes, then try again.', 429);
  if (!u?.password_hash || !await same(password, u.password_hash)) {
    if (u) await run("update users set tries = case when tries >= 9 then 0 else tries + 1 end, locked_until = case when tries >= 9 then now() + interval '15 minutes' end where id = $1", [u.id]);
    throw new Bad('The email or password is wrong.', 401);
  }
  await run('update users set tries = 0, locked_until = null where id = $1', [u.id]);
  return u;
}

async function handle(req, res) {
  const path = String(req.query?.path || ''), [, root, id, sub] = path.split('/'), b = req.body && typeof req.body === 'object' ? req.body : {};
  const op = `${req.method} /${root}${id ? '/:id' : ''}${sub ? '/' + sub : ''}`;
  const cookie = (v, age) => res.setHeader('Set-Cookie', `cc_session=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${process.env.VERCEL ? '; Secure' : ''}`);
  const token = /(?:^|;\s*)cc_session=([a-f0-9]{64})/.exec(req.headers.cookie || '')?.[1], pub = u => ({ name: u.name, email: u.email });
  // Open /api/data?path=/status in a browser to see what is connected. It shows no secrets.
  if (op === 'GET /status') return { database: true, ai: Boolean(process.env.GEMINI_API_KEY) };
  if (op === 'POST /session') {
    const u = await signIn(b), t = randomBytes(32).toString('hex');
    await run('delete from sessions where expires_at < now()'); await run('insert into sessions values ($1, $2, $3)', [sha(t), u.id, new Date(Date.now() + 30 * DAY)]);
    cookie(t, 30 * 86400); return pub(u);
  }
  const [me] = token ? await run('select u.id, u.name, u.email from sessions s join users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()', [sha(token)]) : [];
  if (op === 'GET /session') return me ? pub(me) : null;
  if (!me) throw new Bad('Please sign in again.', 401);
  const left = async q => { const all = await claimsOf(q, me.id); return { all, left: Math.max(0, PLAN.sum - coverUsed(all)) }; };
  switch (op) {
    case 'DELETE /session': await run('delete from sessions where token_hash = $1', [sha(token)]); cookie('', 0); return null;
    case 'PATCH /session': { const name = String(b.name || '').trim().slice(0, 80); if (!name) throw new Bad('Enter your name.'); return pub((await run('update users set name = $2 where id = $1 returning name, email', [me.id, name]))[0]); }
    case 'GET /policy': { const x = await left(run); return { ...PLAN, left: x.left, used: PLAN.sum - x.left, ...POLICY_YEAR }; }
    case 'GET /claims': return claimsOf(run, me.id);
    case 'POST /claims': return tx(async q => {
      await q('select id from users where id = $1 for update', [me.id]); // one new claim at a time, so numbers never clash
      const x = await left(q); let c; try { c = buildClaim(b, x.all, x.left, today()); } catch (e) { throw new Bad(e.message); }
      if (c.discharged > today()) throw new Bad('The date you left hospital is in the future.');
      const ids = [...new Set(c.documents.map(d => d.id).filter(Boolean))];
      if (ids.length && (await q('select id from files where user_id = $1 and id = any($2) for share', [me.id, ids])).length < ids.length) throw new Bad('A paper was not saved. Add it again.');
      await insert(q, me.id, c); await q('delete from drafts where user_id = $1', [me.id]); return c; });
    case 'POST /files': {
      const data = req.body, type = Buffer.isBuffer(data) && kind(data); if (!type) throw new Bad('This is not a PDF, JPG or PNG file.');
      if (data.length > FILE_MAX) throw new Bad('This file is over 4 MB. Choose a smaller one.', 413);
      let name = 'paper'; try { name = decodeURIComponent(req.headers['x-file-name'] || '').replace(/[\x00-\x1f]/g, '').trim().slice(0, 120) || name; } catch { /* keep the plain name */ }
      return tx(async q => {
        await q('select id from users where id = $1 for update', [me.id]);
        await q("delete from files f where created_at < now() - interval '1 day' and not exists (select 1 from documents d where d.file_id = f.id)"); // papers whose claim was never sent
        const [n] = await q('select coalesce(sum(size), 0)::float8 as total, coalesce(sum(size) filter (where user_id = $1), 0)::float8 as mine from files', [me.id]);
        if (n.mine + data.length > USER_MAX) throw new Bad('Your account can hold 25 MB of papers, and this one does not fit.');
        if (n.total + data.length > ALL_MAX) throw new Bad('The demo has no room for more papers. Use the sample documents.', 507);
        const id = randomBytes(16).toString('hex'); await q('insert into files (id, user_id, name, type, size, data) values ($1, $2, $3, $4, $5, $6)', [id, me.id, name, type, data.length, data]); return { id }; }); }
    case 'GET /files/:id': {
      const [f] = await run('select name, type, data from files where user_id = $1 and id = $2', [me.id, id]); if (!f) throw new Bad('We could not find that paper.', 404);
      for (const [k, v] of [['Content-Type', f.type], ['X-Content-Type-Options', 'nosniff'], ['Cross-Origin-Resource-Policy', 'same-origin'], ['Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(f.name.toWellFormed()).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}`]]) res.setHeader(k, v);
      return f.data; }
    case 'GET /draft': return (await run('select data from drafts where user_id = $1', [me.id]))[0]?.data;
    case 'PUT /draft': { const data = JSON.stringify(b); if (data.length > 20000) throw new Bad('This claim is too long to save.'); await run('insert into drafts values ($1, $2) on conflict (user_id) do update set data = excluded.data', [me.id, data]); return b; }
    case 'DELETE /draft': await run('delete from drafts where user_id = $1', [me.id]); return null;
    case 'GET /claims/:id': return one(run, me.id, id);
    case 'POST /claims/:id/advance': await run('update claims set stage = stage + 1, dates = dates || to_jsonb($3::text) where user_id = $1 and id = $2 and stage < 3', [me.id, id, today()]); return one(run, me.id, id);
    case 'POST /claims/:id/letters': { const text = String(b.text || '').trim().slice(0, 5000); if (!text) throw new Bad('The letter is empty.'); await one(run, me.id, id); await run('insert into letters (user_id, claim_id, text, date) values ($1, $2, $3, $4)', [me.id, id, text, today()]); return one(run, me.id, id); }
    case 'POST /letter-draft': return writeLetter(await one(run, me.id, String(b.claimId)), b.line, me.name, ai);
    case 'GET /questions': return questions(me.id);
    case 'POST /questions': { const text = String(b.text || '').trim().slice(0, 300); if (!text) throw new Bad('Type a question.'); const a = await answer(text, ai);
      await run('insert into questions (user_id, text, clause, answer, by) values ($1, $2, $3, $4, $5) on conflict (user_id, text) do update set clause = excluded.clause, answer = excluded.answer, by = excluded.by, asked_at = clock_timestamp()', [me.id, text, a.clause, a.answer, a.by]); return questions(me.id); }
    case 'DELETE /questions': await run('delete from questions where user_id = $1', [me.id]); return [];
    case 'POST /reset': return tx(async q => { await q('delete from claims where user_id = $1', [me.id]); for (const t of ['files', 'drafts', 'questions']) await q(`delete from ${t} where user_id = $1`, [me.id]); await samples(q, me.id); return null; });
    default: throw new Bad('Unknown request.', 404);
  }
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!pool) return res.status(501).json({ error: 'DATABASE_URL is not set' });
  // Pages on other sites cannot send this content type without permission, which this server never gives.
  const type = req.method === 'POST' && req.query?.path === '/files' ? 'application/octet-stream' : 'application/json';
  if (req.method !== 'GET' && !String(req.headers['content-type']).includes(type)) return res.status(415).json({ error: `Send ${type}` });
  try { await setup(); const out = await handle(req, res); if (Buffer.isBuffer(out)) res.status(200).end(out); else res.status(200).json(out ?? null); }
  catch (e) { if (!e.status) console.error(e); res.status(e.status || 500).json({ error: e.status ? e.message : 'Something went wrong. Try again.' }); }
}
