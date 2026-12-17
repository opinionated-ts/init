export const api = {
  errors: {
    invalidConfigurationFallback: "The supplied configuration could not be validated.",
    invalidConfiguration:
      "Project configuration is invalid: {details}. Correct these options and try again.",
    projectTypeUnavailable:
      'The "{projectType}" project type is not available yet. Select "package" or "web" to create a supported project.',
    unsupportedTool:
      'The "{tool}" tool is not supported with the "{runtime}" runtime and "{packageManager}" package manager. Select Bun as the runtime or package manager, or choose a compatible tool.',
    toolchainResolutionFailed:
      "The project toolchain could not be resolved. Check the runtime, package manager, and tool selections.",
    composition: {
      invalidDestination:
        'A generated resource uses an invalid path: "{resource}". Check the project resource definitions.',
      resourceConflict:
        'Generated resources conflict at "{resource}". Remove the duplicate contribution or define an explicit override.',
      overrideTargetMissing:
        'The resource override for "{resource}" has no existing resource to replace.',
      fragmentTargetMissing: 'The resource fragment for "{resource}" has no base file to extend.',
      fallback:
        'Project composition failed for "{resource}" ({code}). Check resource paths, duplicate files, and override or fragment targets.',
      unexpected:
        "Project resources could not be composed. Check the project resource definitions and try again.",
    },
    generationFailure:
      "Project generation failed. Check the destination and Git configuration, then try again.",
  },
} as const;
