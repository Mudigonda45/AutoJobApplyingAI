# AutoJobApplyingAI

An open-source, local-first job application assistant. Share an employer application link, compare the role with a resume using Gemini, prepare a factual tailored resume and answers, and fill an approved employer form in a browser running on your own computer.

## Features

- Search links for LinkedIn, Indeed, Google Jobs, and Naukri. The app opens those sites for the candidate; it does not scrape them.
- PDF resume-to-role matching with a score, overlaps, gaps, and facts to verify.
- A local Playwright browser with its own persistent browser profile. The candidate signs in directly in that browser; the app never asks for site passwords.
- Gemini-generated, factual resume tailoring, saved as a local PDF, plus field suggestions based on the resume, job description, and candidate-confirmed facts.
- Form filling and optional submission for employer domains explicitly enabled in local configuration. Unknown required answers pause the flow.
- CAPTCHA and human-verification detection. The app stops for the candidate and does not solve or bypass these challenges.
- Local role tracking in browser storage. Browser sessions, generated files, and the resume stay in ignored `user-data/` on the candidate's computer.
- MIT-licensed source code and free/open-source runtime dependencies.

## Important platform limits

LinkedIn prohibits unauthorized automated activity, and Indeed prohibits automated applications unless it has explicitly permitted them. The app blocks automation on both domains. Use the employer's own application link for automated form completion where the employer platform permits it. Search results can still be opened manually.

Before enabling automation for an employer site, check its current rules. Only add a domain to `AUTO_APPLY_DOMAINS` if that site permits this use. The app does not create job-board accounts. If a site requires an account, the candidate creates/signs into it directly in the local browser. Do not add a password to this app.

This project cannot guarantee that an employer form will be recognized correctly on every ATS. With AUTO_SUBMIT=true, preparation automatically fills and submits as soon as the match threshold passes and all required answers are supported by the resume or facts you confirmed. The checkbox is enabled by default in this mode; uncheck it for manual review and submission. Legal declarations, demographic questions, consent checkboxes, and unsupported facts are left for you. Unknown required fields block submission.

## Run locally

Requires Node.js, npm, and a Gemini API key. Gemini free-tier access and quotas vary by account and can change.

```sh
npm install
npx playwright install chromium
Copy-Item .env.example .env
```

Put your Gemini API key in the local `.env` file. Never commit it. Start the local app:

```sh
npm start
```

Open `http://127.0.0.1:4173`. Upload your resume, paste a job description and employer application URL, and analyze it. For form automation:

1. Check the employer site's current automation rules.
2. Add only its approved domain to `AUTO_APPLY_DOMAINS` in `.env` (comma-separated if needed), then restart the app.
   `MIN_MATCH_SCORE=70` is the default minimum fit score; you may adjust it for your search.
3. Keep `AUTO_SUBMIT=true` to allow submission after all required answers are confirmed; set it to `false` to keep submissions manual.
4. Open the link in the local browser. Sign in yourself if the employer requires it.
5. Inspect the form and prepare the application. When auto-submit is enabled, clicking **Prepare application** can submit immediately after the fit threshold and answer checks pass. Turn off auto-submit to review the tailored resume and proposed answers, fill the browser form, then submit manually. If a required field is unknown, the app pauses and will not submit.

The hosted Cloudflare page can serve the matching UI, but it cannot control the browser on your computer. Run the local Node agent for browser application support. The local agent binds only to `127.0.0.1`.

The public GitHub Pages site is a static UI preview. To use Gemini matching and the local browser assistant from that page, run this Node agent on the same computer; the page sends API requests to `http://127.0.0.1:4173`. The same local agent serves the complete UI at `http://127.0.0.1:4173` without cross-origin requests.

## Data and privacy

- Gemini receives the PDF and job details only when you request matching or application preparation. The UI requires a consent checkbox first. Google lists that free-tier content may be used to improve its products; the checkbox links to the current terms.
- The Gemini key is read from the local `.env` file and is sent only from the local agent to Google's Gemini API.
- The Playwright session, resume PDFs, and generated tailored PDFs are stored locally under `user-data/` and ignored by Git.
- No application password is collected by the app.
- This first version does not include a hosted database or multi-user login. Keep the local computer account protected and do not expose the local agent to your network.

## Cloudflare Worker

`wrangler.toml` and `src/worker.js` support hosting the static matcher and Gemini matching endpoint as a Cloudflare Worker. Add `GEMINI_API_KEY` as an encrypted Worker secret, never as a committed setting. For local form automation, use the Node agent described above.

## License

MIT. See [LICENSE](LICENSE).
