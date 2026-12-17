import { z } from "zod";

import { ecosystemPackageNames, isEcosystemPackageCompatible } from "@/ecosystem/catalog";

const exactVersionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const packageNamePattern = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

export const projectTypes = ["package", "web", "desktop"] as const;
export const supportedProjectTypes = ["package", "web"] as const;

export const runtimeNames = ["bun", "node"] as const;
export const packageManagerNames = ["bun", "pnpm"] as const;
export const formatterNames = ["bun", "oxfmt"] as const;
export const linterNames = ["bun", "oxlint"] as const;
export const testRunnerNames = ["bun", "vitest"] as const;
export const licenseNames = ["MIT", "Apache-2.0", "none"] as const;
export const prePushOptions = ["tests", "coverage"] as const;

const runtimeNameSchema = z.enum(runtimeNames);
const packageManagerNameSchema = z.enum(packageManagerNames);
const exactVersionSchema = z.string().regex(exactVersionPattern);
const licenseSchema = z.enum(licenseNames);

const runtimeVersions = {
  bun: "1.4.4",
  node: "26.13.0",
} satisfies Record<z.infer<typeof runtimeNameSchema>, string>;

const packageManagerVersions = {
  bun: runtimeVersions.bun,
  pnpm: "12.19.0",
} satisfies Record<z.infer<typeof packageManagerNameSchema>, string>;

const defaultPackageManagers = {
  bun: "bun",
  node: "bun",
} satisfies Record<z.infer<typeof runtimeNameSchema>, z.infer<typeof packageManagerNameSchema>>;

const defaultTools = {
  bun: {
    formatter: "bun",
    linter: "bun",
    testRunner: "bun",
  },
  node: {
    formatter: "oxfmt",
    linter: "oxlint",
    testRunner: "vitest",
  },
} as const;

const supportedPackageManagers = {
  bun: ["bun", "pnpm"],
  node: ["bun", "pnpm"],
} as const satisfies Record<
  z.infer<typeof runtimeNameSchema>,
  readonly z.infer<typeof packageManagerNameSchema>[]
>;

const projectSchema = z
  .object({
    type: z.enum(projectTypes).default("package"),
    name: z.string().trim().min(1).max(214).regex(packageNamePattern),
    description: z.string().trim().min(1).optional(),
    destination: z.string().trim().min(1).default("."),
    license: licenseSchema.default("none"),
  })
  .strict();

const runtimeSchema = z
  .object({
    name: runtimeNameSchema.optional(),
    version: exactVersionSchema.optional(),
  })
  .strict()
  .optional();

const packageManagerSchema = z
  .object({
    name: packageManagerNameSchema.optional(),
    version: exactVersionSchema.optional(),
  })
  .strict()
  .optional();

const toolsSchema = z
  .object({
    formatter: z.enum(["bun", "oxfmt"]).optional(),
    linter: z.enum(["bun", "oxlint"]).optional(),
    testRunner: z.enum(["bun", "vitest"]).optional(),
  })
  .strict()
  .optional();

const featuresSchema = z
  .object({
    typeCheck: z.boolean().optional(),
    agentGuidance: z.boolean().optional(),
    cspell: z.boolean().optional(),
    commitlint: z.boolean().optional(),
    lefthook: z.boolean().optional(),
    release: z
      .object({
        github: z.boolean().optional(),
        npm: z.boolean().optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .optional();

const validationSchema = z
  .object({
    prePush: z.enum(["tests", "coverage"]).optional(),
  })
  .strict()
  .optional();

const ecosystemPackagesSchema = z
  .array(z.enum(ecosystemPackageNames))
  .refine((packages) => new Set(packages).size === packages.length)
  .optional();

export const projectConfigSchema = z
  .object({
    project: projectSchema,
    runtime: runtimeSchema,
    packageManager: packageManagerSchema,
    tools: toolsSchema,
    features: featuresSchema,
    validation: validationSchema,
    ecosystemPackages: ecosystemPackagesSchema,
  })
  .strict()
  .superRefine((config, context) => {
    const runtimeName = config.runtime?.name ?? "bun";
    const packageManagerName = config.packageManager?.name;

    if (
      packageManagerName !== undefined &&
      !supportedPackageManagers[runtimeName].includes(packageManagerName)
    ) {
      context.addIssue({
        code: "custom",
        path: ["packageManager", "name"],
        message: "The selected package manager is not supported by this runtime.",
      });
    }

    const runtimeVersion = config.runtime?.version ?? runtimeVersions[runtimeName];

    for (const [index, packageName] of (config.ecosystemPackages ?? []).entries()) {
      if (!isEcosystemPackageCompatible(packageName, runtimeName, runtimeVersion)) {
        context.addIssue({
          code: "custom",
          path: ["ecosystemPackages", index],
          message: "The selected ecosystem package is not compatible with this runtime version.",
        });
      }
    }
  })
  .transform((config) => {
    const runtimeName = config.runtime?.name ?? "bun";
    const packageManagerName = config.packageManager?.name ?? defaultPackageManagers[runtimeName];

    return {
      project: config.project,
      runtime: {
        name: runtimeName,
        version: config.runtime?.version ?? runtimeVersions[runtimeName],
      },
      packageManager: {
        name: packageManagerName,
        version: config.packageManager?.version ?? packageManagerVersions[packageManagerName],
      },
      tools: {
        formatter: config.tools?.formatter ?? defaultTools[runtimeName].formatter,
        linter: config.tools?.linter ?? defaultTools[runtimeName].linter,
        testRunner: config.tools?.testRunner ?? defaultTools[runtimeName].testRunner,
      },
      features: {
        typeCheck: config.features?.typeCheck ?? true,
        agentGuidance: config.features?.agentGuidance ?? true,
        cspell: config.features?.cspell ?? true,
        commitlint: config.features?.commitlint ?? true,
        lefthook: config.features?.lefthook ?? true,
        release: {
          github: config.features?.release?.github ?? true,
          npm: config.features?.release?.npm ?? false,
        },
      },
      validation: {
        prePush: config.validation?.prePush ?? "tests",
      },
      ecosystemPackages: config.ecosystemPackages ?? [],
    };
  });

export type ProjectType = (typeof projectTypes)[number];
export type ProjectConfigInput = z.input<typeof projectConfigSchema>;
export type ProjectConfig = z.output<typeof projectConfigSchema>;
