import type { ProjectConfig } from "@/config";

import type { ResolvedPackageManager, ToolchainCommands } from "./types";

const formatterCommands = {
  bun: {
    fix: "bun fmt --no-script",
    check: "bun fmt --no-script --check",
  },
  oxfmt: {
    fix: "oxfmt --write",
    check: "oxfmt --list-different",
  },
} as const;

const linterCommands = {
  bun: {
    fix: "bun lint --no-script --fix --format=agent",
    check: "bun lint --no-script --format=agent",
  },
  oxlint: {
    fix: "oxlint --fix --format=agent",
    check: "oxlint --format=agent",
  },
} as const;

const testRunnerCommands = {
  bun: {
    run: "bun test --reporter=dots",
    watch: "bun test --watch --reporter=dots",
    coverage: "bun test --coverage --reporter=dots",
  },
  vitest: {
    run: "vitest run --reporter=dot",
    watch: "vitest --reporter=dot",
    coverage: "vitest run --coverage --reporter=dot",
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
