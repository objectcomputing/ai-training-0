// Calls the FRED API with the key from .env, so neither you nor Claude has to
// read the key: `npm run fred -- 'series/observations?series_id=APU0000708111'`.
// Prints FRED's JSON. The URL holds the key, so errors never print it.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
for (const name of [".env.local", ".env"]) {
  if (existsSync(join(root, name))) process.loadEnvFile(join(root, name));
}

const path = process.argv[2];
if (!path) {
  console.error(
    "Usage: npm run fred -- '<path>', e.g. npm run fred -- 'series?series_id=CPIAUCSL'",
  );
  process.exit(1);
}
const key = process.env.FRED_API_KEY?.trim();
if (!key) {
  console.error(
    "FRED_API_KEY is not set: add FRED_API_KEY=<your key> to .env in the repo root, " +
      "then run `npm run preflight` to check the file.",
  );
  process.exit(1);
}

const url = new URL(
  path.replace(/^\/+/, ""),
  "https://api.stlouisfed.org/fred/",
);
if (
  url.origin !== "https://api.stlouisfed.org" ||
  !url.pathname.startsWith("/fred/")
) {
  console.error(
    "The path must be a FRED API path, such as series?series_id=CPIAUCSL",
  );
  process.exit(1);
}
url.searchParams.set("api_key", key);
url.searchParams.set("file_type", "json");

try {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(10_000),
    redirect: "error",
  });
  const body = await response.text();
  console.log(body.replaceAll(key, "<FRED_API_KEY>"));
  if (!response.ok) process.exitCode = 1;
} catch (error) {
  console.error(
    `FRED request failed (${error?.cause?.code ?? error?.name ?? "unknown error"})`,
  );
  process.exitCode = 1;
}
