import type { ProjectConfig } from "@/config";

import type { ProjectToolchain } from "./types";

import { resolveBunRuntime } from "./bun";
import { resolveToolchainCommands } from "./commands";
import { resolveNodeRuntime } from "./node";
import { resolvePackageManager } from "./package-manager";

export const ProjectToolchainErrorCode = {
  UnsupportedTool: "unsupported-tool",
} as const;

export type ProjectToolchainErrorCode =
  (typeof ProjectToolchainErrorCode)[keyof typeof ProjectToolchainErrorCode];

export class ProjectToolchainError extends Error {
  constructor(
    readonly code: ProjectToolchainErrorCode,
    readonly runtime: ProjectConfig["runtime"]["name"],
    readonly packageManager: ProjectConfig["packageManager"]["name"],
    readonly tool: keyof ProjectConfig["tools"],
  ) {
    super("The selected tool is not available with this runtime and package manager.");
    this.name = "ProjectToolchainError";
  }
}

function validateToolCompatibility(config: ProjectConfig): void {
  if (config.runtime.name === "bun" || config.packageManager.name === "bun") {
    return;
  }

  const unsupportedTool =
    config.tools.formatter === "bun"
      ? "formatter"
      : config.tools.linter === "bun"
        ? "linter"
        : config.tools.testRunner === "bun"
          ? "testRunner"
          : undefined;

  if (unsupportedTool === undefined) {
    return;
  }

  throw new ProjectToolchainError(
    ProjectToolchainErrorCode.UnsupportedTool,
    config.runtime.name,
    config.packageManager.name,
    unsupportedTool,
  );
}

/**
 * Resolves normalized runtime, package-manager, tool, and validation capabilities.
 * Runtime and package manager versions come directly from the normalized config
 * so generated package metadata and CI use the same exact values.
 */
export function resolveProjectToolchain(config: ProjectConfig): ProjectToolchain {
  validateToolCompatibility(config);

  const runtime =
    config.runtime.name === "bun" ? resolveBunRuntime(config) : resolveNodeRuntime(config);
  const packageManager = resolvePackageManager(config);
  const commands = resolveToolchainCommands(config, packageManager);
  const typeCheckEnabled = config.features.typeCheck;
  const typeCheckProvidedByLinter =
    typeCheckEnabled && config.runtime.name === "node" && config.tools.linter === "oxlint";

  return {
    runtime,
    packageManager,
    tools: config.tools,
    commands,
    capabilities: {
      typeCheck: {
        enabled: typeCheckEnabled,
        provider: !typeCheckEnabled
          ? "disabled"
          : typeCheckProvidedByLinter
            ? "linter"
            : "standalone",
      },
    },
    toolOptions:
      config.runtime.name === "node" && config.tools.linter === "oxlint"
        ? {
            oxlint: {
              typeAware: typeCheckEnabled,
              typeCheck: typeCheckEnabled,
            },
          }
        : {},
  };
}

export type { ProjectToolchain } from "./types";
