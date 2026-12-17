export const cli = {
  welcome: {
    title: "Create a new Opinionated TS project",
    message: "Generate a local repository from reusable project foundations.",
  },
  prompts: {
    projectType: {
      message: "Step 1 of 4 — What kind of project do you want to create?",
      options: {
        package: {
          label: "Package",
          hint: "Reusable packages and libraries.",
        },
        web: {
          label: "Web",
          hint: "Vite and Preact web applications.",
        },
      },
    },
    packageName: {
      message: "Step 2 of 4 — What is the project name?",
      placeholder: "my-project",
      required: "A project name is required.",
    },
    runtime: {
      message: "Step 3 of 4 — Which runtime should the project use?",
      options: {
        bun: "Bun",
        node: "Node.js",
      },
    },
    defaults: {
      title: (runtime: string) => `Recommended defaults for ${runtime}`,
      packageManager: "Package manager",
      formatter: "Formatter",
      linter: "Linter",
      typeCheck: "Type checking",
      testRunner: "Test runner",
      agentGuidance: "Generated AGENTS.md",
      enabled: "enabled",
      disabled: "disabled",
    },
    customization: {
      message:
        "Step 4 of 4 — Which settings would you like to customize? Leave empty to use all defaults.",
      options: {
        packageManager: {
          label: "Package manager",
          hint: "Choose Bun or pnpm.",
        },
        formatter: {
          label: "Formatter",
          hint: "Choose the formatter for generated files.",
        },
        linter: {
          label: "Linter",
          hint: "Choose the linter for source files.",
        },
        typeCheck: {
          label: "Type checking",
          hint: "Enable or disable the type-check script.",
        },
        testRunner: {
          label: "Test runner",
          hint: "Choose the test runner for the project.",
        },
        agentGuidance: {
          label: "Project agent guidance",
          hint: "Generate a root AGENTS.md with the project's stack, scripts, and architecture.",
        },
      },
    },
    tools: {
      packageManager: {
        message: "Which package manager should the project use?",
        options: {
          bun: "Bun",
          pnpm: "pnpm",
        },
      },
      formatter: {
        message: "Which formatter should the project use?",
        options: {
          bun: "Bun",
          oxfmt: "Oxfmt",
        },
      },
      linter: {
        message: "Which linter should the project use?",
        options: {
          bun: "Bun",
          oxlint: "Oxlint",
        },
      },
      typeCheck: {
        message: "Enable type checking for this project?",
      },
      testRunner: {
        message: "Which test runner should the project use?",
        options: {
          bun: "Bun",
          vitest: "Vitest",
        },
      },
      agentGuidance: {
        message: "Generate a root AGENTS.md for this project?",
      },
    },
    ecosystemPackages: {
      message: "Which Opinionated TS packages should be included?",
      hint: "Recommended packages are preselected. Press Enter to accept.",
      recommended: "recommended",
    },
  },
  help: {
    description: "Create a local project from the Opinionated TS foundations.",
    options: {
      help: "Display help information.",
      version: "Display the installed version.",
      projectType: "Project type to generate.",
      name: "Required project name.",
      description: "Optional project description included in generated metadata and README.",
      destination: "Existing parent directory for the generated project.",
      license: "Project license; defaults to none.",
      runtime: "Runtime to use.",
      runtimeVersion: "Exact runtime version.",
      packageManager: "Package manager to use.",
      packageManagerVersion: "Exact package manager version.",
      formatter: "Formatter to configure.",
      linter: "Linter to configure.",
      testRunner: "Test runner to configure.",
      typeCheck: "Enable type checking.",
      noTypeCheck: "Disable type checking.",
      agentGuidance: "Generate a root AGENTS.md with project-specific guidance.",
      noAgentGuidance: "Do not generate a root AGENTS.md.",
      cspell: "Enable spell checking.",
      noCspell: "Disable spell checking.",
      commitlint: "Enable commit-message validation.",
      noCommitlint: "Disable commit-message validation.",
      lefthook: "Enable Git hooks.",
      noLefthook: "Disable Git hooks.",
      githubRelease: "Enable GitHub Releases.",
      noGithubRelease: "Disable GitHub Releases.",
      npmPublish: "Enable npm publishing.",
      noNpmPublish: "Disable npm publishing.",
      prePush: "Validation to run before pushing.",
      ecosystemPackages: "Comma-separated Opinionated TS packages to include.",
      interactive: "Allow interactive prompts when required arguments are missing.",
      noInteractive: "Fail instead of prompting when required arguments are missing.",
    },
    examplesTitle: "Examples",
    examples: {
      interactive: "Start the interactive project wizard.",
    },
  },
  errors: {
    unknownArgument: "The supplied argument is not supported.",
    unknownEcosystemPackage: (name: string) =>
      `The package "${name}" is not available in the Opinionated TS catalog.`,
    missingProjectName:
      "Project name is required. Provide it with --name <name> or run in an interactive terminal.",
    projectTypeUnavailable:
      'The "{projectType}" project type is not available yet. Choose Package or Web to continue.',
    creationFailed: "Project creation failed.",
  },
  results: {
    installDependencies: "Install the project dependencies to get started.",
    createdAt: "Project created at",
    installCommand: "Run this command to install dependencies:",
    completed: "Project created successfully.",
    notAvailable: "This project type is not yet available.",
  },
} as const;
