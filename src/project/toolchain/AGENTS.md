---
description: "Shared runtime and toolchain resolution for generated projects."
folderDescription: "Bun and Node.js defaults, supported tool overrides, command mappings, and runtime-specific generated files."
trigger: "Relevant when changing runtime defaults, tool support, compatibility, commands, or runtime-specific files."
---

# Runtime support

- Keep Bun and Node.js implementations separate under `bun/` and `node/`.
- Recommend Bun as package manager for both runtimes; keep pnpm independently selectable.
- Default Bun runtime projects to Bun formatting, linting, and tests.
- Default Node.js runtime projects to Oxfmt, Oxlint, and Vitest.
- Resolve runtime and package manager independently from normalized configuration, validate supported combinations, and preserve the runtime-specific defaults.
- Resolve exact runtime and package-manager versions from normalized configuration and write them to package.json engines and packageManager.
- Resolve formatter, linter, and test runner independently; CLI configuration can select supported mixed combinations.
- For Bun runtime projects, run `bun fmt` and `bun lint` even when their shared OX-compatible configs are selected.
- For Node.js runtime projects, invoke Oxfmt and Oxlint directly when those tools are selected.
- Generate one shared `oxfmt.config.ts` and `oxlint.config.ts` for both runtimes; Bun reads the same files using its OX-compatible native tools.
- Keep shared OX config files as dependency-free TypeScript object exports so Bun can type-check the project without resolving uninstalled OX packages.
- Add Oxfmt/Oxlint packages only when Node.js runs those executables; do not install Ox packages solely for Bun's native commands.
- Apply these shared runtime defaults to every project type.

# Type checking

- Use Bun's native type checker through `bun check --no-script` for Bun runtime projects.
- Enable Oxlint `options.typeAware` and `options.typeCheck` for Node.js projects when Oxlint is selected and type validation is enabled.
- Add `oxlint-tsgolint` only for Node.js Oxlint type-aware checks.
- Avoid duplicate type checking when Oxlint includes type diagnostics.

# Audit

- Use `bun audit` and `bun audit fix` for Bun projects.
- Resolve Node.js audit commands from the configured package manager.

# Boundaries

- Own runtime defaults, tool compatibility, executable mappings, and runtime-specific file fragments.
- Pass resolved capabilities and commands to `../validation/`.
- Do not generate aggregate package scripts, hooks, or GitHub Actions here.
- Do not place project-type-specific behavior in runtime implementations.
