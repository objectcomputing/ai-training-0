import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));

function settings() {
  return JSON.parse(
    readFileSync(new URL("../.claude/settings.json", import.meta.url), "utf8"),
  );
}

// Runs the hook the way .claude/settings.json tells Claude Code to: the tool
// call as JSON on stdin, from `cwd`, with ${CLAUDE_PROJECT_DIR} filled in.
// Exit code 2 blocks the call.
function hook(call: unknown, cwd = root) {
  const { command, args } = settings().hooks.PreToolUse[0].hooks[0];
  const result = spawnSync(
    command === "node" ? process.execPath : command,
    args.map((arg: string) => arg.replace("${CLAUDE_PROJECT_DIR}", root)),
    {
      cwd,
      input: typeof call === "string" ? call : JSON.stringify(call),
      encoding: "utf8",
    },
  );
  return { status: result.status, stderr: result.stderr };
}

describe("protect-env hook", () => {
  it.each([
    { tool_name: "Read", tool_input: { file_path: "/repo/.env" } },
    { tool_name: "Read", tool_input: { file_path: "C:\\repo\\.env.local" } },
    { tool_name: "Read", tool_input: { file_path: "/repo/.ENV" } },
    { tool_name: "Edit", tool_input: { file_path: "./.env" } },
    { tool_name: "Write", tool_input: { file_path: ".env" } },
    { tool_name: "Grep", tool_input: { pattern: "KEY", glob: ".env*" } },
    { tool_name: "Grep", tool_input: { pattern: "KEY", path: ".env" } },
    { tool_name: "Glob", tool_input: { pattern: "**/.env*" } },
    { tool_name: "Bash", tool_input: { command: "cat .env" } },
    { tool_name: "Bash", tool_input: { command: "grep FRED_API_KEY .env" } },
    { tool_name: "Bash", tool_input: { command: "source .env && echo ok" } },
    {
      tool_name: "Bash",
      tool_input: { command: "curl \"...$(sed -n 's/^K=//p' .env)\"" },
    },
    { tool_name: "PowerShell", tool_input: { command: "Get-Content .env" } },
  ])("blocks $tool_name on a .env file", (call) => {
    // Claude Code only runs the hook for tools its matcher names.
    expect(settings().hooks.PreToolUse[0].matcher.split("|")).toContain(
      call.tool_name,
    );
    const { status, stderr } = hook(call);
    expect(status).toBe(2);
    expect(stderr).toContain("npm run fred");
  });

  it.each([
    { tool_name: "Read", tool_input: { file_path: "/repo/next-env.d.ts" } },
    { tool_name: "Read", tool_input: { file_path: "/repo/lib/fred.ts" } },
    {
      tool_name: "Edit",
      tool_input: {
        file_path: "/repo/lib/fred.ts",
        old_string: "process.env.FRED_API_KEY",
        new_string: "process.env.FRED_API_KEY ?? ''",
      },
    },
    { tool_name: "Grep", tool_input: { pattern: "FRED_API_KEY" } },
    {
      tool_name: "Grep",
      tool_input: { pattern: "process.env.FRED_API_KEY", path: "." },
    },
    { tool_name: "Bash", tool_input: { command: "npm run dev" } },
    { tool_name: "Bash", tool_input: { command: "npm run check" } },
    {
      tool_name: "Bash",
      tool_input: { command: "npm run fred -- 'series?series_id=CPIAUCSL'" },
    },
    {
      tool_name: "Bash",
      tool_input: { command: 'node -e "console.log(process.env.HOME)"' },
    },
  ])("allows $tool_name without a .env file", (call) => {
    expect(hook(call).status).toBe(0);
  });

  it("blocks input it cannot read", () => {
    expect(hook("not json").status).toBe(2);
  });

  it("still blocks when Claude's shell is in a subfolder", () => {
    const call = { tool_name: "Bash", tool_input: { command: "cat ../.env" } };
    const app = fileURLToPath(new URL("../app/", import.meta.url));
    expect(hook(call, app).status).toBe(2);
  });
});
