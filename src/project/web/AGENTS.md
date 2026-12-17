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
- Do not generate an application `AGENTS.md` unless the product requirements explicitly request one.
