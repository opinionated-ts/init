---
description: "Product scope and boundaries of the repository-generation package."
folderDescription: "Standalone package for creating local repositories from composable Opinionated TS project resources."
trigger: "Relevant to product scope, supported project types, generated-project ownership, and package boundaries."
---

# Product scope

- `@opinionated-ts/init` is an independent repository-creation CLI with a reusable programmatic API.
- Keep it focused on creating repositories; the future general Opinionated TS CLI may reuse its API alongside other capabilities.
- Keep generated projects self-contained and independent of this package after creation.

# Project types

- `package`: reusable packages and libraries.
- `web`: a Preact web scaffold.
- `desktop`: a Preact application with Electron.

# Version 1

- Implement generation for `package` only.
- Offer only implemented project types in the wizard. Version 1 offers `package`; the CLI still recognizes `web` and `desktop` so it can return an explicit unavailable error for them.
- Compose output from selected files and fragments; never copy complete template repositories.

# Generated examples

- Keep `examples/` as committed snapshots generated from the current `supportedProjectTypes` and `runtimeNames` matrix.
- Regenerate snapshots with `bun run examples:generate`; Semantic Release runs this after building and commits changed snapshots with `@semantic-release/git`.
- Do not add examples for unavailable project types or edit generated example contents manually.

# Boundaries

- Generate files in a local destination, initialize Git on main, create one Conventional Commit, and add the v0.0.0 tag.
- Do not install dependencies or create remote repositories, configure remotes, or push.
- Keep remote repository creation out of version 1; a future feature may use the authenticated gh CLI.
- Keep generated dependencies and configuration owned by the generated project.
