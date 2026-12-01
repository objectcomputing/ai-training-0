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

Set your FRED key in the current shell **before** starting `claude` or `npm run dev`. Never put the key in a file. These commands prompt for the key, so it doesn't end up in your shell history. Paste the key and press Enter.

```sh
read -rs FRED_API_KEY && export FRED_API_KEY
```

In Windows PowerShell, use:

```powershell
$env:FRED_API_KEY = [Net.NetworkCredential]::new('', (Read-Host 'FRED API key' -AsSecureString)).Password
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

Save your work, then fetch just the checkpoint you need and start a new branch from it. This example catches up to the core checkpoint. Use a new branch name each time you catch up. These commands work in any shell, including PowerShell.

```sh
git add -A
git commit -m "my work"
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
