import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const key = process.env.FRED_API_KEY;

function report(passed, message) {
  console.log(`${passed ? "PASS" : "FAIL"} ${message}`);
  if (!passed) process.exitCode = 1;
}

const version = /^(\d+)\.(\d+)\.\d+$/.exec(process.versions.node);
const major = Number(version?.[1]);
const minor = Number(version?.[2]);
report(
  (major === 22 && minor >= 12) || major === 24 || major >= 26,
  "Node version (requires 22.12.x or later in 22.x, 24.x, or 26+)",
);
const hasKey = Boolean(key?.trim());
report(hasKey, hasKey ? "FRED_API_KEY is set" : "Set FRED_API_KEY in your shell");

async function checkEnvFiles() {
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.name.startsWith(".env")) continue;
    const path = join(root, entry.name);
    if (!(await stat(path)).isFile()) continue;
    if ((await readFile(path)).includes("FRED_API_KEY")) {
      report(false, "Remove FRED_API_KEY from root .env* files");
      return;
    }
  }
  report(true, "Root .env* files are free of FRED_API_KEY");
}

try {
  await checkEnvFiles();
} catch {
  report(false, "Could not inspect root .env* files");
}

async function checkFred() {
  if (!hasKey) {
    report(false, "FRED lookup skipped because FRED_API_KEY is missing");
    return;
  }
  const url = new URL("https://api.stlouisfed.org/fred/series");
  url.search = new URLSearchParams({
    series_id: "CPIAUCSL",
    api_key: key,
    file_type: "json",
  }).toString();

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    if (response.status !== 200) {
      report(false, `FRED lookup returned HTTP ${response.status}`);
      return;
    }
    const data = await response.json();
    const found = Array.isArray(data?.seriess) && data.seriess.length > 0;
    report(found, found ? "FRED returned series data" : "FRED returned no series data");
  } catch {
    // Errors and response bodies can echo the credential-bearing URL.
    report(false, "FRED lookup failed, timed out, or returned invalid JSON");
  }
}

await checkFred();
