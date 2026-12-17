---
description: "User configuration contract and normalization."
folderDescription: "Shared configuration schema, validation, defaults, and normalized project options."
trigger: "Relevant when changing config-file support, configuration types, defaults, or validation."
---

# Configuration contract

- Keep one configuration contract for CLI arguments, wizard answers, and the programmatic API.
- Treat external input as untrusted; validate before generation.
- Derive TypeScript types from the runtime schema where practical.
- Apply recommended defaults to omitted properties and preserve explicit user choices.
- Reject unsupported values and incompatible combinations with actionable errors.

# Project types

- Recognize `package`, `web`, and `desktop` as project types.
- `package` creates reusable packages and libraries; `web` is a Preact scaffold; `desktop` combines Preact and Electron.
- Implement `package` and `web`; return an actionable not-yet-available error for `desktop` before generation.
- Keep `supportedProjectTypes` limited to types with working generators; use it for wizard options while `projectTypes` retains recognized CLI/schema values.

# Project options

- Support package and web projects with Bun or Node.js; Bun is the recommended runtime default.
- Treat runtime and package manager as independent configuration options; validate their compatibility.
- Recommend Bun as package manager for both runtimes; keep pnpm independently selectable.
- Keep exact runtime and package-manager versions configurable through CLI arguments and the programmatic API; write them to engines and packageManager in generated package.json.
- Require a project name; allow an optional description and support MIT, Apache-2.0, or no license. Default license to none.
- Treat project.destination as the existing parent directory; generation creates a project-name directory inside it.
- Allow formatter, linter, and test runner overrides independently.
- Make every supported option configurable through CLI arguments and the programmatic API, including combinations omitted from the wizard.
- Enable agent guidance, CSpell, Commitlint, and Lefthook by default with independent opt-outs.
- Expose agent-guidance generation through --agent-guidance and --no-agent-guidance in the CLI and programmatic API.
- Treat release.github and release.npm as independent features. Default GitHub Releases to enabled and npm publishing to disabled for both runtimes.
- Include Semantic Release only when at least one release target is enabled; disabling both removes all release support.
- Make every optional generated feature configurable through CLI arguments and the programmatic API.
- Allow pre-push validation to select tests or coverage.
- Generate shared TypeScript Oxfmt/Oxlint-compatible configs for Bun and Node.js; keep them dependency-free so Bun can consume them without installing OX packages.
- Do not use @opinionated-ts/config in version 1.

# Boundaries

- Keep the schema and normalized configuration independent of Citty, Clack, and filesystem writes.
- Keep schema validation and normalized defaults independent of Citty, Clack, and filesystem writes; do not load configuration files.
- Do not encode terminal presentation or generated file contents in the schema.
- Pass normalized options to `project/`; do not resolve runtime commands or generate files here.
