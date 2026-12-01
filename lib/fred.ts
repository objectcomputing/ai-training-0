// Server-only client for the FRED API (https://fred.stlouisfed.org/docs/api/).
// The API key is read from the environment inside functions, at request time,
// and never appears in an error message or a log line.

const OBSERVATIONS_URL = "https://api.stlouisfed.org/fred/series/observations";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // FRED updates these series monthly
const TIMEOUT_MS = 10_000;

export type Observation = { date: string; value: number };

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "FRED_API_KEY is not set. Get a free key at https://fred.stlouisfed.org/docs/api/api_key.html, " +
        "set FRED_API_KEY in your shell, then run `npm run dev` from that same shell. " +
        "Never put the key in a file.",
    );
    this.name = "MissingApiKeyError";
  }
}

// The message only ever contains the HTTP status, never the URL (which holds the key).
export class FredError extends Error {
  constructor(readonly status: number | null) {
    super(status === null ? "FRED request failed" : `FRED request failed with HTTP ${status}`);
    this.name = "FredError";
  }
}

function apiKey(): string {
  const key = process.env.FRED_API_KEY;
  if (!key) throw new MissingApiKeyError();
  return key;
}

// Turns a FRED observations JSON body into numbers. FRED marks missing
// values with ".", so those are dropped, along with anything else that is not
// a non-empty numeric string (Number("") and Number(null) would be 0).
export function parseObservations(json: unknown): Observation[] {
  const rows = (json as { observations?: unknown } | null)?.observations;
  if (!Array.isArray(rows)) throw new FredError(null);

  return rows.flatMap((row: { date?: unknown; value?: unknown } | null) => {
    if (typeof row?.date !== "string" || typeof row.value !== "string" || row.value.trim() === "") {
      return [];
    }
    const value = Number(row.value); // "." becomes NaN
    return Number.isFinite(value) ? [{ date: row.date, value }] : [];
  });
}

async function fetchObservations(params: Record<string, string>): Promise<Observation[]> {
  const query = new URLSearchParams({ ...params, api_key: apiKey(), file_type: "json" });

  let response: Response;
  try {
    // no-store keeps Next.js from writing the URL (and so the key) to its data cache.
    response = await fetch(`${OBSERVATIONS_URL}?${query}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new FredError(null); // network error or timeout; the original error may include the URL
  }
  if (!response.ok) throw new FredError(response.status);

  try {
    return parseObservations(await response.json());
  } catch {
    throw new FredError(null);
  }
}

// In-memory cache of FRED results for this server process. It stores the
// promise, so concurrent requests for the same series share one fetch, and
// drops entries that fail so the next request tries again.
const cache = new Map<string, { expires: number; promise: Promise<unknown> }>();

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.promise as Promise<T>;

  const promise = load();
  cache.set(key, { expires: Date.now() + CACHE_TTL_MS, promise });
  promise.catch(() => {
    if (cache.get(key)?.promise === promise) cache.delete(key);
  });
  return promise;
}

export function clearFredCache(): void {
  cache.clear();
}

// One value per year: the average of that year's monthly prices.
export function getAnnualAverages(seriesId: string): Promise<Observation[]> {
  return cached(`annual:${seriesId}`, () =>
    fetchObservations({ series_id: seriesId, frequency: "a", aggregation_method: "avg" }),
  );
}

// The most recent monthly value, skipping months FRED reports as missing.
export function getLatestObservation(seriesId: string): Promise<Observation> {
  return cached(`latest:${seriesId}`, async () => {
    const recent = await fetchObservations({ series_id: seriesId, sort_order: "desc", limit: "12" });
    if (recent.length === 0) throw new FredError(null);
    return recent[0];
  });
}
