#!/usr/bin/env bash
# L1 pre-commit: Git index snapshot (checkout-index) + UT/coverage + check-only static.
set -euo pipefail

command -v git >/dev/null 2>&1 || {
  echo "pre-commit: git is required" >&2
  exit 1
}

if [[ "${MEOWTH_PRECOMMIT_SKIP_L1:-}" == 1 ]]; then
  echo "pre-commit: MEOWTH_PRECOMMIT_SKIP_L1=1 (test fixture only)" >&2
  exit 0
fi

repo="$(git rev-parse --show-toplevel)"
cd "$repo"

if [[ "${MEOWTH_PRECOMMIT_L1_FIXTURE:-}" == 1 ]]; then
  snapshot="$(mktemp -d "${TMPDIR:-/tmp}/meowth-index-XXXXXX")"
  trap 'rm -rf "$snapshot"' EXIT
  git checkout-index --all --prefix="$snapshot/"
  if [[ -d "$snapshot/daemon" ]]; then
    (
      cd "$snapshot/daemon"
      if ! test -z "$(gofmt -l .)"; then
        echo "pre-commit: staged Go sources are not formatted (index snapshot)" >&2
        gofmt -l .
        exit 1
      fi
      go test -count=1 -coverprofile=coverage.out ./...
      go tool cover -func=coverage.out | tail -1 | grep -Eq '100\.0%'
    ) || exit 1
  fi
  exit 0
fi

snapshot=
cleanup() {
  local status=$?
  trap - EXIT INT TERM HUP
  if [[ -n "$snapshot" ]]; then
    rm -rf "$snapshot" || true
    snapshot=
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

echo "pre-commit: G1 staged secret scan"
command -v gitleaks >/dev/null 2>&1 || {
  echo "pre-commit: gitleaks is required" >&2
  exit 1
}
gitleaks git --staged --no-banner --redact

snapshot="$(mktemp -d "${TMPDIR:-/tmp}/meowth-index-XXXXXX")"
git checkout-index --all --force --prefix="$snapshot/"

if [[ ! -d "$repo/node_modules" ]]; then
  echo "pre-commit: node_modules is required; run bun install" >&2
  exit 1
fi
if [[ ! -f "$snapshot/package.json" ]] || [[ ! -f "$snapshot/bun.lock" ]]; then
  echo "pre-commit: staged package.json and bun.lock are required" >&2
  exit 1
fi
if ! cmp -s "$snapshot/package.json" "$repo/package.json" || ! cmp -s "$snapshot/bun.lock" "$repo/bun.lock"; then
  echo "pre-commit: staged package.json/bun.lock must match installed worktree copies" >&2
  exit 1
fi

link_node_modules() {
  local rel="$1"
  if [[ -d "$repo/$rel" ]]; then
    mkdir -p "$snapshot/$rel"
    for entry in "$repo/$rel"/*; do
      [[ -e "$entry" ]] || continue
      ln -s "$entry" "$snapshot/$rel/$(basename "$entry")"
    done
    for entry in "$repo/$rel"/.*; do
      local base
      base="$(basename "$entry")"
      [[ "$base" == "." || "$base" == ".." ]] && continue
      [[ -e "$entry" ]] || continue
      ln -s "$entry" "$snapshot/$rel/$base"
    done
  fi
}

link_node_modules "node_modules"
link_node_modules "apps/dashboard/node_modules"
link_node_modules "packages/shared/node_modules"
mkdir -p "$snapshot/.cache"
export XDG_CACHE_HOME="$snapshot/.cache"
export XDG_STATE_HOME="$snapshot/.cache"
unset GIT_DIR GIT_WORK_TREE GIT_INDEX_FILE GIT_PREFIX
unset GIT_OBJECT_DIRECTORY GIT_ALTERNATE_OBJECT_DIRECTORIES
export PATH="$snapshot/node_modules/.bin:${PATH:-}"

cd "$snapshot"

export MEOWTH_REPO_ROOT="$repo"

echo "pre-commit: hook contract tests"
bun run test:hooks

echo "pre-commit: G1 static (check-only)"
bun fmt --check --no-script
bun lint --no-script --max-warnings=0
bun run daemon:g1
bun run dashboard:g1

echo "pre-commit: L1 unit tests + package coverage gates"
parallel_fail=0
(
  bun run daemon:test:cover && bun run daemon:cover:check
) &
pid_daemon=$!
(
  bun run dashboard:test:cover && bun run dashboard:cover:check
) &
pid_dashboard=$!
wait "$pid_daemon" || parallel_fail=1
wait "$pid_dashboard" || parallel_fail=1
if [[ "$parallel_fail" -ne 0 ]]; then
  exit 1
fi

echo "pre-commit: L1 TypeScript merged coverage gate"
export REPO_ROOT="$snapshot"
bash scripts/check-l1-ts-four-metrics.sh
