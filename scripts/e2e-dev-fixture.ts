#!/usr/bin/env tsx
/**
 * L3 dev-fixture launcher.
 *
 * Boots a throw-away meowthd:
 *   1. tmp MEOWTH_HOME under os.tmpdir()
 *   2. `meowthd init` (path A) → first stdout line is the
 *      mwt_... root token
 *   3. Write token to a deterministic temp file the Playwright
 *      spec reads (path printed once on stdout for the user)
 *   4. `meowthd serve --listen-addr 127.0.0.1:47041` → blocks until
 *      SIGINT / SIGTERM. The serve process additionally sets
 *      `MEOWTH_BACKEND_FACTORY=fake` so /v1/agents reports all
 *      five backends as installed and exec on any of them replays
 *      the testbackend fixtures. This lets the dev L3 project
 *      cover Chat (task #22) without depending on real CLI
 *      binaries; the existing auth/setup specs are unaffected
 *      since they never hit the agent exec endpoints.
 *
 * On shutdown the token file and the tmp MEOWTH_HOME are removed.
 * The token NEVER lands in the repo; it lives only in OS temp.
 *
 * docs/architecture/08 §3.4.1 dashboardDevFixture. Reused by
 * Playwright via playwright.config.ts → webServer.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildMeowthd } from './lib/build-meowthd';

const TOKEN_FILE = join(tmpdir(), 'meowth-e2e-dev-token');
const HOME_MARKER = join(tmpdir(), 'meowth-e2e-dev-home-path');

function log(msg: string): void {
  process.stdout.write(`[e2e-dev-fixture] ${msg}\n`);
}

function cleanupTokenFile(): void {
  if (existsSync(TOKEN_FILE)) {
    try {
      unlinkSync(TOKEN_FILE);
    } catch {
      // best effort
    }
  }
  if (existsSync(HOME_MARKER)) {
    try {
      unlinkSync(HOME_MARKER);
    } catch {
      // best effort
    }
  }
}

// Always start from a clean slate so a stale token file from a
// crashed previous run can never be picked up as "valid".
cleanupTokenFile();

const home = mkdtempSync(join(tmpdir(), 'meowth-e2e-home-'));
// Write a non-secret marker pointing at the throw-away home so
// the Playwright globalTeardown can rmSync it even if SIGKILL
// prevented this script's handlers from running.
writeFileSync(HOME_MARKER, home, { encoding: 'utf8', mode: 0o600 });

function cleanup(): void {
  cleanupTokenFile();
  try {
    rmSync(home, { recursive: true, force: true });
  } catch {
    // best effort
  }
}

process.on('exit', cleanup);
process.on('SIGINT', () => {
  if (serveRef.current !== undefined) serveRef.current.kill('SIGTERM');
  cleanup();
  process.exit(130);
});
process.on('SIGTERM', () => {
  if (serveRef.current !== undefined) serveRef.current.kill('SIGTERM');
  cleanup();
  process.exit(143);
});
process.on('SIGHUP', () => {
  if (serveRef.current !== undefined) serveRef.current.kill('SIGTERM');
  cleanup();
  process.exit(129);
});

const serveRef: { current?: ReturnType<typeof spawn> } = {};

// Build meowthd once and exec it directly so a SIGTERM from
// Playwright reaches the actual daemon rather than a `go run`
// wrapper (which leaks orphan procs on macOS).
const meowthdBinary = buildMeowthd('meowthd-e2e-dev');

// Step 1: mint a root token via `meowthd init` (path A).
const initResult = spawnSync(meowthdBinary, ['init'], {
  env: { ...process.env, MEOWTH_TEST_HOME: home, MEOWTH_TEST: '1' },
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
});
if (initResult.status !== 0) {
  log(`init failed with status ${initResult.status}`);
  cleanup();
  process.exit(1);
}
// First stdout line of `meowthd init` (path A) is the root token.
// We do NOT log the token itself; only the path Playwright should
// read.
const firstLine = (initResult.stdout ?? '').split('\n', 2)[0]?.trim() ?? '';
if (!firstLine.startsWith('mwt_')) {
  log('init stdout did not start with mwt_ — refusing to write token file');
  cleanup();
  process.exit(1);
}
writeFileSync(TOKEN_FILE, firstLine, { encoding: 'utf8', mode: 0o600 });
log(`token written to ${TOKEN_FILE} (file mode 0o600)`);

// Step 2: serve. webServer waits for port 47041 to accept.
const serve = spawn(meowthdBinary, ['serve', '--listen-addr', '127.0.0.1:47041'], {
  env: {
    ...process.env,
    MEOWTH_TEST_HOME: home,
    MEOWTH_TEST: '1',
    // task #22: enable the testbackend factory so dev L3 specs can
    // exercise /v1/agents/{type}/exec without depending on real
    // CLI binaries. `init` above intentionally does NOT carry this
    // env because the factory is only consumed by serve.
    MEOWTH_BACKEND_FACTORY: 'fake',
  },
  stdio: ['ignore', 'inherit', 'inherit'],
});
serveRef.current = serve;

serve.on('exit', (code, signal) => {
  log(`meowthd serve exited code=${code} signal=${signal}`);
  cleanup();
  process.exit(code ?? 0);
});
