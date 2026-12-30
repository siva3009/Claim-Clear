# Backend and database plan

The website already calls every path below through `request()` in `src/lib/api.js`. Until `VITE_API_URL` is set, a stand-in in that file answers. Build these paths with the same shapes, set `VITE_API_URL` in `.env`, and the pages will use your server.

Suggested stack: **Node.js with Express** and **PostgreSQL**. It is the same language as the website, so the server can import `src/lib/policy.js` and give the same sums.

## Paths

Send errors as `{ "error": "Plain message" }` with a 4xx or 5xx status. Everything except sign-in needs a signed-in user, and must only return that user's rows.

| Method and path | Body | Returns |
| --- | --- | --- |
| `GET /session` | | `{ name, email }`, or `null` if signed out |
| `POST /session` | `{ email, password, name, isNew }` | `{ name, email }` |
| `PATCH /session` | `{ name }` | `{ name, email }` |
| `DELETE /session` | | 204 |
| `GET /policy` | | `{ name, number, sum, left, used, from, to }` |
| `GET /claims` | | List of claims, newest first |
| `POST /claims` | `{ treatment, hospital, discharged, costs, documents }` | The new claim |
| `GET /claims/:id` | | One claim |
| `POST /claims/:id/letters` | `{ text }` | The claim with its letters |
| `POST /letter-draft` | `{ claimId, line }` | `{ text, by }`. `by` is `ai` or `rules` |
| `POST /bill-read` | `{ image }`, base64 JPEG | `{ costs, sum, total, mismatch }` from `billToCosts()` |
| `GET /questions` | | List of `{ text, clause, answer, by }`, newest first |
| `POST /questions` | `{ text }` | The whole list |
| `DELETE /questions` | | `[]` |

A claim: `{ id, treatment, hospital, discharged, submitted, stage, costs, lines, billed, insurer, you, documents: [{ name, file }], letters: [{ text, date }] }`. `stage` is 0 to 4. Dates are `YYYY-MM-DD`. `lines` comes from `estimate()`.

## Tables

```sql
create table users (
  id bigint generated always as identity primary key,
  name text not null, email text not null unique, password_hash text not null
);
create table policies (
  id bigint generated always as identity primary key,
  user_id bigint not null references users, name text not null, number text not null,
  sum_insured integer not null, starts_on date not null, ends_on date not null
);
create table claims (
  id bigint generated always as identity primary key,
  policy_id bigint not null references policies, treatment text not null, hospital text not null,
  discharged_on date not null, submitted_on date not null default current_date,
  stage smallint not null default 0 check (stage between 0 and 4),
  costs jsonb not null, insurer_amount integer not null, patient_amount integer not null
);
create table claim_lines (
  id bigint generated always as identity primary key,
  claim_id bigint not null references claims on delete cascade,
  key text not null, name text not null, billed integer not null, paid integer not null, clause text not null, why text not null
);
create table documents (
  id bigint generated always as identity primary key,
  claim_id bigint not null references claims on delete cascade, name text not null, file text not null
);
create table letters (
  id bigint generated always as identity primary key,
  claim_id bigint not null references claims on delete cascade, body text not null, saved_on date not null default current_date
);
create table questions (
  id bigint generated always as identity primary key,
  user_id bigint not null references users, body text not null, clause text, answer text not null default '',
  answered_by text not null check (answered_by in ('ai', 'rules')), asked_at timestamptz not null default now()
);
```

## Rules to keep

- Work out amounts on the server. Never trust totals sent by the browser.
- Hash passwords with a library such as `bcrypt` or `argon2`. Keep the session in an `HttpOnly`, `Secure`, `SameSite` cookie, and allow only your website's address in CORS with credentials on.
- Keep the AI key on the server. `api/ai.js` in the first version shows how to call Gemini.
- Use only made-up data. Real medical records need legal and security work first.

## Order to build

1. Tables, then a script that adds the sample policy and two claims.
2. `/session`, `/policy` and `/claims`.
3. Letters and questions, using `findClause()` first.
4. File uploads. The website sends only file names today, so this also needs a change in `src/pages/NewClaim.jsx`.
5. AI answers, with `findClause()` as the fallback.
