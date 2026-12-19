# Meowth

Local Go daemon/CLI (`daemon/cmd/meowthd`, Go + SQLite) and Vite/React/Basalt dashboard (`apps/dashboard`, `packages/shared`) for installed AI agents.
Docs: [README](README.md) · [Overview](docs/01-project-overview.md) · [Docs Index](docs/README.md) · [Local Services](docs/02-agent-workflow.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Dev: `https://meowth.dev.hexly.ai` (`./daemon/meowthd serve` `:7040`, `bun run dashboard:dev` `:37040`); reuse listeners ([guide](docs/02-agent-workflow.md)).
- Embedded assets: `37040` is live Vite HMR while `7040` serves the last embedded build; run `bun run daemon:build` before `bun run test:l2:embed`.
- Static & coverage gates: `bun run daemon:g1`, `bun run dashboard:g1`, `bun run daemon:cover:check`, `bun run dashboard:cover:check`, `bun run check:l1:ts-four-metrics`.
- Integration & E2E: `bun run test:l2` + `bun run test:l2:embed` (L3 fake), `bun run dashboard:e2e` (L4), `bun run scan:d1`; `*:real` scripts hit live providers.

## Invariants

- Agents inherit user permissions and can call paid models or act externally; daemon tokens grant full access—never log or fixture tokens.
- Preserve running dev listeners and `~/.meowth` user state; never rerun `init` or inject `MEOWTH_TEST`, `MEOWTH_TEST_HOME`, or fake backends.
- Keep Go (`daemon/`) outside the Bun workspace; preserve `apps/dashboard` Model/ViewModel boundaries (`@nocoo/basalt`) and manifest/asset sync.
- Preserve coverage floors in `scripts/check-*-coverage.sh` with no new baseline exemptions; historical test runs are not evidence of a current pass.
- Retain fake-backend test guards and path-isolation checks (`daemon/internal/home`, `daemon/internal/store`); verify ownership before deleting any test home.
- Use numbered design docs with subdirectory indexes (`docs/README.md`); long-task plans list code refs and quality-slot plans without effort estimates.
- Docs edits or routine pushes never authorize real agent jobs, minting tokens, mutating user state, or releasing/deploying; never use autofix in checks.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)); local daemon/service only with no CD workflow.

- `L2 Runtime`: `N/A` (not a Worker); `P1 Package`: `N/A` (private, unpublished); `test:l2:real` and `dashboard:e2e:real`: `manual` (opt-in live providers).
- `B1 Build`: includes Windows `amd64`/`arm64` cross-compile checks; `L3` and `L4` reuse `B1` `darwin/arm64` daemon artifact.
- `L1 Unit`: Go gates 80% per-pkg statements (`cmd/`, `store/gen` exempt); TS gates 80% per-file and merged lines/functions via Bun LCOV (`View .tsx`/shells/barrels exempt; Bun 1.5 `lcov.info` lacks `BRF/BRH` and `statements`).
- Known toolchain gaps: `openapi-typescript@7.13.0` and `dependency-cruiser@18.9.1` require TypeScript 5.x (pre-existing gap under TS 7; `scripts/check-dashboard-source.sh` is the live MVVM import gate).
- Pre-push gap (`planned`): `.githooks/pre-push` validates the working tree rather than pushed-ref OIDs.

## Resources & Isolation

| Lane | Endpoint / State | Boundary |
| --- | --- | --- |
| Dev | `https://meowth.dev.hexly.ai` (`7040` daemon, `37040` Vite), `~/.meowth` | Daily user config/tokens/sessions; preserve listeners, never inject test env |
| Tests (L3/L4) | `47040`/`47041` (UI), `17040`/`17041` (embed), unique `MEOWTH_TEST_HOME` | Requires `MEOWTH_TEST=1` + `meowth-test.db` (`_test_marker`); fake backends only |
| Real smoke | Temp loopback ports + disposable test home (`test:l2:real`, `dashboard:e2e:real`) | `manual` opt-in; reaches live external agents; never run as routine PR gate |
