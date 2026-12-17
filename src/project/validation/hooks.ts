import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectFileResource,
  ProjectResourceSet,
} from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

const lefthookVersion = "^2.1.17";

interface AdditionalPreCommitCommand {
  name: string;
  command: string;
  glob: string;
}

function createLefthookConfig(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
  additionalPreCommit: readonly AdditionalPreCommitCommand[],
): string {
  const { exec, run } = toolchain.packageManager.commands;
  const lines = [
    "pre-commit:",
    "  parallel: false",
    "  commands:",
    "    lint:",
    `      run: ${toolchain.commands.linterFix} {staged_files}`,
    '      glob: "*.{ts,tsx,js,jsx}"',
    "      stage_fixed: true",
    "    format:",
    `      run: ${toolchain.commands.formatFix} {staged_files}`,
    '      glob: "*.{js,jsx,ts,tsx,json,css,md,yml}"',
    "      stage_fixed: true",
  ];

  for (const command of additionalPreCommit) {
    lines.push(
      `    ${command.name}:`,
      `      run: ${command.command}`,
      `      glob: "${command.glob}"`,
      "      stage_fixed: true",
    );
  }

  if (config.features.cspell) {
    lines.push(
      "    spellcheck:",
      `      run: ${exec} cspell lint {staged_files}`,
      '      glob: "*.{js,jsx,ts,tsx,json,css,md,mdx,yml,yaml,html,svg}"',
    );
  }

  if (config.features.commitlint) {
    lines.push(
      "",
      "commit-msg:",
      "  commands:",
      "    commitlint:",
      `      run: ${exec} commitlint --edit {1}`,
    );
  }

  lines.push("", "pre-push:", "  parallel: true", "  commands:");
  lines.push(
    "    tests:",
    `      run: ${run} ${config.validation.prePush}`,
    "    audit:",
    `      run: ${run} audit`,
  );

  if (toolchain.capabilities.typeCheck.enabled) {
    const typeCheckScript =
      toolchain.capabilities.typeCheck.provider === "linter" ? "linter:check" : "type:check";

    lines.push("    type-check:", `      run: ${run} ${typeCheckScript}`);
  }

  return `${lines.join("\n")}\n`;
}

/** Returns the local Git hooks and Lefthook dependency when enabled. */
export function createLefthookResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
  additionalPreCommit: readonly AdditionalPreCommitCommand[] = [],
): ProjectResourceSet {
  if (!config.features.lefthook) {
    return {};
  }

  const files: ProjectFileResource[] = [
    {
      path: "lefthook.yml",
      content: createLefthookConfig(config, toolchain, additionalPreCommit),
    },
  ];
  const devDependencies: ProjectDependencyResource[] = [
    {
      name: "lefthook",
      version: lefthookVersion,
    },
  ];

  return { files, devDependencies };
}
