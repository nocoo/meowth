#!/usr/bin/env bash
# Dashboard source safety gate (G1).
#
# Implements docs/architecture/07 §5.2 (remote refs / eval /
# new Function / dangerouslySetInnerHTML) and §11 G1 static
# (direct `console.*` outside `src/lib/logger.ts`).
#
# Production invocation: `pnpm scan:dashboard-source` runs with no
# arguments and scans `apps/dashboard/src` + `apps/dashboard/index.html`.
# Optional positional args make the script driveable from L1 tests
# against a throw-away temp tree.
#
#   bash scripts/check-dashboard-source.sh [SRC_DIR] [HTML_FILE]
set -euo pipefail

SRC="${1:-apps/dashboard/src}"
HTML="${2:-apps/dashboard/index.html}"

if ! command -v bun >/dev/null 2>&1; then
  echo "::error::bun not installed" >&2
  exit 2
fi

SRC="$SRC" HTML="$HTML" bun -e '
const fs = require("node:fs");
const path = require("node:path");

const srcDir = process.env.SRC;
const htmlFile = process.env.HTML;

function collectFiles(target) {
  if (!target || !fs.existsSync(target)) return [];
  const stat = fs.statSync(target);
  if (stat.isFile()) return [target];
  if (!stat.isDirectory()) return [];
  const out = [];
  const stack = [target];
  while (stack.length > 0) {
    const dir = stack.pop();
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile()) {
        out.push(full);
      }
    }
  }
  return out;
}

const fileCache = new Map();
function readText(filePath) {
  if (!fileCache.has(filePath)) {
    fileCache.set(filePath, fs.readFileSync(filePath, "utf8"));
  }
  return fileCache.get(filePath);
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

function checkPattern(regex, desc, targets, excludeFile) {
  const hits = [];
  for (const target of targets) {
    for (const file of collectFiles(target)) {
      const norm = file.replaceAll(path.sep, "/");
      if (excludeFile && excludeFile(norm)) continue;
      const text = readText(file);
      const flags = regex.flags.includes("g") ? regex.flags : `${regex.flags}g`;
      const re = new RegExp(regex.source, flags);
      let m;
      while ((m = re.exec(text)) !== null) {
        const lineNo = lineNumberAt(text, m.index);
        const lineStart = text.lastIndexOf("\n", m.index - 1) + 1;
        const lineEnd = text.indexOf("\n", m.index);
        const lineText = text.slice(lineStart, lineEnd === -1 ? text.length : lineEnd);
        hits.push(`${file}:${lineNo}:${lineText}`);
        if (m[0].length === 0) re.lastIndex++;
      }
    }
  }
  if (hits.length > 0) {
    console.error(hits.join("\n"));
    console.error(`::error::${desc}`);
    process.exit(1);
  }
}

// 1) Remote refs in source / HTML.
// Navigation anchors are allowed; remote link resources are not.
checkPattern(/src=["\x27]https?:\/\//, "remote <script src=> in source", [srcDir, htmlFile]);
checkPattern(/<link\b[^>]*\bhref\s*=\s*["\x27]https?:\/\//i, "remote <link href=> in source", [srcDir, htmlFile]);
checkPattern(/@import\s+url\(["\x27]https?:/, "remote @import url() in source", [srcDir]);

// 2) Dynamic code.
checkPattern(/eval\s*\(/, "eval() in source", [srcDir]);
checkPattern(/new\s+Function\s*\(/, "new Function() in source", [srcDir]);

// 3) dangerouslySetInnerHTML (oxlint/Biome already covers; backstop).
checkPattern(/dangerouslySetInnerHTML/, "dangerouslySetInnerHTML in source", [srcDir]);

// 4) Direct console.* outside the logger.
checkPattern(
  /console\.(error|warn|log|info|debug|trace)\s*\(/,
  "direct console.* outside src/lib/logger.ts",
  [srcDir],
  (norm) => /(^|\/)lib\/logger\.ts$/.test(norm),
);

// 5) MVVM: pages must not import models (docs/architecture/06 §6.2).
// dependency-cruiser cannot parse TypeScript 7, so this check is the live gate.
const pagesDir = path.join(srcDir, "pages");
if (fs.existsSync(pagesDir) && fs.statSync(pagesDir).isDirectory()) {
  checkPattern(/[\x27"]@\/models\/|[\x27"](\.\.\/)+models\//, "pages must not import models", [pagesDir]);
}

console.log("dashboard source scan: OK");
'
