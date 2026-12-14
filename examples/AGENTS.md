---
description: "Checked-in generated project examples."
folderDescription: "Default generated snapshots for every currently supported project type and runtime."
trigger: "Relevant when changing checked-in examples or their generation workflow."
---

# Generated snapshots

- Treat every project directory as generated output; do not edit its files manually.
- Regenerate all supported project-type/runtime combinations with `bun run examples:generate` from the repository root.
- Keep the matrix driven by `supportedProjectTypes` and `runtimeNames`; do not add snapshots for unavailable project types.
- Remove each generated project's nested `.git` directory before checking the snapshot into this repository.
