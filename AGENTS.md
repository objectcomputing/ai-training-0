# Price Is Right: Time Machine

A Next.js game: guess what everyday items cost in past years, using average-price data from the St. Louis Fed's FRED API.

## Commands
- `npm run dev`: run the app at http://localhost:3000
- `npm test`: run the Vitest tests
- `npm run check`: lint, types, tests and build. Run it before you say a task is done.

## Stack
Next.js App Router, TypeScript, Tailwind CSS, Vitest.

## FRED key
- `FRED_API_KEY` lives in `.env`, which git ignores. Use it only in server code; never commit it or prefix it `NEXT_PUBLIC_`.
- Never read, cat or print `.env`: anything you read is sent to the model.
- To call FRED yourself, let the shell fill in the key:
  `curl -s "https://api.stlouisfed.org/fred/series?series_id=CPIAUCSL&file_type=json&api_key=$(sed -n 's/^FRED_API_KEY=//p' .env | tr -d '\r')"`

## Git
Work on a branch, not main. Small commits with clear messages.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
