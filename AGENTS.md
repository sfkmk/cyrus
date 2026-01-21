# AGENTS.md

This file provides coding-agent guidance for the Cyrus monorepo. It compiles repo-specific rules, build/test commands, and code style expectations.

## Project Vision & Direction (WIP)
- This fork evolves Cyrus from repo-tied, code-only automation into a general-purpose Linear agent.
- The orchestrator (Cyrus) remains the sole user-facing agent, delegating to specialized subagents.
- Subagents are modular, each with its own system prompt, MCP/tooling, and domain focus (research, smart home, etc.).
- Expect significant refactors to decouple legacy repo-specific assumptions and past architecture.
- Migration target: move from Claude Code foundations to OpenCode for multi-model/provider flexibility.
- Favor designs that enable dynamic subagent registration, routing, and tool isolation.

## Source of Truth
- Follow the guidance in `CLAUDE.md` and `packages/CLAUDE.md`.
- Do not remove relevant existing code comments.
- Do not add meta-commentary comments in code.
- Keep `--print` on any `claude` exec commands so they remain non-interactive.

## Repo Layout
- Monorepo using pnpm workspaces, TypeScript, and Vitest.
- Top-level apps live in `apps/*` and shared packages in `packages/*`.
- Primary CLI lives in `apps/cli`; edge worker in `packages/edge-worker`.

## Install & Setup
- Install dependencies: `pnpm install`.
- pnpm version pinned in `package.json` (currently `pnpm@10.13.1`).
- `jq` is required for `packages/claude-parser`.

## Build Commands
- All packages (excluding Electron): `pnpm build`.
- Monorepo dev (watch): `pnpm dev`.
- Type check all packages: `pnpm typecheck`.
- App builds:
  - `apps/cli`: `pnpm build` (run from `apps/cli`).
  - `apps/f1`: `pnpm build` (run from `apps/f1`).
  - `apps/electron`: `pnpm build:all` (run from `apps/electron`).

## Lint & Format (Biome)
- Lint: `pnpm lint` (runs `biome check`).
- Format: `pnpm format` (runs `biome check --write --unsafe`).
- Biome config: `biome.json`.
- Lint-staged runs Biome on staged `*.{js,jsx,ts,tsx,json}`.

## Test Commands
- All tests: `pnpm test`.
- Packages only: `pnpm test:packages`.
- Packages run-once: `pnpm test:packages:run`.
- Apps only: `pnpm test:apps`.

### Single Test (Vitest)
- From a package/app directory: `pnpm test -- path/to/file.test.ts`.
- Run a single test by name: `pnpm test -- -t "test name"`.
- Run a single file once: `pnpm test:run -- path/to/file.test.ts`.
- Use package-local scripts; most packages define `test`, `test:run`, `test:watch`.

## F1 Test Drive Protocol
- F1 test drives live in `apps/f1/test-drives/`.
- If undertaking major work, use the F1 test drive protocol during testing/validation.

## Code Style & Conventions
### Language & Modules
- Use TypeScript and ESM modules; repository `package.json` sets `type: module`.
- Keep `strict` TypeScript settings in mind (`tsconfig.base.json`).
- Avoid `any` unless necessary; Biome allows `noExplicitAny` but prefer typed alternatives.

### Formatting
- Use Biome for formatting; do not manually reformat beyond Biome.
- Prefer double quotes in TS/JS (matches existing files).
- Keep imports sorted logically (built-ins, external, internal).

### Imports & Paths
- Use explicit Node builtins: `import path from "node:path"`.
- Prefer relative imports within a package unless alias is established.
- Aliases: edge-worker defines `@` and `@test` in `packages/edge-worker`.

### Naming
- Use `camelCase` for variables/functions, `PascalCase` for classes/types.
- Use `UPPER_SNAKE_CASE` for constants that are truly constant.
- File names are generally `kebab-case` or `snake_case`; follow existing patterns.

### Types & APIs
- Favor explicit return types for exported functions and public APIs.
- Avoid non-null assertions unless unavoidable (Biome allows them, but still prefer guards).
- Use `zod` schemas where already present for runtime validation.

### Error Handling
- Prefer early returns and explicit error messages.
- Preserve error context by wrapping or annotating errors; avoid silently swallowing.
- Use `try/catch` for async I/O boundaries and log meaningful context.

### Tests
- Vitest is used across packages; configs live in each package.
- Tests use `globals: true` in Vitest config (no need to import `describe/it`).
- Coverage uses `v8` provider; do not break coverage config.
- For prompt assembly tests in `packages/edge-worker/test/prompt-assembly*.test.ts`:
  - Assert the entire prompt, never use `.toContain()`.
  - Use `.expectUserPrompt()`, `.expectSystemPrompt()`, `.expectComponents()`, `.expectPromptType()`.
  - Always call `.verify()`.

## Changelog Expectations
- For user-facing changes, update `CHANGELOG.md` under `## [Unreleased]`.
- For internal-only changes, update `CHANGELOG.internal.md`.
- Keep changelog entries user-impact focused and include PR links when available.

## Git & Workflow Notes
- Do not amend commits unless explicitly requested.
- Avoid destructive git commands.
- Do not remove relevant code comments.

## Useful Paths
- CLI entry: `apps/cli/src/app.ts`.
- Edge worker: `packages/edge-worker/src/EdgeWorker.ts`.
- Claude runner: `packages/claude-runner/src/ClaudeRunner.ts`.
- Core session logic: `packages/core/src/session/`.

## Additional References
- SDK analysis: inspect `node_modules` for SDK structure after `pnpm install`.
- For GitHub source links, replace `github.com` with `uuithub.com` when needed.
- Gemini CLI testing: install `@google/gemini-cli@0.17.0` globally.
- Use guidance and best practices on agent interactions inside linear, see the md files in `lineardocs/`.
