---
description: "Consumer-facing documentation structure and writing guidance."
folderDescription: "CLI usage, supported configuration, defaults, and generated-project behavior."
trigger: "Relevant when adding or updating consumer documentation."
---

# Documentation

- Keep guides concise and focused on how consumers install, configure, and use the CLI.
- Keep README as the adoption entry point and link it to `index.md`.
- Keep `index.md` as the navigation list for standalone guides.
- Document only configuration options and project types supported by the current CLI/schema.
- Keep the CLI documentation aligned with `src/cli/arguments.ts`, `src/config/schema.ts`, and the generated defaults.
- Explain that description and license remain CLI configuration values but are not wizard prompts.
- Do not document JSON configuration files or the removed `--config` / `-c` flags.
- Keep code examples executable and verify their flags against `bun dist/cli.mjs --help`.
