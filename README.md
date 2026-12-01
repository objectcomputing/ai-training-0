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

Set your FRED key in the current shell **before** starting `claude` or `npm run dev`. Never put the key in a file. Replace the placeholder with your own key.

```sh
export FRED_API_KEY='your-key-here'
```

In Windows PowerShell, use:

```powershell
$env:FRED_API_KEY = 'your-key-here'
```

Run `npm run preflight` in that same shell. Once all five checks pass, you’re ready to start.

Add your personal GitLab project as a remote, replacing `<internal-url>` with its clone URL:

```sh
git remote add gitlab <internal-url>
```

## Checkpoints

| Branch | Workshop position |
| --- | --- |
| `main` = `checkpoint/01-skeleton` | Starting point |
| `checkpoint/02-core` | Core build complete |
| `checkpoint/03-round-writers` | After Parallel round writers |
| `checkpoint/04-fred-mcp` | After Live FRED lookup with an MCP server |
| `checkpoint/05-house-rules` | After House rules |

## Catch up

Save your work, then fetch just the checkpoint you need. This example starts a personal branch from the core checkpoint and pushes it to GitLab. The final reset is optional and discards uncommitted tracked changes and local commits since the fetched checkpoint.

```sh
git add -A && git commit -m "my work"     # or: git stash -u
git fetch origin checkpoint/02-core
git switch -c my-spinouts FETCH_HEAD
npm ci
git push -u gitlab my-spinouts
# throw away a broken attempt (re-run the fetch line first)
git reset --hard FETCH_HEAD
```
