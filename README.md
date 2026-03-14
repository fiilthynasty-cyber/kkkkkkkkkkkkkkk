# Lead Radar AI

Lead Radar AI is a production-oriented SaaS platform for companies to find real buyers showing public intent signals.

## Stack

- Next.js (App Router) + React + TypeScript
- TailwindCSS + custom shadcn-style component primitives
- Supabase Auth + Supabase Postgres
- API routes and worker modules for scanner orchestration
- Cron-compatible scanner routes via `vercel.json`

## Setup

1. Copy `.env.example` to `.env.local` and fill all required values.
2. Install dependencies:
   - `npm install`
3. Run Supabase migration in your Supabase project:
   - `supabase/migrations/202603060001_init.sql`
4. Start local app:
   - `npm run dev`

## Deploy on Render

1. Push this repo to GitHub.
2. In Render, choose **New +** -> **Blueprint** and select this repo.
3. Render will detect `render.yaml` and create the `lead-radar-ai` web service.
4. Set required environment variables in Render (from `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (set to your Render app URL)
5. Deploy and verify:
   - `GET /auth` returns 200
   - Onboarding flow can create a workspace and start a scan

### Cron on Render

Render does not read `vercel.json`, so create Render Cron Jobs manually for these endpoints:

- `*/5 * * * *` -> `/api/cron/reddit`
- `*/10 * * * *` -> `/api/cron/github`
- `*/10 * * * *` -> `/api/cron/complaints`
- `*/15 * * * *` -> `/api/cron/jobs`
- `0 * * * *` -> `/api/cron/funding`
- `0 * * * *` -> `/api/cron/procurement`

If `CRON_SECRET` is set, include header `x-cron-secret: <CRON_SECRET>` in cron requests.

## Required Real Data Sources

- Reddit API credentials (`REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_USER_AGENT`)
- GitHub token (`GITHUB_TOKEN`) for higher API limits
- Job board identifiers (`LEVER_COMPANIES`, `GREENHOUSE_COMPANIES`, `ASHBY_COMPANIES`)

No fake leads are seeded. Dashboard shows a verified empty state until real sources produce validated leads.

## Key Routes

- Landing: `/`
- Auth: `/auth`
- Onboarding: `/onboarding`
- Dashboard: `/dashboard`
- Lead detail: `/leads/[id]`
- Settings: `/settings`

## API Endpoints

- `POST /api/workspaces`
- `GET /api/workspaces`
- `POST /api/workspaces/:id/analyze`
- `POST /api/workspaces/:id/save-profile`
- `POST /api/workspaces/:id/start-scan`
- `GET /api/leads?workspaceId=...`
- `GET /api/leads/:id`
- `POST /api/leads/:id/outreach`
- `GET /api/scans?workspaceId=...`
- `POST /api/scans`
- `PATCH /api/settings`

## Worker Entrypoints

- `workers/redditScanner.ts`
- `workers/githubScanner.ts`
- `workers/jobScanner.ts`
- `workers/fundingScanner.ts`
- `workers/complaintScanner.ts`
- `workers/procurementScanner.ts`
- `workers/generateQueries.ts`
- `workers/scoreLead.ts`
- `workers/dedupeLead.ts`
- `workers/validateLead.ts`

## Notes

- Lead insertion enforces validation, relevance threshold, confidence threshold, and dedupe checks.
- Hot lead labeling only applies to leads from the last 24 hours with score >= 90.
- Outreach generation references only real signal evidence and source URLs.
