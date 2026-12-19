#!/usr/bin/env bash
# L1 — merged TypeScript coverage gate (dashboard + shared Bun LCOV reports).
# Bun 1.5 lcov.info emits LF/LH and FNF/FNH only (no statements or BRF/BRH).
set -euo pipefail

MIN_PCT="${MIN_PCT:-80}"
REPO_ROOT="${REPO_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd -P)}"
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

MIN_PCT="$MIN_PCT" bun -e '
const fs = require("node:fs");

const minPct = Number(process.env.MIN_PCT);
const specs = process.argv.slice(1);

let lf = 0;
let lh = 0;
let fnf = 0;
let fnh = 0;
let brf = 0;
let brh = 0;
let hasBranch = false;
let files = 0;

for (const spec of specs) {
  const sep = spec.indexOf(":");
  const lcovPath = spec.slice(sep + 1);
  const text = fs.readFileSync(lcovPath, "utf8");
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.startsWith("LF:")) lf += Number(line.slice(3)) || 0;
    else if (line.startsWith("LH:")) lh += Number(line.slice(3)) || 0;
    else if (line.startsWith("FNF:")) fnf += Number(line.slice(4)) || 0;
    else if (line.startsWith("FNH:")) fnh += Number(line.slice(4)) || 0;
    else if (line.startsWith("BRF:")) {
      brf += Number(line.slice(4)) || 0;
      hasBranch = true;
    } else if (line.startsWith("BRH:")) {
      brh += Number(line.slice(4)) || 0;
      hasBranch = true;
    } else if (line === "end_of_record") files++;
  }
}

if (files === 0) {
  console.error("FAIL  no file records in LCOV reports");
  process.exit(1);
}

let fail = 0;
const report = (label, covered, total) => {
  const pct = total === 0 ? 100 : (covered * 100) / total;
  const rounded = Math.floor(pct * 100) / 100;
  const ok = pct + 1e-9 >= minPct;
  console.log(
    `${ok ? "OK  " : "FAIL"}  ${label.padEnd(12)}  ${covered}/${total}  ${rounded.toFixed(2)}%  (floor=${minPct}%)`,
  );
  if (!ok) fail = 1;
};

report("lines", lh, lf);
report("functions", fnh, fnf);
if (hasBranch) {
  report("branches", brh, brf);
} else {
  console.log("N/A   branches      (Bun 1.5 lcov lacks BRF/BRH; statements not emitted)");
}
process.exit(fail);
' "${LCOV_SPECS[@]}"
