# Price Is Right: Time Machine
Guess-the-historical-price game (Next.js) using FRED average-price data.
@AGENTS.md

## Done means
Run `npm run check` (lint, types, tests, build) before saying a task is complete.

## Secrets
FRED_API_KEY lives in `.env` (gitignored). The app reads it server-side only; never commit it or prefix it NEXT_PUBLIC_.
Never read, cat or print `.env`: everything you read is sent to the model.
To call the FRED API yourself, let the shell fill in the key so it never appears in your context:
`curl -s "https://api.stlouisfed.org/fred/series?series_id=CPIAUCSL&file_type=json&api_key=$(sed -n 's/^FRED_API_KEY=//p' .env | tr -d '\r')"`

## Git
Work on a branch, not main. Small commits with clear messages.

## Stack
Next.js App Router, TypeScript, Tailwind CSS.
