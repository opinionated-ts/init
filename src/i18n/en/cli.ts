export const cli = {
  welcome: {
    title: "Create a new Opinionated TS project",
    message: "Generate a local repository from reusable project foundations.",
  },
  prompts: {
    projectType: {
      message: "What kind of project do you want to create?",
      options: {
        package: {
          label: "Package",
          hint: "Reusable packages and libraries.",
        },
        web: {
          label: "Web",
          hint: "A Preact web scaffold.",
        },
        desktop: {
          label: "Desktop",
          hint: "A Preact application with Electron.",
        },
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
      required: "A package name is required.",
    },
    packageDescription: {
      message: "How would you describe the package?",
      placeholder: "A short description of the package",
      required: "A package description is required.",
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
      name: "Required project or package name.",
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
    missingProjectName:
      "Project name is required. Provide it with --name <name> or run in an interactive terminal.",
    projectTypeUnavailable:
      'The "{projectType}" project type is not available yet. Choose Package to continue.',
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
