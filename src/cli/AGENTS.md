---
description: "Terminal interface and command-line adapter architecture."
folderDescription: "Citty command parsing, Clack wizard prompts, and terminal feedback."
trigger: "Relevant when changing command parsing, interactive prompts, CLI output, or terminal flow."
---

# Responsibilities

- Parse Citty arguments and route complete CLI configurations or missing values to the interactive wizard.
- Use Citty for command definitions, argument parsing, command routing, help, and version handling.
- Read the CLI version from `version.ts`; Semantic Release updates this module through the release script before building.
- Use Clack for interactive prompts and terminal feedback; keep parsing separate from terminal interaction.
- Call the shared project-creation API; do not implement configuration resolution or file generation here.
- Keep terminal input and presentation independent from the programmatic API.
- Consume localized content from `i18n/`; do not own locale catalogs here.

# Version 1 interaction

- Offer `package`, `web`, and `desktop` in the project-type prompt.
- Implement only `package` in version 1; selecting `web` or `desktop` displays a localized not-yet-available message and stops.
- Collect only values and customization choices that are not supplied through CLI arguments; description and license remain CLI-configurable and are not wizard prompts.
- Default the runtime selection to Bun; Node.js uses pnpm as its default package manager.
- Offer MIT, Apache-2.0, or no license, with no license as the default.
- Preselect recommended options; Enter accepts the current selection.
- Recommend GitHub Releases as enabled and npm publishing as disabled for both runtimes.
- Expose supported runtime and package-manager versions, tools, features, validation settings, license, description, and ecosystem packages through Citty arguments.
- Do not install generated project dependencies; display the relevant install command after creation.

# Configuration mapping

- Map Citty arguments into the shared configuration contract in `arguments.ts`.
- Use comma-separated values for `--ecosystem-packages`.
- Let `config/` own schema validation and default normalization; do not duplicate them in the CLI.
- Do not support configuration-file loading.
