# CLI guide

[Documentation index](./index.md)

## Requirements

The CLI runs on Bun 1.4.0 or newer and requires Git. It generates Package and Web projects targeting either Bun or Node.js.

Run the interactive setup:

```sh
bun x @opinionated-ts/init
```

Display all available options:

```sh
bun x @opinionated-ts/init --help
```

## Interactive setup

The wizard collects the required project information in four steps:

1. **Project type:** choose Package or Web. Desktop is recognized but not yet available.
2. **Project name:** the required project name and output directory name.
3. **Runtime:** Bun or Node.js.
4. **Defaults and customization:** review the selected runtime's recommended package manager, formatter, linter, type checking, and test runner. Select only the settings to customize; leave the selection empty to accept every default.

Each selected setting receives its own follow-up prompt. The optional Opinionated TS package picker runs after all customizations and is the final prompt. Recommended compatible packages are preselected.

The wizard does not ask for a description or license. Supply either through CLI arguments when needed:

```sh
bun x @opinionated-ts/init --description "A reusable TypeScript package." --license MIT
```

The description is included in generated project metadata and README when provided. License defaults to `none`; `MIT` and `Apache-2.0` generate their respective LICENSE files.

## Execution modes

When `--name` is supplied, the wizard is skipped and the project is created from CLI arguments and schema defaults. This is suitable for scripts and automation:

```sh
bun x @opinionated-ts/init \
  --name my-package \
  --runtime node \
  --description "A reusable TypeScript package." \
  --license Apache-2.0 \
  --no-interactive
```

When the name is missing, the CLI prompts for it only when both stdin and stdout are attached to an interactive terminal or PTY. Otherwise it exits with an actionable error asking for `--name`. Use `--no-interactive` to disable prompting even in a terminal. `--interactive` is enabled by default.

The CLI validates options through the same configuration schema used by the programmatic API. It does not load configuration files; `--config` and `-c` are not supported.

## Arguments

| Argument                                  | Values / alias                | Description                                                                                             |
| ----------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| `--project-type`                          | `package`, `web`, `desktop`   | Project type. Package and Web are supported; Desktop returns an unavailable error.                      |
| `--name`                                  | `<name>`, `-n`                | Required project name.                                                                                  |
| `--description`                           | `<text>`                      | Optional description for generated metadata and README.                                                 |
| `--destination`                           | `<path>`, `-d`                | Existing parent directory for the generated project. Defaults to the current directory.                 |
| `--license`                               | `MIT`, `Apache-2.0`, `none`   | Project license. Defaults to `none`.                                                                    |
| `--runtime`                               | `bun`, `node`                 | Target runtime.                                                                                         |
| `--runtime-version`                       | `<version>`                   | Exact runtime version override.                                                                         |
| `--package-manager`                       | `bun`, `pnpm`                 | Package manager.                                                                                        |
| `--package-manager-version`               | `<version>`                   | Exact package-manager version override.                                                                 |
| `--formatter`                             | `bun`, `oxfmt`                | Formatter selection.                                                                                    |
| `--linter`                                | `bun`, `oxlint`               | Linter selection.                                                                                       |
| `--test-runner`                           | `bun`, `vitest`               | Test runner selection.                                                                                  |
| `--type-check`, `--no-type-check`         | Boolean                       | Enable or disable type checking.                                                                        |
| `--agent-guidance`, `--no-agent-guidance` | Boolean                       | Generate or omit the root AGENTS.md file; enabled by default.                                           |
| `--cspell`, `--no-cspell`                 | Boolean                       | Enable or disable spell checking.                                                                       |
| `--commitlint`, `--no-commitlint`         | Boolean                       | Enable or disable commit-message validation.                                                            |
| `--lefthook`, `--no-lefthook`             | Boolean                       | Enable or disable Git hooks.                                                                            |
| `--github-release`, `--no-github-release` | Boolean                       | Enable or disable GitHub Releases.                                                                      |
| `--npm-publish`, `--no-npm-publish`       | Boolean                       | Enable or disable npm publishing.                                                                       |
| `--pre-push`                              | `tests`, `coverage`           | Validation to run before pushing.                                                                       |
| `--ecosystem-packages`                    | Comma-separated package names | Opinionated TS packages to include, for example `@opinionated-ts/result,@opinionated-ts/error-factory`. |
| `--interactive`, `--no-interactive`       | Boolean                       | Allow or disable prompts when required arguments are missing. Defaults to interactive.                  |
| `--help`                                  |                               | Display help.                                                                                           |
| `--version`                               |                               | Display the installed CLI version.                                                                      |

Positive and negative boolean forms are explicit. For example, pass `--no-cspell` to disable CSpell or `--npm-publish` to enable npm publishing.

## Defaults

Omitted settings are resolved centrally by the shared configuration schema.

| Setting         | Bun runtime | Node.js runtime |
| --------------- | ----------- | --------------- |
| Runtime version | `1.4.4`     | `26.13.0`       |
| Package manager | Bun `1.4.4` | Bun `1.4.4`     |
| Formatter       | Bun         | Oxfmt           |
| Linter          | Bun         | Oxlint          |
| Test runner     | Bun         | Vitest          |
| Type checking   | Enabled     | Enabled         |

Bun is the recommended package manager for both runtimes. pnpm remains selectable through the wizard, CLI arguments, or programmatic API.

Additional defaults for both runtimes:

- License: `none`.
- Agent guidance (root AGENTS.md), CSpell, Commitlint, and Lefthook: enabled.
- GitHub Releases: enabled.
- npm publishing: disabled.
- Pre-push validation: tests.

The wizard initially selects compatible recommended Opinionated TS packages in its final package picker. In argument-only execution, the package list remains empty unless `--ecosystem-packages` is supplied.

Bun projects use `bun fmt`, `bun lint`, and Bun's type checker with shared Oxfmt/Oxlint-compatible configuration files. Node.js projects invoke Oxfmt and Oxlint directly when selected and include the corresponding development dependencies.

## Web projects

Validation commands use compact, agent-oriented output: Bun Test uses `--reporter=dots`, Vitest uses `--reporter=dot`, Bun lint and Oxlint use `--format=agent`, and Oxfmt uses `--list-different` to list only files that need formatting.

Web projects are Vite + Preact single-page applications using `wouter-preact`. The generated starter includes a home route, a catch-all application 404, a responsive header/navigation layout, CSS Modules, semantic CSS tokens, Lightning CSS, and Stylelint.

The application follows the operating-system color scheme through native CSS `color-scheme`, `light-dark()`, and semantic tokens; it does not add a persisted theme selector. The starter includes a skip link, route-aware document titles and focus, reduced-motion support, and semantic navigation. It identifies itself as an Opinionated TS web template and generates a root `AGENTS.md` describing the actual stack, scripts, routes, and styling conventions. Pass `--no-agent-guidance` to omit that file.

Web projects retain runtime-specific test defaults: Bun Test for Bun and Vitest for Node.js. The package-manager, formatter, linter, test runner, and shared quality features remain independently configurable. GitHub Releases are enabled and npm publishing is disabled by default, matching Package projects.

The generated `public/_redirects` file provides a Netlify-style SPA fallback. Other static hosts may require an equivalent rewrite of unknown paths to `/index.html`; an application 404 route does not guarantee that the host returns an HTTP 404 status.

## Generated project

The CLI creates a local project under the selected destination, initializes Git on the `main` branch, creates an initial Conventional Commit, and adds the `v0.0.0` tag. It does not install dependencies or create a remote repository. After generation, run the install command printed by the CLI.

## Related guides

**Other guides:**

- [Bun CLI documentation](https://bun.sh/docs/cli)
