# Unsent 2027

**Texts We're Not Sending Before 2027** — a dark-mode, mobile-first vertical swipe web app built with Next.js App Router, Supabase Realtime Presence, Upstash Redis + QStash, and Azure AI Foundry (`gpt-5.4-mini`).

## Key Guarantees

- **0 LLM Tokens on Submit & React:** `POST /api/submit` runs `scanSubmission()` (`src/lib/moderation/scanner.ts`) and pushes to `queue:incoming_texts` (never exposing `riskTier` or `flagReasons`). `POST /api/react` buffers deltas in Redis (`unsent:delta:like:<textId>`, `unsent:delta:dislike:<textId>`, `unsent:dirty_reactions`).
- **Single Batched AI Worker:** `POST /api/worker/flush` verifies QStash signature or `Authorization: Bearer $CRON_SECRET`, flushes reactions (`SPOP` + `GETDEL` + atomic Postgres RPC), drains up to 80 items from `queue:incoming_texts` (`RPOP`), runs **one** batched Azure AI Foundry call only when `flaggedItems.length > 0 || cleanItems.length >= 5`, commits `unsent_texts`, `moderation_audit`, and optional `pulse_cards`.
- **24-Hour Hard Lock & Static Archive:** `isCapsuleLocked()` in `src/lib/capsule.ts` returns `410 Gone` as the first line of `/api/submit`, `/api/react`, and `/api/worker/flush`. Run `npm run freeze` to export `public/capsule-2027.json` and flip `NEXT_PUBLIC_STATIC_ARCHIVE=true` for zero-backend mode.

## Setup

1. Copy `.env.example` to `.env.local` and fill in Supabase, Upstash Redis/QStash, and Azure AI Foundry values.
2. Run [supabase/schema.sql](supabase/schema.sql) in the Supabase SQL Editor.
3. Run `npm run dev` (local test flush: `curl -X POST http://localhost:3000/api/worker/flush -H "Authorization: Bearer local-dev-secret-change-me"`).
4. After midnight: run `npm run freeze`, set `NEXT_PUBLIC_STATIC_ARCHIVE=true`, and redeploy.
