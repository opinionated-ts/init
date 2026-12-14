import type { ProjectConfig } from "@/config";

import type { ResolvedPackageManager, ToolchainCommands } from "./types";

const formatterCommands = {
  bun: {
    fix: "bun fmt --no-script",
    check: "bun fmt --no-script --check",
  },
  oxfmt: {
    fix: "oxfmt --write",
    check: "oxfmt --check",
  },
} as const;

const linterCommands = {
  bun: {
    fix: "bun lint --no-script --fix",
    check: "bun lint --no-script",
  },
  oxlint: {
    fix: "oxlint --fix",
    check: "oxlint",
  },
} as const;

const testRunnerCommands = {
  bun: {
    run: "bun test",
    watch: "bun test --watch",
    coverage: "bun test --coverage",
  },
  vitest: {
    run: "vitest run",
    watch: "vitest",
    coverage: "vitest run --coverage",
  },
} as const;

export function resolveToolchainCommands(
  config: ProjectConfig,
  packageManager: ResolvedPackageManager,
): ToolchainCommands {
  const formatter =
    config.runtime.name === "bun"
      ? formatterCommands.bun
      : formatterCommands[config.tools.formatter];
  const linter =
    config.runtime.name === "bun" ? linterCommands.bun : linterCommands[config.tools.linter];
  const testRunner = testRunnerCommands[config.tools.testRunner];

  const typeCheck =
    config.features.typeCheck && (config.runtime.name === "bun" || config.tools.linter !== "oxlint")
      ? "bun check --no-script"
      : undefined;

  return {
    formatFix: formatter.fix,
    formatCheck: formatter.check,
    linterFix: linter.fix,
    linterCheck: linter.check,
    tests: testRunner.run,
    testsWatch: testRunner.watch,
    coverage: testRunner.coverage,
    audit: packageManager.commands.audit,
    auditFix: packageManager.commands.auditFix,
    ...(typeCheck ? { typeCheck } : {}),
  };
}
