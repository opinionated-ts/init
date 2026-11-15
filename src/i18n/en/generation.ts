export const generation = {
  status: {
    validating: "Checking the destination...",
    creatingFiles: "Creating project files...",
    initializingGit: "Initializing Git...",
    creatingCommit: "Creating the initial commit...",
    creatingTag: "Creating the initial version tag...",
    completed: "Project created successfully.",
  },
  errors: {
    destinationExists: "The destination already exists and is not empty.",
    destinationUnavailable: "The destination cannot be accessed.",
    invalidPath: "A generated file path is invalid or resolves outside the destination directory.",
    conflictingFiles: "Generated files conflict at the destination path.",
    createDirectory: "Could not create a project directory.",
    writeFile: "Could not write a generated file.",
    initializeGit: "Could not initialize the local Git repository.",
    createCommit: "Could not create the initial Git commit.",
    createTag: "Could not create the initial version tag.",
    invalidProjectPlan: "The project plan is incomplete or contains unsupported package metadata.",
  },
} as const;

/** Detailed generation errors reuse the shared English catalog and add context. */
export const generationMessages = {
  invalidDestination: `${generation.errors.destinationUnavailable} Choose a valid destination whose parent directory exists.`,
  destinationNotEmpty: (destination: string) =>
    `${generation.errors.destinationExists} Choose a different destination: "${destination}".`,
  destinationChanged: (destination: string) =>
    `${generation.errors.destinationUnavailable} "${destination}" changed during generation. No existing files were overwritten.`,
  invalidProjectPlan: generation.errors.invalidProjectPlan,
  invalidFilePath: (filePath: string) => `${generation.errors.invalidPath} "${filePath}".`,
  conflictingFilePath: (filePath: string) => `${generation.errors.conflictingFiles} "${filePath}".`,
  fileWriteFailed: (filePath: string) => `${generation.errors.writeFile} "${filePath}".`,
  gitInitializationFailed: (destination: string) =>
    `${generation.errors.initializeGit} in "${destination}". Verify Git is installed and configure user.name and user.email.`,
  publishFailed: (destination: string) =>
    `${generation.errors.destinationUnavailable} "${destination}". No pre-existing files were overwritten; inspect the destination before retrying.`,
  unexpectedFailure: (destination: string) =>
    `Project generation failed unexpectedly for "${destination}".`,
} as const;
