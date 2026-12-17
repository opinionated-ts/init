---
description: "Web-specific project generation and resource boundaries."
folderDescription: "Vite, Preact, CSS tooling, and web application files added on top of the shared project foundation."
trigger: "Relevant when implementing or modifying generated web projects."
---

# Web project

- Add only files, dependencies, scripts, and configuration specific to web applications.
- Reuse the shared runtime, package-manager, validation, release, and resource-composition foundations.
- Preserve selected runtime, package manager, formatter, linter, test runner, releases, licenses, ecosystem packages, and validation features from normalized configuration.
- Keep Vite and browser application files in focused resource modules.
- Keep generated projects independent of `@opinionated-ts/init`.
- Generate a web-specific root `AGENTS.md` by default; honor the shared `agentGuidance` feature opt-out.
- Follow the operating-system color scheme with native CSS `color-scheme`, `light-dark()`, and semantic tokens; do not generate a persisted theme selector.
