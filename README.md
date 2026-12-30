# ClaimClear

Shows what a health plan pays, what the patient pays, and the policy clause behind each amount. Built for desktop first, and laid out for tablets and phones.

![A claim on the website, with your share highlighted and the reason beside each line](docs/claim-desktop.png)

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
| `npm test` | Checks the policy sums, 20 cover questions and the AI safety checks |
| `npm run test:tasks` | Walks the four usability tasks in Chrome, on desktop and phone (build first) |
| `npm run ai-check` | Asks the real AI the 20 questions. Needs `GEMINI_API_KEY` |
| `npm run build -- --mode single` | Makes one HTML file in `dist-single/` |

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/pages/` | One file for each page |
| `src/components/` | Parts shared by pages: buttons, fields, bill lines, timeline |
| `src/styles/tokens.css` | Colours, spacing and corners, named as in the Figma file |
| `src/lib/policy.js` | Policy limits and the rules that split a bill |
| `src/lib/ai.js`, `api/ai.js` | AI calls and the checks on every reply |
| `src/lib/api.js` | The only place that loads or saves data |
| `docs/BACKEND.md` | The paths and tables to build next |

## The four tasks

| Task | Where |
| --- | --- |
| Find out if cataract surgery is covered | Home, complete the question at the top |
| Submit a claim with documents | Home, "Send a claim" |
| Find why money was not paid | Home, "See why I pay this" |
| Draft a query letter | Home, "Write to the insurer" |

## AI

`api/ai.js` is a Vercel server function. Add `GEMINI_API_KEY` in the Vercel project settings, never in the code. It does three jobs: answer a policy question, copy the lines from a bill photo, and draft a letter.

Every reply is checked in `src/lib/ai.js` before it is shown. An answer needs a real clause and amounts from that clause. A letter needs the right claim number and amounts. The AI never works out who pays: `src/lib/policy.js` does. If the AI is missing or a check fails, fixed rules answer and the page says so. Reading a photo needs the AI; without it, people type the costs.

Questions and bill photos go to Google's Gemini API, so use only made-up data.

This is prompt-based AI. It is not a trained model and not RAG.

## What is not done

There are no passwords and no file uploads yet: those need the backend in `docs/BACKEND.md`. Data is kept in the browser. The live AI has not been measured yet, and the site has not been tested with users yet. The policy, hospitals, bills and claims are made up. Nothing is sent to an insurer, and this is not insurance advice.

## Credits

Started from a Prince Spark Academy starter kit and built with AI help (Claude).

A home page was also drafted in Figma AI (Figma Make). Three ideas came from it and were rebuilt with our own colours, parts and data: the list of other claims on Home, the plan card, and the percentage beside "Plan pays".
