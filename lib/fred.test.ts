import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearFredCache,
  FredError,
  getAnnualAverages,
  getLatestObservation,
  MissingApiKeyError,
  parseObservations,
} from "./fred";
import { FRED_EGGS_ANNUAL_JSON, FRED_EGGS_LATEST_JSON } from "./fixtures";

const KEY = "test-key-0123456789";

// Replaces global fetch with a mock that answers every call with `body`.
function stubFetch(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function requestedUrl(fetchMock: ReturnType<typeof stubFetch>, call = 0): URL {
  const [input] = fetchMock.mock.calls[call] as unknown as [string];
  return new URL(input);
}

beforeEach(() => {
  clearFredCache();
  vi.stubEnv("FRED_API_KEY", KEY);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("parseObservations", () => {
  it("drops missing '.' values and converts the rest to numbers", () => {
    const obs = parseObservations(FRED_EGGS_LATEST_JSON);
    expect(obs).toHaveLength(11);
    expect(obs[0]).toEqual({ date: "2026-09-01", value: 3.091 });
  });

  it("drops empty, null and non-string values instead of reading them as $0", () => {
    const rows = [null, "", "  ", 1.5, undefined, "abc", "2.5"].map((value, i) => ({
      date: `200${i}-01-01`,
      value,
    }));
    expect(parseObservations({ observations: rows })).toEqual([{ date: "2006-01-01", value: 2.5 }]);
  });

  it("rejects a body without observations", () => {
    expect(() => parseObservations({ error_message: "nope" })).toThrow(FredError);
  });
});

describe("getAnnualAverages", () => {
  it("asks FRED for annual averages without caching in Next.js", async () => {
    const fetchMock = stubFetch(FRED_EGGS_ANNUAL_JSON);

    const obs = await getAnnualAverages("APU0000708111");

    expect(obs[0]).toEqual({ date: "2018-01-01", value: 1.743 });
    const url = requestedUrl(fetchMock);
    expect(url.origin + url.pathname).toBe("https://api.stlouisfed.org/fred/series/observations");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      series_id: "APU0000708111",
      frequency: "a",
      aggregation_method: "avg",
      api_key: KEY,
      file_type: "json",
    });
    expect(fetchMock.mock.calls[0]).toEqual([
      expect.any(String),
      { cache: "no-store", signal: expect.any(AbortSignal) },
    ]);
  });

  it("serves repeat and concurrent requests from the cache", async () => {
    const fetchMock = stubFetch(FRED_EGGS_ANNUAL_JSON);

    await Promise.all([getAnnualAverages("APU0000708111"), getAnnualAverages("APU0000708111")]);
    await getAnnualAverages("APU0000708111");

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fetches again once the six-hour cache entry expires", async () => {
    vi.useFakeTimers();
    const fetchMock = stubFetch(FRED_EGGS_ANNUAL_JSON);

    await getAnnualAverages("APU0000708111");
    vi.advanceTimersByTime(6 * 60 * 60 * 1000 + 1);
    await getAnnualAverages("APU0000708111");

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws MissingApiKeyError without calling fetch when the key is unset", async () => {
    vi.stubEnv("FRED_API_KEY", undefined);
    const fetchMock = stubFetch(FRED_EGGS_ANNUAL_JSON);

    await expect(getAnnualAverages("APU0000708111")).rejects.toThrow(MissingApiKeyError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports an HTTP error by status only, without the URL or key, and does not cache it", async () => {
    const fetchMock = stubFetch({ error_message: "Bad Request. The value for variable api_key is not registered." }, 400);

    const error = await getAnnualAverages("APU0000708111").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(FredError);
    expect((error as FredError).status).toBe(400);
    expect((error as FredError).message).not.toContain(KEY);
    expect((error as FredError).message).not.toContain("stlouisfed");

    fetchMock.mockImplementation(async () => Response.json(FRED_EGGS_ANNUAL_JSON));
    await expect(getAnnualAverages("APU0000708111")).resolves.toHaveLength(8);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("hides network errors, which can include the request URL", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        throw new TypeError(`fetch failed: ${url}`);
      }),
    );

    const error = await getAnnualAverages("APU0000708111").catch((e: unknown) => e);

    expect(error).toEqual(new FredError(null));
    expect(String(error)).not.toContain(KEY);
  });
});

describe("getLatestObservation", () => {
  it("returns the newest month that has a value", async () => {
    const fetchMock = stubFetch(FRED_EGGS_LATEST_JSON);

    await expect(getLatestObservation("APU0000708111")).resolves.toEqual({ date: "2026-09-01", value: 3.091 });
    const params = requestedUrl(fetchMock).searchParams;
    expect(params.get("sort_order")).toBe("desc");
    expect(params.get("limit")).toBe("12");
    expect(params.has("frequency")).toBe(false);
  });
});
