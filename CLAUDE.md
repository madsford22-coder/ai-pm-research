# AI PM Research — Project Guide for Claude

This repo generates daily PM research updates focused on AI products and ships them automatically via GitHub Actions. This file explains the pipeline architecture, key files, and how to maintain it.

---

## What this project does

Every day at 6am PT, GitHub Actions:
1. Runs data collection scripts that scrape RSS feeds and blogs for tracked companies and people
2. Runs an AI orchestration pipeline that synthesizes a daily update from the collected metadata
3. Commits the resulting markdown file to `updates/daily/YYYY/YYYY-MM-DD.md`
4. Regenerates the monthly summary in `updates/monthly/YYYY-MM.md`
5. Sends an email notification on success or failure

---

## Pipeline architecture

```
.github/workflows/daily-update.yml
  └── bash scripts/run-daily-research-data-collection.sh
        ├── node scripts/check-people-search.js     → /tmp/daily-research-YYYY-MM-DD.txt
        ├── node scripts/check-company-updates.js  ↗
        └── node scripts/orchestrate-daily-update.js   ← main synthesis entry point
```

### orchestrate-daily-update.js (the synthesis pipeline)

This is a self-healing multi-agent pipeline with three steps:

**Step 1 — Synthesizer Agent**
Calls Claude API with the collected metadata + context files + previous 7 days of updates. Produces a draft daily update in markdown.

**Step 2 — QA Agent**
Validates the draft against the raw collected data. Returns a JSON verdict:
- `pass: true` → proceed to save
- `pass: false, severity: "major"` → retry synthesizer with specific feedback about what was missed
- `pass: false, severity: "minor"` → skip retry, go straight to patch

After a major-fail retry, if QA still fails → Patch Agent adds missed items directly as Quick Hits.

**Step 3 — Executor**
Validates frontmatter, saves the file, regenerates monthly summary.

**Model fallback:** All Claude API calls try `claude-sonnet-5` first. On 429 rate limit errors, they retry with exponential backoff (up to 3x) before falling back to `claude-haiku-4-5-20251001`. Other errors fall back immediately.

### Why the QA agent exists

The synthesizer was consistently producing "No meaningful PM-relevant updates today" even when tracked companies had shipped real features. Root cause: the prompt told Claude to "actually read source content" but the API context has no web access, so Claude would refuse to synthesize from metadata alone and filter everything out. The QA agent detects this over-filtering and either forces a retry or patches the output directly.

---

## Key files

| File | Purpose |
|------|---------|
| `scripts/orchestrate-daily-update.js` | Main synthesis entry point — orchestrator + agents |
| `scripts/run-daily-research-data-collection.sh` | Shell entry point: runs collection then orchestrator |
| `scripts/check-company-updates.js` | Scrapes RSS/blogs for tracked companies (Puppeteer) |
| `scripts/check-people-search.js` | Claude web_search agent for tracked people's recent activity |
| `src/pipelines/people-search.js` | Core people search pipeline — batched, rate-limit resilient |
| `scripts/generate-monthly-summary.js` | Regenerates monthly rollup from daily files |
| `context/companies.md` | Tracked companies and their feed URLs |
| `context/people.md` | Tracked people and their blog/social URLs |
| `context/prefs.md` | Quality bar, inclusion rules, what to ignore |
| `context/open-questions.md` | Open PM questions to watch for signals on |
| `tooling/prompts/daily-research.md` | System prompt for the synthesizer agent |
| `updates/daily/YYYY/YYYY-MM-DD.md` | Daily output files |
| `updates/monthly/YYYY-MM.md` | Monthly summaries |

---

## Running manually

