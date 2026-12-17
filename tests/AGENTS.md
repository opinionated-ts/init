---
description: "Automated test coverage for the CLI, public API, and generated projects."
folderDescription: "Unit, integration, and distribution-level validation of the repository generator."
trigger: "Relevant when adding or changing tests."
---

# Test coverage

- Keep focused behavior tests close to their unit or module boundaries.
- Use `tests/distribution.test.ts` and built CLI subprocess tests for consumer-facing executable behavior.
- Cover argument-only and non-interactive CLI execution without requiring a terminal.
- Use the injectable terminal capability in CLI tests for partial-interaction behavior and prompt ordering.
- Verify generated package metadata, runtime scripts, shared Ox config files, runtime-specific dependencies, and conditional AGENTS.md output.
- Verify Bun Test dots and Vitest dot reporters plus agent-oriented lint and formatter commands.
- Create generated projects in temporary directories and clean them in `finally` blocks.
- Do not install generated-project dependencies or access the network in tests.
- Exclude checked-in generated projects under `examples/` from the root Vitest suite; validate those snapshots with their own runtime-specific tooling.
