import { execFileSync } from "node:child_process";
import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const rawKey = process.env.FRED_API_KEY ?? "";
const key = rawKey.trim();

function report(passed, message) {
  console.log(`${passed ? "PASS" : "FAIL"} ${message}`);
  if (!passed) process.exitCode = 1;
}

const version = /^(\d+)\.(\d+)\.\d+$/.exec(process.versions.node);
const major = Number(version?.[1]);
const minor = Number(version?.[2]);
report(
  (major === 22 && minor >= 13) || major === 24 || major >= 26,
  "Node version (requires 22.13 or later in 22.x, 24.x, or 26+)",
);
const hasKey = Boolean(key);
report(hasKey, hasKey ? "FRED_API_KEY is set" : "Set FRED_API_KEY in your shell");
if (hasKey && rawKey !== key) {
  // The app reads the key as-is, and FRED rejects surrounding whitespace.
  report(false, "FRED_API_KEY has extra spaces; set it again without them");
}

async function checkEnvFiles() {
  const entries = await readdir(root, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.name.startsWith(".env")) continue;
    const path = join(root, entry.name);
    if (!(await stat(path)).isFile()) continue;
    const text = await readFile(path, "utf8");
    // Catch the key under any variable name, not only FRED_API_KEY.
    if (text.includes("FRED_API_KEY") || (hasKey && text.includes(key))) {
      report(false, `Remove the FRED key from ${entry.name}; keep it in your shell only`);
      return;
    }
  }
  report(true, "Root .env* files are free of the FRED key");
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
  } catch (error) {
    // Error messages can echo the credential-bearing URL, so print only the
    // error code or name, never the message.
    const code = error?.cause?.code ?? error?.name ?? "unknown error";
    report(false, `FRED lookup failed (${code})`);
    console.log(
      "     Behind a proxy? Set HTTPS_PROXY and NODE_USE_ENV_PROXY=1 (Node 22.21+ or 24+).\n" +
        "     TLS inspection? Set NODE_EXTRA_CA_CERTS to your company CA file.",
    );
  }
}

await checkFred();

// postinstall also does this, but managed npm configs often set
// ignore-scripts, so preflight makes sure telemetry is off.
try {
  execFileSync(
    process.execPath,
    [join(root, "node_modules", "next", "dist", "bin", "next"), "telemetry", "disable"],
    { stdio: "ignore", env: { ...process.env, FRED_API_KEY: "" } },
  );
  report(true, "Next.js telemetry is disabled");
} catch {
  report(false, "Could not disable Next.js telemetry; run npm ci first");
}
