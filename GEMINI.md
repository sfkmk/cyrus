# Cyrus Project Context

## Project Overview

**Cyrus** is an AI agent that integrates **Linear** with **Claude Code**. It is designed to automate software engineering tasks by monitoring Linear issues, creating isolated Git worktrees, and orchestrating Claude Code sessions to resolve them.

*   **Primary Goal:** Automate Linear issue resolution using Claude Code.
*   **Architecture:** TypeScript Monorepo using `pnpm`.
*   **Key Components:**
    *   **Cyrus CLI (`apps/cli`):** The main production agent/CLI tool.
    *   **F1 Framework (`apps/f1`):** A comprehensive testing framework and server that simulates the Cyrus environment (Linear + Agent) locally without external dependencies.
    *   **Packages (`packages/*`):** Shared libraries like `core`, `claude-runner`, `edge-worker`, etc.

## Building and Running

The project uses `pnpm` for dependency management and script execution.

### Prerequisites
*   Node.js
*   pnpm (`npm install -g pnpm`)

### Common Commands (Root)

*   **Install Dependencies:**
    ```bash
    pnpm install
    ```

*   **Build All:**
    ```bash
    pnpm build
    ```

*   **Run Tests:**
    ```bash
    pnpm test
    ```
    *   Test specific package: `pnpm --filter './packages/core' test`

*   **Linting & Formatting:**
    ```bash
    pnpm lint    # Check for issues (Biome)
    pnpm format  # Fix issues (Biome)
    ```

### Running the Apps

#### Cyrus CLI (`apps/cli`)
This is the main application.
*   **Build:** `cd apps/cli && pnpm build`
*   **Run:** `node dist/src/app.js` or via `cyrus` command if linked.
*   **Dev:** `pnpm dev` (watch mode)

#### F1 Testing Framework (`apps/f1`)
Use this for local simulation and testing of the agent logic.
*   **Start Server:**
    ```bash
    cd apps/f1
    pnpm run server
    ```
*   **Run CLI Commands:**
    ```bash
    cd apps/f1
    ./f1 ping
    ./f1 create-issue ...
    ```

## Development Conventions

*   **Monorepo Structure:** All code is organized in `apps/` and `packages/`. Respect the boundaries and dependency graph (see `pnpm-workspace.yaml`).
*   **Strict Typing:** The project enforces strict TypeScript rules. Avoid `any` types (explicitly mentioned in F1 docs).
*   **Code Style:**
    *   **Linter/Formatter:** **Biome** is the single source of truth for formatting and linting. Always run `pnpm format` before committing.
    *   **Configuration:** See `biome.json` in the root.
*   **Testing:**
    *   **Framework:** **Vitest**.
    *   **Scope:** Tests should be co-located or in `test/` directories within each package.
*   **Git Hooks:** Husky is configured to run checks on commit.
*   **Documentation:**
    *   Project-wide docs in `docs/`.
    *   Developer guides often found in `CLAUDE.md` files within directories.

## Key Directories

*   `/apps/cli`: Main Cyrus application source.
*   `/apps/f1`: Local testing environment and CLI.
*   `/packages`: Shared libraries.
*   `/docs`: End-user and setup documentation.
