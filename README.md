# Northvale Dental Studio: website + AI front desk

**Live demo:** https://northvale-dental-beta.vercel.app · admin panel: [/admin](https://northvale-dental-beta.vercel.app/admin/login) (button "Try the live demo")

> Demo project for a fictional clinic. Names, prices, reviews and doctors are made up. Photos: Unsplash.

A modern clinic website that turns visitors into booked patients:

- **Interactive 3D hero**: a glass tooth you can drag to rotate; it leans towards the cursor while the background moves with parallax. Uses `public/models/tooth.glb` if present (any GLB, auto-centered and scaled), otherwise a tooth built in code (signed distance function + marching cubes).
- **Fast bilingual website** (English / Spanish): services, prices, team, reviews, FAQ, SEO (metadata, sitemap, JSON-LD `Dentist`).
- **AI chat assistant** that answers from the clinic's own documents, shows its sources, handles emergencies safely and **books visits inside the chat** (collects name + phone and creates a request).
- **"Teach the bot in 1 minute"**: upload a PDF / TXT / MD or paste an FAQ in the admin panel. The assistant uses it immediately.
- **AI lead triage**: every request (form or chat) gets a priority (Urgent / Normal / Low / Spam), a one-line summary and a suggested reply for the front desk.
- **Instant alerts** to Telegram and/or email for new requests (spam is never sent). The visitor gets an answer at once; AI sorting and alerts run in the background after the response.
- **Website content editor**: the clinic changes services, prices, pricing plans and doctors itself (English + Spanish side by side, show/hide, reorder). The site and the AI assistant use the new prices immediately.
- **Analytics without cookies**: visitors per day, requests per day (form vs AI chat), conversion, traffic sources (Google, Facebook, `utm_source` links…), requests by service, booked visits. No consent banner needed: visitor ids are one-day hashes.
- **Admin panel**: dashboard, request inbox with filters and search, status workflow, chat transcripts, knowledge base, one-click demo login.
- Works without AI too: if the Gemini key is missing or the API fails, the chat answers from the knowledge base and requests are sorted by rules. Visitors never see an error.

## Tech stack

Next.js 16 (App Router, Server Actions, Cache Components) · React 19 · TypeScript · Tailwind CSS 4 · Motion · Three.js (React Three Fiber, drei) · PostgreSQL + Prisma 7 · Auth.js (NextAuth v5) · Zod · Google Gemini API · PostgreSQL full-text search · Telegram Bot API · Resend · Vitest

## How it works

```
Visitor ──► Website (static, fast) ──► Booking form ──► Server Action ─┐
   │                                                                   ├─► AI triage (Gemini) ─► Lead in PostgreSQL ─► Telegram / email
   └──► Chat widget ──► /api/chat ──► Full-text search in knowledge ───┤
                                      base ──► Gemini answer (JSON)   ─┘   (when name + phone are collected)

Admin ──► /admin (Auth.js) ──► Inbox, statuses, chats, upload PDF ──► chunked into passages ──► searchable at once
```

- `src/lib/knowledge/`: splitting documents into passages, PDF text extraction, ranked search (Postgres `websearch_to_tsquery` + keyword re-ranking).
- `src/lib/ai/`: Gemini client (structured JSON output), assistant prompt and rules, triage, fallbacks.
- `src/components/site/three/`: the 3D tooth (shape function, scene, lighting). It loads only in the browser, after the text, so the first screen stays fast.
- `src/lib/leads.ts`: one place that saves a request, sorts it and sends alerts (used by the form and the chat).
- `src/lib/content.ts`: services, prices and doctors from the database, cached with `use cache` + `cacheTag`; admin edits call `updateTag`, so the static pages refresh at once.
- `src/app/api/track` + `src/lib/analytics.ts`: privacy-friendly visit counter and the numbers for the analytics page.
- Gemini resilience: if a model is overloaded, the next one in `GEMINI_FALLBACK_MODELS` is tried within one time budget; if all fail, the chat answers from the knowledge base and the live price list.
- Security: input validation with Zod, rate limits on chat / form / login, honeypot against bots, bcrypt passwords, every admin page and action checks the session on the server.

## Run locally

Requirements: Node.js 20+.

```bash
npm install
cp .env.example .env          # then fill AUTH_SECRET and ADMIN_PASSWORD
npm run db:local              # starts a local PostgreSQL on port 5433 (keep this terminal open)
npx prisma migrate deploy     # creates the tables
npm run db:seed               # admin user, demo user, clinic handbook, website content, sample requests
npm run db:seed -- --demo-analytics   # optional: sample requests, AI chats and 180 days of visits
npm run dev                   # http://localhost:3000
```

Admin panel: http://localhost:3000/admin (button "Try the live demo", or your `ADMIN_EMAIL` / `ADMIN_PASSWORD`).

### Connect the AI (free)

1. Open https://aistudio.google.com, sign in, **Get API key**.
2. Put it into `.env` as `GEMINI_API_KEY=...` and restart `npm run dev`.

Use only test data with the free tier: Google may use free-tier prompts to improve its products.

### Alerts (optional)

- Telegram: create a bot with @BotFather, put the token into `TELEGRAM_BOT_TOKEN`, send any message to the bot, open `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `chat.id` into `TELEGRAM_CHAT_ID`.
- Email: create a key at resend.com and fill `RESEND_API_KEY` and `NOTIFY_EMAIL_TO`. With the test sender `onboarding@resend.dev`, Resend only delivers to the email of your own Resend account; to send to any address, verify your domain in Resend and change `NOTIFY_EMAIL_FROM`.

Check both without opening the site: `npm run check:integrations` (sends one test email; add `-- --no-email` to skip it).

## Tests

```bash
npm test          # unit tests: chunking, search keywords, Gemini response parsing, fallbacks, triage rules, validation, rate limit
npm run typecheck
npm run lint
```

## Deploy (Vercel + Supabase)

1. Create a Supabase project, copy the **connection string** (Transaction pooler) into `DATABASE_URL`.
2. Run `npx prisma migrate deploy` and `npm run db:seed` once against that database.
3. Import the repository in Vercel, add the variables from `.env.example` (`AUTH_SECRET`, `GEMINI_API_KEY`, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, …) and deploy.
4. `vercel.json` adds a nightly cron that restores the original demo content (only when `DEMO_MODE="true"`), since demo visitors can edit prices.

Demo data: with `--demo-analytics` the admin panel gets sample requests, AI chats and 180 days of visits. With `DEMO_MODE=true` they are rewritten on every deploy and every night by the cron job, so the public demo always shows fresh data. Everything on the demo is fictional.

Note: the rate limiter is in memory (per server instance). For high traffic, switch it to Redis / Upstash.
