# Price Is Right: Time Machine

This is the starter for a hands-on Claude Code workshop. You’ll build a Next.js game with historical prices from the St. Louis Fed’s FRED data. Each checkpoint gives you a place to rejoin the workshop if you fall behind.

## Prerequisites

- Node.js 22.13 or later in the 22.x line, 24.x, or 26 and later. The included `.nvmrc` selects Node 24.
- Git and Claude Code.
- A free [FRED API key](https://fred.stlouisfed.org/docs/api/api_key.html).

## Setup

Replace `<url>` with the workshop repository URL. Clone only `main` so Claude can’t read the finished checkpoint branches from your local clone.

```sh
git clone --single-branch -b main <url>
```

Enter the cloned directory. If you use nvm, run `nvm install` and `nvm use`. Install the dependencies with `npm ci`.

Run `npm run preflight`. Once all five checks pass, you’re ready to start.

Add your personal GitLab project as a remote, replacing `<internal-url>` with its clone URL:

```sh
git remote add gitlab <internal-url>
```

## FRED key

The game reads your FRED key from a file named `.env` in the repo root. Create it when the workshop gets to that step:

```sh
FRED_API_KEY=your-key-here
```

`npm run dev` loads `.env` automatically. Git ignores it, so the key is never committed; don't paste the key anywhere else.

## Checkpoints

| Branch | Workshop position |
| --- | --- |
| `main` = `checkpoint/01-skeleton` | Starting point |
| `checkpoint/02-core` | Core build complete |
| `checkpoint/03-lock-down` | After Locking it down |
| `checkpoint/04-round-writers` | After Parallel round writers |
| `checkpoint/05-fred-mcp` | After Live FRED lookup with an MCP server |
| `checkpoint/06-house-rules` | After House rules |

## Catch up

Save your work, then fetch just the checkpoint you need and start a new branch from it. This example catches up to the core checkpoint. Use a new branch name each time you catch up. These commands work in any shell, including PowerShell.

```sh
git add -A
git commit -m "chore: save my work"
git fetch origin checkpoint/02-core
git switch -c my-spinouts FETCH_HEAD
npm ci
git push -u gitlab my-spinouts
```

To throw away a broken attempt and go back to the checkpoint, fetch it again and reset. This discards uncommitted changes and your commits since the checkpoint. If you had already pushed the branch, the next push needs `--force-with-lease`.

```sh
git fetch origin checkpoint/02-core
git reset --hard FETCH_HEAD
git push --force-with-lease gitlab my-spinouts
```
