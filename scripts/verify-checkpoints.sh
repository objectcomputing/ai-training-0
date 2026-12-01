#!/usr/bin/env bash
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
# Explicit refspecs also work in the participants' single-branch clones.
git fetch --prune origin '+refs/heads/main:refs/remotes/origin/main' \
  '+refs/heads/checkpoint/*:refs/remotes/origin/checkpoint/*'

checkpoints=(
  checkpoint/01-skeleton
  checkpoint/02-core
  checkpoint/03-round-writers
  checkpoint/04-fred-mcp
  checkpoint/05-house-rules
)
count=0
previous=""
for checkpoint in "${checkpoints[@]}"; do
  ref="refs/remotes/origin/$checkpoint"
  if ! git show-ref --verify --quiet "$ref"; then
    echo "Stopped discovery at the first missing branch: origin/$checkpoint"
    break
  fi
  if [[ $count -eq 0 ]]; then
    if [[ $(git rev-parse refs/remotes/origin/main) != "$(git rev-parse "$ref")" ]]; then
      echo "FAIL origin/main and origin/$checkpoint point to different commits" >&2
      exit 1
    fi
  elif ! git merge-base --is-ancestor "$previous" "$ref"; then
    echo "FAIL $previous is not an ancestor of $ref" >&2
    exit 1
  fi
  previous=$ref
  count=$((count + 1))
done

if [[ $count -eq 0 ]]; then
  echo "Verified 0 checkpoints. The first checkpoint has yet to be published."
  exit 0
fi

unset FRED_API_KEY
export NEXT_TELEMETRY_DISABLED=1
scratch=$(mktemp -d)
worktree="$scratch/worktree"
cleanup() {
  if [[ -d $worktree ]]; then
    git worktree remove --force "$worktree"
  fi
  rmdir "$scratch"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

for ((i = 0; i < count; i++)); do
  checkpoint=${checkpoints[i]}
  echo "Verifying origin/$checkpoint"
  git worktree add --detach "$worktree" "refs/remotes/origin/$checkpoint"
  if ! (cd "$worktree" && npm ci && npm run check && npm run build); then
    echo "FAIL origin/$checkpoint (passed $i of $count checkpoints)" >&2
    exit 1
  fi
  git worktree remove --force "$worktree"
  echo "PASS origin/$checkpoint"
done
echo "Verified main/skeleton equality, checkpoint ancestry, and all $count checkpoint builds."
