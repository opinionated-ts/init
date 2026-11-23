---
description: "Maintainer scripts for release preparation and repository automation."
folderDescription: "Small scripts invoked by project maintenance and release workflows."
trigger: "Relevant when changing scripts used by repository automation or release preparation."
---

# Release version

- Keep the repository release version out of `package.json`; Semantic Release is the source of truth.
- Keep maintainer-script messages in `i18n/` resources.
- `set-cli-version.ts` writes the validated next Semantic Release version to `src/cli/version.ts`.
- Run the version script before building release artifacts so the CLI bundle contains the actual release version.
