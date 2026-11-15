export const cli = {
  welcome: {
    title: "Create a new project",
    message: "Generate an Opinionated TS project in a local directory.",
  },
  prompts: {
    projectType: {
      message: "What kind of project do you want to create?",
      options: {
        package: "Package",
      },
    },
    runtime: {
      message: "Which runtime should the project use?",
      options: {
        bun: "Bun",
        node: "Node.js",
      },
    },
    packageName: {
      message: "What is the package name?",
      placeholder: "my-package",
    },
    packageDescription: {
      message: "How would you describe the package?",
      placeholder: "A short description of the package",
    },
    license: {
      message: "Which license should the package use?",
      options: {
        mit: "MIT",
        apache: "Apache License 2.0",
        none: "No license",
      },
    },
    tools: {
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
      testRunner: {
        message: "Which test runner should the project use?",
        options: {
          bun: "Bun",
          vitest: "Vitest",
        },
      },
    },
    ecosystemPackages: {
      message: "Which Opinionated TS packages should be included?",
      hint: "Select any packages to add to the generated project.",
    },
    features: {
      typeCheck: {
        message: "Enable type checking?",
      },
      cspell: {
        message: "Enable spell checking with CSpell?",
      },
      commitlint: {
        message: "Validate commit messages with Commitlint?",
      },
      lefthook: {
        message: "Install Git hooks with Lefthook?",
      },
      releaseGithub: {
        message: "Create GitHub Releases?",
      },
      releaseNpm: {
        message: "Publish the package to npm?",
      },
    },
    prePush: {
      message: "Which validation should run before each push?",
      options: {
        tests: "Run tests",
        coverage: "Run tests with coverage",
      },
    },
  },
  help: {
    description: "Create a local project from the Opinionated TS foundations.",
    options: {
      help: "Display help information.",
      version: "Display the installed version.",
      config: "Load project options from a JSON file without opening the wizard.",
    },
    examplesTitle: "Examples",
    examples: {
      interactive: "Start the interactive project wizard.",
      config: "Create a project from a JSON configuration file.",
    },
  },
  errors: {
    unknownArgument: "The supplied argument is not supported.",
    missingConfigPath: "Provide a path to a JSON configuration file.",
    configFileNotFound: "The configuration file could not be found.",
    configFileReadFailed: "The configuration file could not be read.",
  },
  results: {
    installDependencies: "Install the project dependencies to get started.",
    createdAt: "Project created at",
  },
} as const;
