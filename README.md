# Opinionated TS Init

Generate a self-contained TypeScript package repository with the Opinionated TS development foundation.

The CLI supports Bun and Node.js projects, a reusable programmatic API, configurable tooling, and optional Opinionated TS packages. Version 1 generates package projects locally; it does not install dependencies or create remote repositories.

## Requirements

- Bun 1.4.0 or newer to run the CLI.
- Git available on your system.

## Get started

Start the interactive setup:

```sh
bun x @opinionated-ts/init
```

Create a project directly without prompts:

```sh
bun x @opinionated-ts/init --name my-package --runtime bun --no-interactive
```

The project is created at `<destination>/<name>`. The default destination is the current directory.

See the [documentation index](./docs/index.md) for the [CLI guide](./docs/cli.md) and complete argument reference. Browse the [generated Bun and Node.js examples](./examples/README.md) to inspect the default project output.
