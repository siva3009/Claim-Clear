# ClaimClear

A mobile-first web prototype that explains health insurance cover and claims in plain words.

<p>
  <img src="docs/home.png" width="240" alt="Home screen showing cover left and an active claim">
  <img src="docs/estimate.png" width="240" alt="Estimate screen showing what the patient may pay">
  <img src="docs/claim.png" width="240" alt="Claim timeline">
</p>

## What it does

- **What will I pay?** Estimates the patient's share before admission. This uses fixed policy rules, not AI, and shows the clause behind each line.
- **Is it covered? / Ask the policy.** AI answers from a sample policy and cites the clause.
- **Read my bill.** AI reads a photo of a bill and estimates what is payable.
- **New claim.** Three steps, with a check for missing documents.
- **Track a claim.** A timeline that shows the current stage and the next one.
- **Raise a query.** AI drafts a letter to the insurer, and the user edits it.
- Large text and high contrast settings.

## Run it

Open `index.html` in a browser. Everything except the AI features works without setup.

To turn on AI, either:

- **Deploy on Vercel:** import this repository and add an environment variable `GEMINI_API_KEY`. `GEMINI_MODEL` is optional.
- **Try it locally:** paste your own Gemini key in the app's Settings. It is stored only in that browser.

Never commit a key to this repository.

## How it is built

| File | Purpose |
| --- | --- |
| `index.html` | The whole app: HTML, CSS and plain JavaScript, with no framework |
| `api/ai.js` | Serverless function that calls the Gemini API and keeps the key off the page |

The AI features are prompt-based: the short sample policy is sent with each question. There is no trained model and no RAG pipeline. App state is kept in the browser's `localStorage`.

## Limits

- The policy, claim and bills are made up. This is not connected to any insurer and is not insurance advice.
- Document upload, claim submission and sending a letter are demos. Nothing is submitted.
- AI answers can be wrong. Questions and bill photos go to Google's Gemini API, so use only made-up data.
- It has not been tested with users yet.

## Credits

This project started from a Prince Spark Academy starter kit and was built with AI help (Claude).

## Next

- Interview people who have made a claim, and test the main flows with them
- Improve the screens based on what they find hard