```bash
# Set API key
export ANTHROPIC_API_KEY="..."   # or source .env

# Run full pipeline for today
bash scripts/run-daily-research-data-collection.sh

# Rerun synthesis only for a specific date (data file must already exist in /tmp/)
node scripts/orchestrate-daily-update.js --date 2026-03-20

# Rerun for a past date including data collection
node scripts/check-company-updates.js --days 3 --format markdown > /tmp/daily-research-2026-03-15.txt
node scripts/check-people-search.js --days 5 >> /tmp/daily-research-2026-03-15.txt
node scripts/orchestrate-daily-update.js --date 2026-03-15
```

---

## Debugging "no updates" output

If the pipeline produces a "No meaningful PM-relevant updates today" file when there should be content:

1. Check the raw data file: `cat /tmp/daily-research-YYYY-MM-DD.txt` — does it have company/people activity?
2. If yes, the synthesizer is over-filtering. The QA agent should catch this. Check if QA is running correctly by looking at the console output for `[Step 2/3] Running QA Agent`.
3. If the QA agent itself is failing (invalid JSON response), it defaults to `pass: true` and the bad output gets saved. Check the log for `⚠️ QA response was not valid JSON`.
4. As a last resort, run the orchestrator manually and inspect the draft before QA: add a `console.log(draft)` after `runSynthesizer()` in `orchestrate-daily-update.js`.

---

## GitHub Actions secrets required

| Secret | Description |
|--------|-------------|
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude |
| `NOTIFICATION_EMAIL` | Email address for success/failure notifications |
| `GMAIL_USERNAME` | Gmail address for sending notifications |
| `GMAIL_APP_PASSWORD` | Gmail app password (not account password) |

---

## Adding tracked companies or people

- Edit `context/companies.md` to add a company with its blog/RSS/changelog URLs
- Edit `context/people.md` to add a person with their blog/RSS/Twitter/LinkedIn
- The data collection scripts read these files automatically on each run
- No code changes needed

---

## Output file format

Every daily update must start with YAML frontmatter:

```markdown
---
title: "Short Natural Title"
date: YYYY-MM-DD
tags:
  - daily-update
  - ai-pm-research
---

# Daily PM Research Update: YYYY-MM-DD
```

If the frontmatter is missing or malformed, the orchestrator exits with code 1 and GitHub Actions fails (no commit). This is intentional — a corrupt file would break the site.

### YAML frontmatter pitfalls

- **Values starting with `*` must be quoted.** YAML interprets `*word` as an alias. This bit us in monthly summary files where the footer `*28 daily updates...` appeared before the frontmatter was properly closed — the YAML parser threw `unidentified alias`. Always quote strings starting with `*`, or better, keep them in the markdown body after the closing `---`.
- **Never use `---` as a visual separator in the body of a file that may be re-parsed as frontmatter.** A bare `---` line creates a new YAML document delimiter. The monthly summary generator previously appended `\n---\n\n*footer*` which sometimes ended up before any real frontmatter, producing corrupt files. The generator now appends the footer as plain text with no `---`.
- **Monthly summaries are regenerated daily** by `generate-monthly-summary.js` as part of the pipeline. If a monthly file looks wrong, re-run: `node scripts/generate-monthly-summary.js YYYY M`.

---

## Query widget (subscriber AI chat)

The site has a subscriber-gated query widget (`web/components/QueryWidget.tsx`) that lets confirmed Buttondown subscribers ask questions about the research archive. Claude streams answers via `web/app/api/query/route.ts`.

### Voice and tone

The query assistant uses the same voice as the digest itself — warm, direct, older-sibling energy. The smart friend who actually read the thing. When editing the system prompt in `route.ts`, keep these principles:

- Have opinions. "This is mostly marketing" and "this is the real deal" are both valid takes.
- Don't hedge when you don't need to. One sharp sentence beats three cautious ones.
- Speak like a person, not a press release. Never: "It could be argued that..." or "This represents a significant development in..."
- Be specific — dates, companies, concrete details.
- If something isn't in the archive, say so plainly rather than guessing.

### Key files

