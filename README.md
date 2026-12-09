# Workpath — Job Search Assistant

A small Cloudflare Worker app for searching job sites, comparing a posting with a resume using Gemini, and tracking roles locally in the browser.

## What this first version does

- Opens searches on LinkedIn, Indeed, Google Jobs, and Naukri.
- Sends a resume PDF and one job description to Gemini only after the user clicks **Analyze match**.
- Shows skill overlap, gaps, a match score, and a factual cover note draft.
- Saves role details and status in the current browser's local storage.
- Keeps the Gemini key on the Worker; the browser never receives the key.

## Important boundaries

- The app does not ask for, store, or reuse job-site passwords.
- It does not create job-site accounts or submit applications. It opens the employer posting so the candidate can review the form and submit it themselves.
- Job-board listings are searched on the selected site; this app does not scrape or claim that a listing is still open.
- The resume PDF is held in tab memory and sent to Gemini only when the candidate requests analysis. Saved job notes remain in local storage on that browser.
- Do not deploy this as a shared public service yet. Add user authentication and per-user data isolation before adding server-side profile storage or multi-user access.

## Run locally

Requires Node.js and Wrangler. Add a development-only Gemini key with `npx wrangler secret put GEMINI_API_KEY` (or use a local `.dev.vars` file, which is ignored by Git), then run:

```sh
npx wrangler dev
```

Open the local URL Wrangler prints. The API uses `gemini-3.8-flash` through Google's `generateContent` REST endpoint. Google currently lists Gemini 3.8 Flash as available on the free tier; limits can vary by account.

## Deploy to Cloudflare

1. Create a **private** GitHub repository for this code, then push the branch.
2. Connect the repository to Cloudflare Workers & Pages.
3. Add `GEMINI_API_KEY` as an encrypted Worker secret in the Cloudflare dashboard.
4. Deploy and confirm `/api/health` responds with `{"ok":true}`.

Never commit a resume, API key, application password, or personal answer sheet. A `.gitignore` excludes resume and environment files.

## Next steps for broader automation

Before adding unattended submissions, add login/authentication, a secure profile store, a supported employer/ATS integration, explicit eligibility and application filters, duplicate prevention, and a complete submission audit log. Most public job boards do not provide a general candidate application API, so integrations must be implemented and checked platform by platform. A browser password vault or an OAuth flow should be used for sign-in; passwords should not be collected by this app.

