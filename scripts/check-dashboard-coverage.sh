#!/usr/bin/env bash
# Dashboard L1 per-file coverage gate (Bun LCOV: lines and functions).
# Bun 1.5 lcov.info emits LF/LH and FNF/FNH only (no statements or BRF/BRH).
set -euo pipefail

DEFAULT_TARGET=80
MIN_PCT="${MIN_PCT:-$DEFAULT_TARGET}"

if (( MIN_PCT < DEFAULT_TARGET )); then
  echo "MIN_PCT($MIN_PCT) below DEFAULT_TARGET($DEFAULT_TARGET) — gates can only be raised." >&2
  exit 2
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)"
LCOV_SPECS=(
  "apps/dashboard:$REPO_ROOT/apps/dashboard/coverage/lcov.info"
  "packages/shared:$REPO_ROOT/packages/shared/coverage/lcov.info"
)

for spec in "${LCOV_SPECS[@]}"; do
  f="${spec#*:}"
  if [[ ! -f "$f" ]]; then
    echo "missing $f; run 'bun run dashboard:test:cover' first" >&2
    exit 1
  fi
done

REPO_ROOT="$REPO_ROOT" MIN_PCT="$MIN_PCT" bun -e '
const fs = require("node:fs");
const path = require("node:path");

const root = process.env.REPO_ROOT;
const target = Number(process.env.MIN_PCT);
const specs = process.argv.slice(1);

let fail = 0;
let okCount = 0;

for (const spec of specs) {
  const sep = spec.indexOf(":");
  const pkgDir = path.join(root, spec.slice(0, sep));
  const lcovPath = spec.slice(sep + 1);
  const text = fs.readFileSync(lcovPath, "utf8");
  let cur = null;
  let matched = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("SF:")) {
      const sf = line.slice(3);
      const fromRoot = path.resolve(root, sf);
      const fromPkg = path.resolve(pkgDir, sf);
      const abs = path.isAbsolute(sf)
        ? sf
        : fs.existsSync(fromRoot)
          ? fromRoot
          : fromPkg;
      const rel = path.relative(root, abs).replaceAll(path.sep, "/");
      if (rel.startsWith("..") || path.isAbsolute(rel)) {
        throw new Error(`key escapes repo root: ${sf} -> ${rel}`);
      }
      cur = { file: rel, lf: 0, lh: 0, fnf: 0, fnh: 0 };
    } else if (cur && line.startsWith("LF:")) {
      cur.lf = Number(line.slice(3)) || 0;
    } else if (cur && line.startsWith("LH:")) {
      cur.lh = Number(line.slice(3)) || 0;
    } else if (cur && line.startsWith("FNF:")) {
      cur.fnf = Number(line.slice(4)) || 0;
    } else if (cur && line.startsWith("FNH:")) {
      cur.fnh = Number(line.slice(4)) || 0;
    } else if (line === "end_of_record" && cur) {
      matched++;
      const linePct = cur.lf === 0 ? 100 : (cur.lh * 100) / cur.lf;
      const funcPct = cur.fnf === 0 ? 100 : (cur.fnh * 100) / cur.fnf;
      if (linePct + 1e-9 < target || funcPct + 1e-9 < target) {
        console.error(
          `FAIL               ${cur.file.padEnd(65)}  lines=${linePct.toFixed(2)}%  funcs=${funcPct.toFixed(2)}%  target=${target}`,
        );
        fail = 1;
      } else {
        console.log(
          `OK                 ${cur.file.padEnd(65)}  lines=${linePct.toFixed(2)}%  funcs=${funcPct.toFixed(2)}%  (>=${target})`,
        );
        okCount++;
      }
      cur = null;
    }
  }
  if (matched === 0) {
    throw new Error(`no entries in ${lcovPath}; coverage report empty?`);
  }
}

console.log(`\nSummary: target=${target}%  ok=${okCount}  metrics=lines,functions`);
process.exit(fail);
' "${LCOV_SPECS[@]}"