| File | Purpose |
|------|---------|
| `web/app/api/auth/verify/route.ts` | Checks Buttondown subscription, issues 30-day JWT cookie |
| `web/app/api/auth/me/route.ts` | Validates session cookie, returns auth state |
| `web/app/api/query/route.ts` | Verifies session, loads archive context, streams Claude response |
| `web/components/QueryWidget.tsx` | Client component — auth form + streaming chat UI |

### How auth works

1. User enters email → `POST /api/auth/verify` checks Buttondown API for `type === 'regular'`
2. On success, a 30-day HttpOnly JWT cookie (`aipm_session`) is set
3. Every query hits `POST /api/query`, which verifies the cookie before loading context

Buttondown subscriber types: `regular` = confirmed subscriber (gets access), `unactivated` = signed up but hasn't clicked confirmation email (denied with `not_activated` error).

### Context loading

- **Dashboard widget** (no date prop): loads the 30 most recent daily updates
- **Individual post widget** (date prop set to post's date): loads that date plus the 13 preceding days — enough context for comparison questions

The query route injects today's date and the archive's most recent date into the system prompt so Claude can correctly interpret "this week" and "recently."

### Local dev note

In dev, `web/updates/` must be manually synced from `../updates/` — the prebuild script only runs on `npm run build`. After pulling new daily files, run:

```bash
cp -r ../updates web/
```

from the `web/` directory (or restart the dev server if the module-level path resolution has already cached the old state).

---

## Web / Netlify site

The site lives in `web/` and is a Next.js 14 App Router site deployed on Netlify via `@netlify/plugin-nextjs`.

### Architecture

- **Static generation**: All pages are prerendered at build time via `generateStaticParams`. Content is fully known at deploy time (the `prebuild` script copies `../updates/` into `web/updates/`). Do **not** add `force-dynamic` or `revalidate = 0` to content pages or API routes — this forces serverless SSR on every request, kills CDN caching, and causes intermittent 500s on Netlify.
- **Catch-all route**: `web/app/[[...slug]]/page.tsx` handles all content URLs. The root path `/` (empty slug) renders the `Dashboard` component.
- **`useSearchParams()` requires `<Suspense>`**: Any component using `useSearchParams()` must be wrapped in a `<Suspense>` boundary in the page that statically prerenderers it. Without it, Next.js throws during build. The `Dashboard` component uses this hook — it's wrapped in `<Suspense>` in the catch-all page.

### Debugging a broken Netlify build

1. If you see `YAMLException: unidentified alias` — a monthly summary file has a `*word` value in its frontmatter. Regenerate it: `node scripts/generate-monthly-summary.js YYYY M`.
2. If you see `useSearchParams() should be wrapped in a suspense boundary` — a client component using that hook is missing `<Suspense>` in its parent page.
3. If you see `Error occurred prerendering page "/"` — the homepage prerender is failing. Check that the root path `{ slug: [] }` is in `generateStaticParams` and that `<Dashboard>` is wrapped in `<Suspense>`.

## Repeat stories

Repeats are removed in code, not just by the prompt. `scripts/lib/dedupe-collected.js` drops anything linked in the last 14 days of memos from the collected data, including the free-form people search results. `scripts/lib/quick-hits-dedupe.js` then checks the finished memo's Quick Hits and removes repeats by link, or by wording when the same person's story comes back under a different link. Profile pages (x.com/name) never count as "already covered". Fewer than 5 Quick Hits is fine. Each run logs what it removed.

`scripts/lib/final-check.js` is the last step before the memo is saved. It checks every story, not just Quick Hits: when it was first published (older than 14 days is dropped, even behind a new link) and whether it already ran in any section today or in the last 14 days. If a detailed story fails, the memo is rewritten once without it, then checked again. A detailed story needs a confirmed recent date, from its X link, its source page or the web search. If none confirms one, the story is left out, even if the memo gets shorter. Quick Hits with no confirmed date still run. If the web search part fails, the memo still goes out with only the code checks and source page dates, and the log says so. To replay it on published memos without changing anything, run the Pipeline Health Test workflow with `memo_dates`.
