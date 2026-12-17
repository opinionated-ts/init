---
description: "Maintainer scripts for release preparation and repository automation."
folderDescription: "Small scripts invoked by project maintenance and release workflows."
trigger: "Relevant when changing scripts used by repository automation or release preparation."
---

# Generated examples

- `generate-examples.ts` creates one default snapshot for every supported project type/runtime combination using the same normalized defaults and recommended ecosystem packages as the wizard.
- Keep the matrix sourced from `supportedProjectTypes` and `runtimeNames` so newly implemented project types are included automatically.
- Format generated snapshots with the repository-installed Oxfmt from each example directory so its generated OX-compatible config is applied without installing dependencies or requiring a newer generated runtime.
- Remove generated repositories’ nested `.git` directories before replacing checked-in examples; preserve existing snapshots if generation of an individual replacement fails.
- Run this script from the repository root through `bun run examples:generate`; Semantic Release runs it during `prepare` before `@semantic-release/git` commits `examples/**/*`.

# Release version

- Keep the repository release version out of `package.json`; Semantic Release is the source of truth.
- Keep maintainer-script messages in `i18n/` resources.
- `set-cli-version.ts` writes the validated next Semantic Release version to `src/cli/version.ts`.
- Run the version script before building release artifacts so the CLI bundle contains the actual release version.
