# CVR Tracker — Testbook UGC NET / AP Dashboard

A web dashboard that pulls live data from Redash and renders the same metrics you used to track via the monthly Google Sheet. Built once, works every month — no cloning, no Apps Script.

**Stack:** Next.js 14 · NextAuth (Google OAuth, @testbook.com only) · Vercel serverless · Redash REST API · Recharts · Tailwind

---

## What's built vs. what's stubbed

| Section | Status |
|---|---|
| **EXPECTEDRECEIVED summary** (UGC + AP target vs actual, deficit, CVR, revenue) | ✅ Fully built — partial-month math, total row, conditional red/green deficit colors |
| **Daily Trend** (MAIN + UGCAP DOD line charts) | 🟡 Working with single MAIN query — pattern set up to add the 3 DOD splits |
| **Team / BDA Performance** (Current CVR table) | 🟡 Working sortable table — extend by merging OPENCLOSED + Bifurcation |
| **Funnel Stages** (All Leads Stage wise) | 🟡 Working pivot by funnel_type |
| Auth (Google OAuth, domain-locked) | ✅ |
| Redash proxy with caching + parameterized query polling | ✅ |
| Month selector | ✅ |

The "stubbed" sections render correctly the moment you fill in their query IDs in `lib/queries.config.js`. Pattern is identical across components — copy `ExpectedReceived.js` to flesh out the others when ready.

---

## Setup — one-time, ~30 minutes

### 1. Get the code into GitHub

Drag-and-drop this entire folder into a new GitHub repo via the web UI (since you're browser-only):
1. github.com/new → create empty repo (e.g., `cvr-tracker`)
2. "uploading an existing file" → drag the unzipped folder contents
3. Commit

### 2. Set up Google OAuth

1. Go to https://console.cloud.google.com/
2. Create a new project (or reuse one) → APIs & Services → **Credentials**
3. **Create Credentials → OAuth client ID → Web application**
4. Authorized redirect URIs (add both — even before you have the Vercel URL, add a placeholder you'll edit later):
   ```
   http://localhost:3000/api/auth/callback/google
   https://YOUR-VERCEL-URL.vercel.app/api/auth/callback/google
   ```
5. Save → copy the **Client ID** and **Client Secret**

### 3. Get Redash API key

In Redash → click your avatar → **API Key** → copy. Server-side only — never goes to the browser.

### 4. Deploy to Vercel

1. vercel.com → **Add New → Project** → import your GitHub repo
2. Framework auto-detects as Next.js
3. **Environment Variables** — add all of these:

   | Variable | Value |
   |---|---|
   | `NEXTAUTH_URL` | `https://YOUR-VERCEL-URL.vercel.app` (set after first deploy) |
   | `NEXTAUTH_SECRET` | Run `openssl rand -base64 32` in any terminal, or use https://generate-secret.vercel.app/32 |
   | `GOOGLE_CLIENT_ID` | from step 2 |
   | `GOOGLE_CLIENT_SECRET` | from step 2 |
   | `ALLOWED_EMAIL_DOMAIN` | `testbook.com` |
   | `REDASH_BASE_URL` | your Redash URL, e.g. `https://redash.testbook.com` |
   | `REDASH_API_KEY` | from step 3 |

4. Deploy. First deploy may show auth errors until you go back to Google Cloud Console and update the redirect URI with the actual Vercel URL.

### 5. Plug in your query IDs

Edit `lib/queries.config.js`. For each section, replace `id: 0` with the real Redash query ID (the number in the URL when you open the query in Redash: `/queries/4521` → 4521).

For each query, also set `parameterized: true` if it accepts `{{p_start_date}}` and `{{p_end_date}}` parameters. Set `false` for hardcoded-date queries — those will fetch their last cached results without month filtering.

Commit + push → Vercel auto-redeploys.

### 6. Adjust column name mappings (likely needed)

Each component has a `normalize()` function near the top — that's where Redash column names get mapped to the dashboard's expected fields. Your queries might use different column names. Adjust as needed. Examples:

```js
// In ExpectedReceived.js
const leads = Number(r.leads ?? r.total_lead ?? r.lead_count ?? 0);
//                    ^^^^^^^ add your column name here ^^^^^^^^^
```

---

## How the proxy works

```
Browser → /api/redash/[queryId]?parameterized=true&p_start_date=2026-05-01&p_end_date=2026-05-31
            ↓
       (auth check via getServerSession)
            ↓
       (in-memory cache check, 5-min TTL)
            ↓
   For parameterized queries:
     POST {redash}/api/queries/<id>/results  (triggers fresh run)
        → returns job_id
     Poll {redash}/api/jobs/<job_id> every 1.5s until status=3 (success)
     GET {redash}/api/query_results/<result_id>
            ↓
   For cached/non-parameterized queries:
     GET {redash}/api/queries/<id>/results.json  (instant)
            ↓
       cache + return rows
```

The 5-min in-memory cache reduces Redash load. Click "Refresh" on any section to bypass the cache and force a fresh pull.

---

## Local dev

```bash
npm install
cp .env.local.example .env.local   # fill in values
npm run dev
```

Open http://localhost:3000 → sign in with your @testbook.com account.

---

## Adding a new section

1. Add the query metadata to `lib/queries.config.js`
2. Copy `components/ExpectedReceived.js` → `components/MyNewSection.js`
3. Edit the `normalize()` function to map your query's columns
4. Edit the table/chart markup
5. Import + render it in `pages/index.js`

That's it. Pattern stays consistent.

---

## Known gotchas

- **NEXTAUTH_URL must match exactly** — including https vs http, with or without trailing slash. Mismatch causes silent OAuth callback failures.
- **Redash query timeouts** — the proxy waits 45s by default. For slow queries, bump `maxWaitMs` in `lib/redash.js` or pre-cache results in Redash by scheduling refreshes there.
- **Empty `rows` doesn't always mean "no data"** — sometimes it means column mapping is off. If a section shows blank but Redash has data, console-log the raw response in `useRedashQuery.js` and check column names.
- **Vercel cold starts** clear the in-memory cache. Fine for low-traffic. Switch to Vercel KV if you want persistent caching.
- **Param names** — if your Redash queries use parameter names other than `p_start_date` / `p_end_date`, edit `lib/redash.js` line ~42 (the `parameters` body in `refreshAndFetch`).

---

## What this replaces

The old workflow:
1. Clone last month's Google Sheet
2. Edit Apps Script date filters from Apr → May
3. Trigger Apps Script to refresh all the dumps
4. Stare at sheet, hope dashboards update
5. Repeat next month

The new workflow:
1. Open dashboard URL
2. Pick month from dropdown if you want a different one
3. Done

If you keep the old Sheet around for raw data exports + Apps Script automations Sales/BD teams use, no problem — this dashboard is read-only, doesn't touch the Sheet.
