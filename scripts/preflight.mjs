import { execFileSync, execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));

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

// npm ci runs this project's setup scripts, such as the one that installs a
// Git commit hook from the Ship step on, and ignore-scripts skips them. Ask
// npm for the effective value, so every npmrc and npm_config_* environment
// variable counts. `npm run` names its own CLI in npm_execpath; otherwise the
// shell finds npm (npm.cmd on Windows).
function npmConfig(name) {
  const cli = process.env.npm_execpath;
  const options = {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  };
  const output = cli?.endsWith("npm-cli.js")
    ? execFileSync(process.execPath, [cli, "config", "get", name], options)
    : execSync(`npm config get ${name}`, options);
  return output.trim();
}
let ignoreScripts;
try {
  ignoreScripts = npmConfig("ignore-scripts");
} catch {
  ignoreScripts = "unknown";
}
report(
  ignoreScripts === "false",
  ignoreScripts === "false"
    ? "npm runs package scripts"
    : ignoreScripts === "true"
      ? "npm ignore-scripts is on, so npm ci skips this project's setup scripts: run " +
        "`npm config set ignore-scripts false`, unset any npm_config_ignore_scripts " +
        "environment variable, then run `npm ci`"
      : "Could not read npm's ignore-scripts setting; check that npm works",
);

// npm ci's prepare script runs husky, which points Git at .husky/_ so the
// commit-msg hook checks every commit message.
let hooksPath = "";
try {
  hooksPath = execFileSync("git", ["config", "--get", "core.hooksPath"], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
} catch {
  // Unset: git exits non-zero.
}
const hooked =
  hooksPath === ".husky/_" && existsSync(join(root, ".husky", "_"));
report(
  hooked,
  hooked
    ? "Git commit hook is installed"
    : "Git commit hook is not installed: run `npm ci`",
);

// The FRED key lives in .env as one line, FRED_API_KEY=<key>, which both
// `npm run dev` and the curl line in AGENTS.md read. Catch the usual ways
// that file goes wrong before Claude needs it. Never print the key.
function readFredKey() {
  const path = join(root, ".env");
  if (!existsSync(path)) {
    return {
      problem: existsSync(join(root, ".env.txt"))
        ? "Your editor saved the key file as .env.txt; rename it to .env"
        : "Copy .env.example to .env in the repo root and put your FRED key in it",
    };
  }
  const bytes = readFileSync(path);
  // PowerShell 5.1's `>` and Out-File write UTF-16 or a byte-order mark.
  if (bytes.includes(0) || bytes[0] === 0xef || bytes[0] === 0xfe || bytes[0] === 0xff) {
    return { problem: "Save .env as plain UTF-8 text, without a byte-order mark" };
  }
  const line = bytes
    .toString("utf8")
    .split(/\r?\n/)
    .findLast((text) => text.startsWith("FRED_API_KEY="));
  if (line === undefined) {
    return { problem: ".env needs a line that starts FRED_API_KEY=" };
  }
  const key = line.slice("FRED_API_KEY=".length);
  if (key === "your-key-here") {
    return { problem: "Replace your-key-here in .env with your FRED key" };
  }
  if (!/^[a-z0-9]{32}$/.test(key)) {
    return {
      problem:
        "FRED_API_KEY in .env must be your 32-character FRED key, with no quotes or spaces",
    };
  }
  return { key };
}

// Ask FRED for one series with the key, which also proves this network can
// reach the API through any proxy and TLS inspection on the way.
async function checkFred() {
  const { key, problem } = readFredKey();
  if (problem) {
    report(false, problem);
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
    if (response.status === 200) {
      report(true, "FRED accepts the key in .env");
      return;
    }
    const data = await response.json().catch(() => null);
    if (response.status === 400 && /api_key/.test(data?.error_message ?? "")) {
      report(false, "FRED rejected the key in .env; copy it again from your FRED account");
      return;
    }
    report(false, `FRED API returned an unexpected HTTP ${response.status}`);
  } catch (error) {
    // An error message can echo the URL, which holds the key, so print only
    // the error code or name.
    const code = error?.cause?.code ?? error?.name ?? "unknown error";
    report(false, `FRED API is unreachable (${code})`);
  }
  console.log(
    "     Behind a proxy? Set HTTPS_PROXY and NODE_USE_ENV_PROXY=1 (Node 22.21+ or 24+).\n" +
      "     TLS inspection? Set NODE_EXTRA_CA_CERTS to your company CA file.",
  );
}

await checkFred();

// postinstall also does this, but managed npm configs often set
// ignore-scripts, so preflight makes sure telemetry is off.
try {
  execFileSync(
    process.execPath,
    [
      join(root, "node_modules", "next", "dist", "bin", "next"),
      "telemetry",
      "disable",
    ],
    { stdio: "ignore" },
  );
  report(true, "Next.js telemetry is disabled");
} catch {
  report(false, "Could not disable Next.js telemetry; run npm ci first");
}
