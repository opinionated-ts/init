import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectFileResource,
  ProjectResourceSet,
} from "@/project/resources";

import { ecosystemPackageCatalog, type EcosystemPackageName } from "@/ecosystem/catalog";

const starterFiles = {
  "@opinionated-ts/result": {
    path: "src/lib/result.ts",
    content: `export { error, isFailure, isSuccess, ok } from "@opinionated-ts/result";

export type { Failure, Result, Success } from "@opinionated-ts/result";
`,
  },
  "@opinionated-ts/error-factory": {
    path: "src/lib/errors.ts",
    content: `import { createError } from "@opinionated-ts/error-factory";

export const ValidationError = createError({
  name: "ValidationError",
  defaults: {
    message: "Validation failed.",
  },
  fixed: {
    code: "VALIDATION_ERROR",
  },
});
`,
  },
} satisfies Record<EcosystemPackageName, ProjectFileResource>;

/** Returns dependencies and starter files for selected ecosystem packages only. */
export function createEcosystemPackageResources(config: ProjectConfig): ProjectResourceSet {
  if (config.ecosystemPackages.length === 0) {
    return {};
  }

  const dependencies: ProjectDependencyResource[] = [];
  const files: ProjectFileResource[] = [];

  for (const packageName of config.ecosystemPackages) {
    dependencies.push({
      name: packageName,
      version: ecosystemPackageCatalog[packageName].version,
    });
    files.push(starterFiles[packageName]);
  }

  return { dependencies, files };
}
