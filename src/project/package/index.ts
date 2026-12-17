import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectResourceSet,
  ProjectScriptResource,
} from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

import { createEcosystemPackageResources } from "./ecosystem";
import { createPackageAgentGuidance } from "./guidance";
import { createPackageFiles } from "./resources";

const tsdownVersion = "^0.23.1";
const typescriptVersion = "^7.0.2";
const bunTypesVersion = "^1.4.2";
const nodeTypesVersion = "^26.6.4";

/** Returns the package manifest and files layered over shared project resources. */
export function createPackageResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  const typeDependency =
    config.runtime.name === "bun"
      ? { name: "@types/bun", version: bunTypesVersion }
      : { name: "@types/node", version: nodeTypesVersion };

  const devDependencies: ProjectDependencyResource[] = [
    { name: "tsdown", version: tsdownVersion },
    { name: "typescript", version: typescriptVersion },
    typeDependency,
  ];

  const ecosystemResources = createEcosystemPackageResources(config);
  const run = toolchain.packageManager.commands.run;
  const scripts: ProjectScriptResource[] = [
    { name: "build", command: "tsdown" },
    { name: "dev", command: "tsdown --watch" },
    {
      name: "start",
      command: `${run} build && ${config.runtime.name} ./dist/index.mjs`,
    },
  ];

  return {
    manifest: {
      name: config.project.name,
      version: "0.0.0",
      description: config.project.description,
      type: "module",
      main: "./dist/index.mjs",
      module: "./dist/index.mjs",
      types: "./dist/index.d.mts",
      exports: {
        ".": "./dist/index.mjs",
        "./package.json": "./package.json",
      },
      files: ["dist", "docs", "README.md", "LICENSE"],
      ...(config.project.license === "none" ? {} : { license: config.project.license }),
      engines: {
        [config.runtime.name]: config.runtime.version,
      },
      packageManager: `${config.packageManager.name}@${config.packageManager.version}`,
    },
    files: [
      ...createPackageFiles(config),
      createPackageAgentGuidance(config, toolchain),
      ...(ecosystemResources.files ?? []),
    ],
    dependencies: ecosystemResources.dependencies,
    devDependencies,
    scripts,
  };
}
