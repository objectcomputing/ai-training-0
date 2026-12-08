# Price Is Right: Time Machine

This is the starter for a hands-on Claude Code workshop. You’ll build a Next.js game with historical prices from the St. Louis Fed’s FRED data. Each checkpoint gives you a place to rejoin the workshop if you fall behind.

## Prerequisites

- Node.js 22.13 or later in the 22.x line, 24.x, or 26 and later. The included `.nvmrc` selects Node 22.
- Git, and Claude Code 2.1.295 or later. Check with `claude --version`; `claude update` installs the latest.
- A free [FRED API key](https://fred.stlouisfed.org/docs/api/api_key.html).

## Setup

Replace `<url>` with the workshop repository URL. Clone only `main` so Claude can’t read the finished checkpoint branches from your local clone.

```sh
git clone --single-branch -b main <url>
```

Enter the cloned directory. If you use nvm, run `nvm use`, which picks the Node 22 you have installed; if it says none is installed, run `nvm install` first. Install the dependencies with `npm ci`. It warns that `eslint@9` is no longer supported; that is expected, because Next.js's ESLint config does not work with ESLint 10 yet.

Copy `.env.example` to `.env`, then open `.env` and replace `your-key-here` with your FRED key. Claude needs it to try the FRED API while it plans and builds:

```sh
cp .env.example .env
```

`npm run dev` loads `.env` automatically. Git ignores it, so the key is never committed; don't paste the key anywhere else.

Run `npm run preflight`. Once all four checks pass, you’re ready to start.

Add your personal GitLab project as a remote, replacing `<internal-url>` with its clone URL:

```sh
git remote add gitlab <internal-url>
```

## Checkpoints

| Branch | Workshop position |
| --- | --- |
| `main` = `checkpoint/01-skeleton` | Starting point |
| `checkpoint/02-core` | Core build complete |
| `checkpoint/03-lock-down` | After Locking it down |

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
