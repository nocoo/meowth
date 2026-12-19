#!/usr/bin/env bash
# Build the meowthd Go binary with the Version string injected from
# the root package.json. Called by `bun run daemon:build` after the
# dashboard dist has been prepared.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION=$(bun -e "console.log(JSON.parse(require('node:fs').readFileSync(process.argv[1], 'utf8')).version)" "$ROOT/package.json")

if [ -z "$VERSION" ] || [ "$VERSION" = "undefined" ]; then
  echo "::error::failed to read version from root package.json" >&2
  exit 1
fi

cd "$ROOT/daemon"
exec go build -ldflags "-X main.Version=$VERSION" -o meowthd ./cmd/meowthd
