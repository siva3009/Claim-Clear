# ClaimClear

Shows what a health plan pays, what the patient pays, and the policy clause behind each amount. Built for desktop first, and laid out for tablets and phones.

![Home page on the website](docs/home-desktop.png)

![A claim, with your share highlighted and the policy clause beside each reason](docs/claim-desktop.png)

<p>
  <img src="docs/home-phone.png" width="240" alt="Home screen on a phone">
  <img src="docs/claim-phone.png" width="240" alt="A claim on a phone">
</p>

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run build` | Makes the finished site in `dist/` |
| `DATABASE_URL=... npm start` | Runs the finished site with its server and database on your computer |
| `npm test` | Checks the policy sums, 20 cover questions and the AI safety checks |
| `npm run test:tasks` | Walks the four usability tasks in Chrome, on desktop and phone (build first) |
| `npm run test:server` | Checks accounts, privacy and saved claims on a running server |
| `npm run ai-check` | Asks the real AI the 20 questions. Needs `GEMINI_API_KEY` |
| `npm run build -- --mode single` | Makes one HTML file in `dist-single/` |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/pages/` | One file for each page |
| `src/components/` | Parts shared by pages: header, cards, fields, claim list |
| `src/styles/tokens.css` | Colours, spacing and corners, named as in the Figma file |
| `src/lib/policy.js` | Policy limits and the rules that split a bill |
| `src/lib/ai.js`, `api/ai.js` | AI calls and the checks on every reply |
| `src/lib/tamil.js` | All Tamil wording for the My cover page |
| `src/lib/speak.js` | Read aloud, with the voices on the device |
| `src/lib/claims.js` | Claim rules shared by the browser and the server |
| `src/lib/api.js` | The only place where pages load or save data |
| `api/data.js`, `db/schema.sql` | The server and its PostgreSQL tables |
| `docs/BACKEND.md` | How the server works |

## Put it online

1. In [Vercel](https://vercel.com/new), import this repository and keep the default settings.
2. In the project, open Storage, create a Neon database and connect it. This adds `DATABASE_URL`. The tables are created on the first visit.
3. Optional: add `GEMINI_API_KEY` in Settings, Environment Variables. Redeploy after adding it.

To check it, open `/api/data?path=/status` on your site. It should say `"database":true`.

Without a database the site still works, but keeps its data in the browser and has no passwords. Never put either value in the code.

## The four tasks

| Task | Where |
| --- | --- |
| Find out if cataract surgery is covered | Home, "Check cover" |
| Submit a claim with documents | Home, "Submit a claim" |
| Find why money was not paid | Open a paid claim, "Why wasn't this paid?" |
| Draft a query letter | Open a claim, "Write a query letter" |

## AI

`api/ai.js` is a Vercel server function. Add `GEMINI_API_KEY` in the Vercel project settings, never in the code. It does three jobs: answer a policy question, copy the lines from a bill photo, and draft a letter.

Every reply is checked in `src/lib/ai.js` before it is shown. An answer needs a real clause and amounts from that clause. A letter needs the right claim number and amounts. The AI never works out who pays: `src/lib/policy.js` does. If the first Gemini model is slow, a second one is asked too. If the AI is missing or a check fails, fixed rules answer and the page says so. Without the AI, bills are read on the person's own device with Tesseract, and they check each amount.

Questions and bill photos go to Google's Gemini API, so use only made-up data.

This is prompt-based AI. It is not a trained model and not RAG.

## Papers, deadline and unfinished claims

Papers added to a claim are saved in the database and open only for the account that added them. The server checks that each file really is a PDF, JPG or PNG. PDFs can be 4 MB, and larger photos are made smaller first. An account can hold 25 MB. The owner of the database can still see what is stored, so use made-up papers.

After you enter the date you left hospital, the page counts down the 30 days in clause 4.3. A claim you have not sent is kept, and Home and Notifications show the days left. There are no email or phone reminders.

## Tamil and read aloud

Settings has a language choice for the My cover page: English or Tamil. The menu and the other pages stay in English. The Tamil wording is written in advance in `src/lib/tamil.js`. It was drafted with AI help. In Tamil, the AI only picks the clause, and the page shows the prepared wording for it.

"Read aloud" speaks the cover answer with a voice already on the device. If the device has no voice for the language, the page says so. Many Windows computers have no Tamil voice until one is added.

## What is not done

There is no email check or password reset. On 31 December 2026 the live AI was asked the 20 cover questions and gave the expected clause, or said it was not sure, each time. Seven first tries were stopped by Google's limits and were asked again. It read all five sample bills in `public/sample-bills` after one fix. An automatic check (axe-core) found no contrast or labelling faults on ten pages, in light, dark and high contrast, and at 200% zoom. A person has not tested it with a screen reader. The site has not been tested with users yet. The policy, hospitals, bills and claims are made up. Nothing is sent to an insurer, and this is not insurance advice.

## Credits

Started from a Prince Spark Academy starter kit and built with AI help (Claude).

The look and page layouts, with the illustrations, were first made in Figma Make (Figma's AI tool) from our prompts. The pages were then rebuilt in React with our own data, rules, accessibility settings and backend. Icons are from Lucide. The font is Anek Latin.
