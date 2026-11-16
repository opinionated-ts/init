export const generationMessages = {
  invalidDestination: "Choose a valid destination whose parent directory exists.",
  destinationNotEmpty: (destination: string) =>
    `The destination "${destination}" is not empty. Choose a new or empty directory.`,
  destinationChanged: (destination: string) =>
    `The destination "${destination}" changed during generation. No existing files were overwritten.`,
  invalidProjectPlan: "The project plan is incomplete or contains unsupported package metadata.",
  invalidFilePath: (filePath: string) =>
    `The generated file path "${filePath}" is invalid or reserved.`,
  conflictingFilePath: (filePath: string) =>
    `The generated file path "${filePath}" conflicts with another planned file.`,
  fileWriteFailed: (filePath: string) => `Could not write the generated file "${filePath}".`,
  gitInitializationFailed: (destination: string) =>
    `Could not initialize Git in "${destination}". Verify Git is installed and configure user.name and user.email.`,
  publishFailed: (destination: string) =>
    `Could not safely publish the generated project to "${destination}". No pre-existing files were overwritten; inspect the destination before retrying.`,
  unexpectedFailure: (destination: string) =>
    `Project generation failed unexpectedly for "${destination}".`,
} as const;
