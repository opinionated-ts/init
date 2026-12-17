import type { ProjectConfig } from "@/config";
import type { ProjectResourceSet } from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

import { createReleaseWorkflowResource } from "./releases";

interface AdditionalValidationCheck {
  name: string;
  command: string;
}

function createValidationScript(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
  additionalChecks: readonly AdditionalValidationCheck[],
): string {
  const { exec, run } = toolchain.packageManager.commands;
  const checks = [
    "start_check format " + toolchain.commands.formatCheck,
    "start_check lint " + toolchain.commands.linterCheck,
  ];

  if (config.features.cspell) {
    checks.push("start_check spelling " + exec + " cspell lint .");
  }

  if (
    toolchain.capabilities.typeCheck.provider === "standalone" &&
    toolchain.commands.typeCheck !== undefined
  ) {
    checks.push("start_check type " + toolchain.commands.typeCheck);
  }

  if (config.features.commitlint) {
    checks.push(
      "start_check commitlint " +
        exec +
        ' commitlint --from="$BASE_SHA" --to="$HEAD_SHA" --verbose',
    );
  }

  checks.push(
    ...additionalChecks.map((check) => "start_check " + check.name + " " + check.command),
    "start_check " + config.validation.prePush + " " + run + " " + config.validation.prePush,
    "start_check audit " + toolchain.commands.audit,
  );

  return [
    "set -uo pipefail",
    "",
    "declare -a check_names=()",
    "declare -a check_process_ids=()",
    "",
    "start_check() {",
    '  local name="$1"',
    "  shift",
    '  local command="$*"',
    '  bash -euo pipefail -c "$command" >"$RUNNER_TEMP/$name.log" 2>&1 &',
    '  check_names+=("$name")',
    '  check_process_ids+=("$!")',
    "}",
    "",
    ...checks,
    "",
    "status=0",
    'for index in "${!check_process_ids[@]}"; do',
    '  if wait "${check_process_ids[$index]}"; then',
    "    result=passed",
    "  else",
    "    result=failed",
    "    status=1",
    "  fi",
    '  echo "::group::${check_names[$index]} (${result})"',
    '  cat "$RUNNER_TEMP/${check_names[$index]}.log"',
    '  echo "::endgroup::"',
    "done",
    "",
    'exit "$status"',
    "",
  ].join("\n");
}

/** Returns the pull-request validation workflow for the selected project toolchain. */
export function createValidationWorkflowResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
  additionalChecks: readonly AdditionalValidationCheck[] = [],
): ProjectResourceSet {
  const runtimeSetup = [];

  if (config.runtime.name === "node") {
    runtimeSetup.push(
      "      - name: Set up Node.js\n" +
        "        uses: actions/setup-node@v7\n" +
        "        with:\n" +
        "          node-version-file: package.json\n" +
        "          package-manager-cache: false",
    );
  }

  if (config.runtime.name === "bun" || config.packageManager.name === "bun") {
    runtimeSetup.push("      - name: Set up Bun\n        uses: oven-sh/setup-bun@v2");
  }

  if (config.packageManager.name === "pnpm") {
    runtimeSetup.push(
      "      - name: Set up pnpm\n" +
        "        uses: pnpm/action-setup@v6.1.0\n" +
        "        with:\n" +
        "          run_install: false\n" +
        "          cache: true\n" +
        "          cache_dependency_path: pnpm-lock.yaml",
    );
  } else {
    runtimeSetup.push(
      "      - name: Cache Bun package store\n" +
        "        uses: actions/cache@v6\n" +
        "        with:\n" +
        "          path: ~/.bun/install/cache\n" +
        "          key: bun-${{ runner.os }}-${{ hashFiles('bun.lock', 'bun.lockb', 'package.json') }}\n" +
        "          restore-keys: |\n" +
        "            bun-${{ runner.os }}-",
    );
  }

  const workflow = [
    "name: Validate",
    "",
    "on:",
    "  pull_request:",
    "    branches:",
    "      - main",
    "      - canary",
    "      - insiders",
    "      - 'group/**'",
    "",
    "concurrency:",
    "  group: validate-${{ github.event.pull_request.number || github.ref }}",
    "  cancel-in-progress: true",
    "",
    "permissions:",
    "  contents: read",
    "",
    "jobs:",
    "  validate:",
    "    name: Validate project",
    "    runs-on: ubuntu-latest",
    "    timeout-minutes: 20",
    "    steps:",
    "      - name: Check out repository",
    "        uses: actions/checkout@v7",
    "        with:",
    "          fetch-depth: 0",
    ...runtimeSetup,
    "      - name: Install dependencies",
    "        run: " + toolchain.packageManager.commands.install,
    "      - name: Run validations",
    "        shell: bash",
    "        env:",
    "          BASE_SHA: ${{ github.event.pull_request.base.sha }}",
    "          HEAD_SHA: ${{ github.event.pull_request.head.sha }}",
    "        run: |",
    ...createValidationScript(config, toolchain, additionalChecks)
      .split("\n")
      .map((line) => "          " + line),
    ...(config.features.release.github || config.features.release.npm
      ? [
          "      - name: Record validated project tree",
          '        run: git rev-parse "HEAD^{tree}" > "$RUNNER_TEMP/validated-project-tree.sha"',
          "      - name: Upload validated project tree",
          "        uses: actions/upload-artifact@v7",
          "        with:",
          "          name: validated-project-tree-${{ github.event.pull_request.number }}",
          "          path: ${{ runner.temp }}/validated-project-tree.sha",
          "          if-no-files-found: error",
          "          retention-days: 90",
        ]
      : []),
    "",
  ].join("\n");

  const workflows = [{ path: ".github/workflows/validate.yml", content: workflow }];
  const releaseWorkflow = createReleaseWorkflowResource(config, toolchain);

  if (releaseWorkflow) {
    workflows.push(releaseWorkflow);
  }

  return { workflows };
}
