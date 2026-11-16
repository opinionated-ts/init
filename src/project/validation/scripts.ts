import type { ProjectConfig } from "@/config";
import type { ProjectResourceSet, ProjectScriptResource } from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

/** Returns package scripts resolved from the selected toolchain and enabled features. */
export function createValidationScripts(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  const run = toolchain.packageManager.commands.run;
  const scripts: ProjectScriptResource[] = [
    { name: "format:fix", command: toolchain.commands.formatFix },
    { name: "format:check", command: toolchain.commands.formatCheck },
    { name: "linter:fix", command: toolchain.commands.linterFix },
    { name: "linter:check", command: toolchain.commands.linterCheck },
    { name: "tests", command: toolchain.commands.tests },
    { name: "tests:watch", command: toolchain.commands.testsWatch },
    { name: "coverage", command: toolchain.commands.coverage },
    { name: "audit", command: toolchain.commands.audit },
    { name: "audit:fix", command: toolchain.commands.auditFix },
  ];
  const checks = ["format:check", "linter:check"];

  if (config.features.cspell) {
    scripts.push({ name: "cspell:check", command: "cspell lint ." });
    checks.push("cspell:check");
  }

  if (toolchain.commands.typeCheck !== undefined) {
    scripts.push({ name: "type:check", command: toolchain.commands.typeCheck });
    checks.push("type:check");
  }

  checks.push("tests", "audit");
  scripts.push(
    {
      name: "check",
      command: checks.map((script) => `${run} ${script}`).join(" && "),
    },
    {
      name: "fix",
      command: [`${run} linter:fix`, `${run} format:fix`].join(" && "),
    },
  );

  if (config.features.release.github || config.features.release.npm) {
    scripts.push({ name: "release", command: "semantic-release" });
  }

  return { scripts };
}
