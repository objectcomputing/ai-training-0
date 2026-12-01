import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const envFiles = [".env.local", ".env"].filter((name) => existsSync(join(root, name)));

// `npm run dev` loads these files too; a variable set in the shell wins.
for (const name of envFiles) process.loadEnvFile(join(root, name));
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
report(hasKey, hasKey ? "FRED_API_KEY is set" : "Add FRED_API_KEY=<your key> to .env");
if (hasKey && rawKey !== key) {
  // The app reads the key as-is, and FRED rejects surrounding whitespace.
  report(false, "FRED_API_KEY has extra spaces; remove them");
}

// A key file must never be committed.
const tracked = envFiles.filter((name) => {
  try {
    execFileSync("git", ["check-ignore", "-q", name], { cwd: root, stdio: "ignore" });
    return false;
  } catch {
    return true;
  }
});
report(
  tracked.length === 0,
  tracked.length === 0
    ? "Key files are ignored by git"
    : `Git would commit ${tracked.join(" and ")}: add it to .gitignore, or if it was ` +
        "already committed, run `git rm --cached` on it and get a new FRED key",
);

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
