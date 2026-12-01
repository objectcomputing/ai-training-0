import { FredError, MissingApiKeyError } from "@/lib/fred";
import { createGame } from "@/lib/round";
import type { GameResponse } from "@/lib/types";

// GET /api/game: five rounds of FRED price data. This file exports only GET,
// with no route segment config, so Next.js runs it per request and never
// calls FRED during `next build`. lib/fred.ts caches FRED results in memory.
export async function GET() {
  try {
    const rounds = await createGame();
    return Response.json({ rounds } satisfies GameResponse);
  } catch (error) {
    if (error instanceof MissingApiKeyError) {
      return Response.json({ error: error.message } satisfies GameResponse, { status: 503 });
    }

    // Log only the HTTP status or the error's class name: never the message,
    // which for some fetch errors could include the request URL and key.
    const reason =
      error instanceof FredError ? `HTTP ${error.status ?? "no response"}` : error instanceof Error ? error.name : "unknown";
    console.error(`GET /api/game: FRED request failed (${reason})`);
    return Response.json(
      { error: "Could not load prices from FRED. Please try again in a minute." } satisfies GameResponse,
      { status: 502 },
    );
  }
}
