---
description: "Architecture and commands for this generated TypeScript package."
folderDescription: "A TypeScript ESM library with source, tests, build output, and shared validation tooling."
trigger: "Consult when implementing, testing, building, or changing the public package API."
---

# Generated package

## Why

This file records the actual architecture and toolchain selected when this repository was generated.

## What

This repository is a TypeScript ESM package built with tsdown. Its public entry point is src/index.ts.

## Observable Behavior

- The package publishes the build output under dist/.
- The public module and type entry points are defined by package.json and tsdown.config.ts.
- Runtime target: bun 1.4.4.
- Package manager: bun 1.4.4.

## Constraints

- Keep consumer-facing exports intentional and update package.json and tsdown.config.ts together.
- Keep tests under tests/ and implementation under src/.
- Preserve strict TypeScript checking and the configured runtime/test-runner compatibility.
- Keep user-facing documentation in README.md and avoid committing generated dist/ output.

## Side Effects

- Changes to public exports may require updates to package.json, tsdown.config.ts, README.md, and package integration tests.
- Changes to scripts or validation must remain consistent with lefthook.yml and .github/workflows/.

## Additional Information

- Install dependencies with bun install.
- Run validation with bun run check.
- Apply safe lint and format fixes with bun run fix.
- Run tests with bun run tests.
- Build the package with bun run build.
- Formatter command: bun fmt --no-script --check.
- Linter command: bun lint --no-script --format=agent.
- Test command: bun test --reporter=dots.
