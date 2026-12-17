import { error, ok, type Result } from "@opinionated-ts/result";
import { ZodError } from "zod";

import type { ProjectResourceBundles } from "@/project/resources";

import { normalizeProjectConfig, type ProjectConfigInput } from "@/config";
import { generateProject, type GeneratedProject, ProjectGenerationError } from "@/generation";
import { api } from "@/i18n/en/api";
import {
  composeProject,
  ProjectCompositionError,
  ProjectCompositionErrorCode,
} from "@/project/compose";
import { createPackageResources } from "@/project/package";
import { resolveProjectToolchain, ProjectToolchainError } from "@/project/toolchain";
import { createToolchainResources } from "@/project/toolchain/resources";
import { createLefthookResources } from "@/project/validation/hooks";
import { createValidationResources } from "@/project/validation/resources";
import { createValidationScripts } from "@/project/validation/scripts";
import { createValidationWorkflowResources } from "@/project/validation/workflows";
import { createWebResources } from "@/project/web";

/** Stable error codes returned by the project creation API. */
export const ProjectCreationErrorCode = {
  InvalidConfiguration: "invalid-configuration",
  ProjectTypeUnavailable: "project-type-unavailable",
  UnsupportedTool: "unsupported-tool",
  ToolchainResolutionFailed: "toolchain-resolution-failed",
  CompositionFailed: "composition-failed",
  GenerationFailed: "generation-failed",
} as const;

/** Error codes supported by {@link ProjectCreationError}. */
export type ProjectCreationErrorCode =
  (typeof ProjectCreationErrorCode)[keyof typeof ProjectCreationErrorCode];

/** Actionable failure returned by {@link createProject}. */
export class ProjectCreationError extends Error {
  constructor(
    readonly code: ProjectCreationErrorCode,
    message: string,
    cause?: unknown,
  ) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ProjectCreationError";
  }
}

/** Normalized details returned after a project has been created successfully. */
export type ProjectCreationResult = GeneratedProject;

function formatMessage(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replaceAll(`{${key}}`, value),
    template,
  );
}

const compositionMessages = {
  [ProjectCompositionErrorCode.InvalidDestination]: api.errors.composition.invalidDestination,
  [ProjectCompositionErrorCode.ResourceConflict]: api.errors.composition.resourceConflict,
  [ProjectCompositionErrorCode.OverrideTargetMissing]: api.errors.composition.overrideTargetMissing,
  [ProjectCompositionErrorCode.FragmentTargetMissing]: api.errors.composition.fragmentTargetMissing,
} satisfies Record<ProjectCompositionError["code"], string>;

/**
 * Creates a local project without invoking the CLI or requiring terminal interaction.
 *
 * Configuration is validated and normalized using the same contract as the CLI.
 * `package` and `web` projects are supported; `desktop` returns an explicit
 * unavailable result. Successful creation initializes local Git but does not
 * install dependencies or create a remote repository.
 *
 * @param input - Project configuration. Omitted options receive the shared defaults.
 * @returns The created project details, or an actionable project-creation error.
 *
 * @example
 * const result = await createProject({
 *   project: {
 *     type: "package",
 *     name: "my-package",
 *     description: "A reusable TypeScript package.",
 *     destination: ".",
 *   },
 * });
 *
 * if (result.ok) {
 *   console.log(result.value.installCommand);
 * } else {
 *   console.error(result.error.message);
 * }
 */
export async function createProject(
  input: ProjectConfigInput,
): Promise<Result<ProjectCreationResult, ProjectCreationError>> {
  let config: ReturnType<typeof normalizeProjectConfig>;

  try {
    config = normalizeProjectConfig(input);
  } catch (cause) {
    const details =
      cause instanceof ZodError
        ? cause.issues
            .map((issue) => {
              const path = issue.path.map(String).join(".");
              return path.length === 0 ? issue.message : `${path}: ${issue.message}`;
            })
            .join("; ")
        : api.errors.invalidConfigurationFallback;

    return error(
      new ProjectCreationError(
        ProjectCreationErrorCode.InvalidConfiguration,
        formatMessage(api.errors.invalidConfiguration, { details }),
        cause,
      ),
    );
  }

  if (config.project.type !== "package" && config.project.type !== "web") {
    return error(
      new ProjectCreationError(
        ProjectCreationErrorCode.ProjectTypeUnavailable,
        formatMessage(api.errors.projectTypeUnavailable, {
          projectType: config.project.type,
        }),
      ),
    );
  }

  let toolchain: ReturnType<typeof resolveProjectToolchain>;

  try {
    toolchain = resolveProjectToolchain(config);
  } catch (cause) {
    if (cause instanceof ProjectToolchainError) {
      return error(
        new ProjectCreationError(
          ProjectCreationErrorCode.UnsupportedTool,
          formatMessage(api.errors.unsupportedTool, {
            tool: cause.tool,
            runtime: cause.runtime,
            packageManager: cause.packageManager,
          }),
          cause,
        ),
      );
    }

    return error(
      new ProjectCreationError(
        ProjectCreationErrorCode.ToolchainResolutionFailed,
        api.errors.toolchainResolutionFailed,
        cause,
      ),
    );
  }

  let plan: ReturnType<typeof composeProject>;

  try {
    const validation = createValidationResources(config);
    const webProject = config.project.type === "web";
    const hooks = createLefthookResources(
      config,
      toolchain,
      webProject
        ? [{ name: "stylelint", command: "stylelint --fix {staged_files}", glob: "*.css" }]
        : [],
    );
    const scripts = createValidationScripts(
      config,
      toolchain,
      webProject ? { checks: ["stylelint:check"], fixes: ["stylelint:fix"] } : undefined,
    );
    const workflows = createValidationWorkflowResources(
      config,
      toolchain,
      webProject
        ? [
            {
              name: "stylelint",
              command: `${toolchain.packageManager.commands.run} stylelint:check`,
            },
          ]
        : [],
    );

    const bundles: ProjectResourceBundles = {
      shared: {
        files: [...(validation.files ?? []), ...(hooks.files ?? [])],
        devDependencies: [...(validation.devDependencies ?? []), ...(hooks.devDependencies ?? [])],
        scripts: scripts.scripts,
        workflows: workflows.workflows,
      },
      runtime: createToolchainResources(config, toolchain),
      projectType:
        config.project.type === "package"
          ? createPackageResources(config, toolchain)
          : createWebResources(config, toolchain),
    };

    plan = composeProject(config, bundles);
  } catch (cause) {
    const message =
      cause instanceof ProjectCompositionError
        ? formatMessage(compositionMessages[cause.code], {
            code: cause.code,
            resource: cause.resource,
          })
        : api.errors.composition.unexpected;

    return error(
      new ProjectCreationError(ProjectCreationErrorCode.CompositionFailed, message, cause),
    );
  }

  const generation = await generateProject(plan, config.project.destination);

  if (!generation.ok) {
    const cause = generation.error;

    return error(
      new ProjectCreationError(
        ProjectCreationErrorCode.GenerationFailed,
        cause instanceof ProjectGenerationError ? cause.message : api.errors.generationFailure,
        cause,
      ),
    );
  }

  return ok(generation.value);
}
