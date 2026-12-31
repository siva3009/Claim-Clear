# How the backend works

`api/data.js` is one Vercel function that talks to PostgreSQL. It reads `DATABASE_URL`, and makes the tables in `db/schema.sql` on its first run.

When the site opens, `src/lib/api.js` asks the server who is signed in. If the server has no database, a stand-in in the same file answers from the browser with the same paths and shapes.

## Paths

Call them as `/api/data?path=/claims`. Errors come back as `{ "error": "Plain message" }`.

| Method and path | Body | Returns |
| --- | --- | --- |
| `GET /session` | | `{ name, email }`, or `null` if signed out |
| `POST /session` | `{ email, password, name, isNew }`, or `{ sample: true }` | `{ name, email }` |
| `PATCH /session` | `{ name }` | `{ name, email }` |
| `DELETE /session` | | `null` |
| `GET /policy` | | `{ name, number, sum, left, used, from, to }` |
| `GET /claims` | | List of claims, newest first |
| `POST /claims` | `{ treatment, hospital, discharged, costs, documents }` | The new claim |
| `GET /claims/:id` | | One claim |
| `POST /claims/:id/letters` | `{ text }` | The claim with its letters |
| `POST /letter-draft` | `{ claimId, line }` | `{ text, by }`. `by` is `ai` or `rules` |
| `GET /questions` | | List of `{ text, clause, answer, by }`, newest first |
| `POST /questions` | `{ text }` | The whole list |
| `DELETE /questions` | | `[]` |
| `POST /claims/:id/advance` | | The claim, one stage further (demo only) |
| `GET /status` | | `{ database, ai }`, true or false. Needs no sign-in |
| `POST /reset` | | `null`. Puts the sample claims back |

A claim: `{ id, treatment, hospital, discharged, submitted, dates, stage, costs, lines, billed, insurer, you, documents: [{ name, file }], letters: [{ text, date }] }`. `stage` is 0 to 3: submitted, in review, approved, paid.

## Safety

- Amounts are worked out on the server with `src/lib/policy.js`. Totals sent by the browser are ignored.
- Every query asks for the signed-in user's rows only.
- Passwords are hashed with scrypt and a random salt. Ten wrong tries lock an account for 15 minutes.
- The session cookie is `HttpOnly`, `Secure` online and `SameSite=Lax`. The database keeps only its hash.
- The sample button makes a separate sample person for each visitor, removed after 30 days.
- Use only made-up data. Real medical records need legal and security work first.

## Try it on your computer

```
npm run build
DATABASE_URL=postgres://user:password@localhost:5432/claimclear npm start
BASE=http://localhost:3000 npm run test:server
```

## Next

Upload the papers themselves, check email addresses, add a password reset, and limit how often the AI can be called.
