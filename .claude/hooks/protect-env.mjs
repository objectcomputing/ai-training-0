// Claude Code PreToolUse hook: block every tool call that names a .env file,
// because anything Claude reads is sent to the model. Claude Code pipes the
// tool call in as JSON; exit code 2 blocks it and shows stderr to Claude. To
// call the FRED API, use `npm run fred`, which reads the key itself.
// It's a guardrail on Claude, not a sandbox: a command that never names .env,
// such as `grep -r FRED_API_KEY .`, can still read the key.
import { readFileSync } from "node:fs";

// .env, .env.local, ./.env and so on, in any case, but not process.env or
// next-env.d.ts.
const ENV_FILE = /(?<![\w-])\.env(?![\w-])/i;

let call;
try {
  call = JSON.parse(readFileSync(0, "utf8"));
} catch {
  // Fail closed: a call the hook can't read might touch .env.
  console.error("Blocked: the .env hook could not read this tool call.");
  process.exit(2);
}

const input = call?.tool_input ?? {};
// Grep's pattern is text to search for, not a file, so only Glob's counts.
const fields = [input.file_path, input.path, input.glob, input.command];
if (call?.tool_name === "Glob") fields.push(input.pattern);
const touched = fields.some(
  (value) => typeof value === "string" && ENV_FILE.test(value),
);

if (touched) {
  console.error(
    "Blocked: .env holds the FRED key and is off limits. To call the FRED API, run " +
      "`npm run fred -- '<path>'`, e.g. `npm run fred -- 'series?series_id=CPIAUCSL'`.",
  );
  process.exit(2);
}
