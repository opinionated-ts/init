---
description: "Terminal interface and command-line adapter architecture."
folderDescription: "Citty command parsing, Clack wizard prompts, and terminal feedback."
trigger: "Relevant when changing command parsing, interactive prompts, CLI output, or terminal flow."
---

# Responsibilities

- Use Citty for argument definitions, parsing, help, version, and command routing.
- Use Clack only for missing required input, setup customization, and terminal feedback.
- Map CLI input through `arguments.ts` into the shared project-creation API.
- Keep defaults and validation in `config/`; keep generation outside the CLI.
- Read the CLI version from `version.ts`; Semantic Release updates it before building.
- Consume localized content from `i18n/`; do not own locale catalogs here.

# Execution modes

- Treat input as interactive only when both stdin and stdout are TTY/PTY streams.
- Disable prompts when `--no-interactive` is set, even when a TTY is available.
- Skip the wizard when the required project name is supplied through CLI arguments.
- When the project name is missing and prompting is unavailable or disabled, return an actionable `--name` error without invoking Clack prompts.
- Preserve every supplied CLI option when prompting for missing values.

# Four-step wizard

- Ask for a supported project type, project name, and runtime in that order; skip type or runtime prompts when already supplied through CLI arguments.
- Only offer project types listed in `supportedProjectTypes`; keep recognized but unavailable types out of the wizard.
- Do not ask for description or license. Preserve CLI values; omitted description stays absent and license defaults to none.
- Display package-manager, formatter, linter, type-check, and test-runner defaults from normalized schema output.
- Start the customization multi-select empty. Prompt only for selected settings and do not repeat values already supplied through CLI arguments.
- Keep the optional Opinionated TS package picker as the final prompt, after all customization follow-ups; preserve runtime compatibility filtering and preselect recommended packages.
- Do not add a review or confirmation step.

# Configuration mapping

- Expose every supported configuration setting through Citty arguments, including agent-guidance generation.
- Offer agent-guidance generation as a wizard customization, enabled by default.
- Use comma-separated values for `--ecosystem-packages`.
- Let the shared configuration schema resolve omitted optional values and reject invalid combinations.
- Do not support configuration-file loading.
- Do not install generated project dependencies; display the relevant install command after creation.
