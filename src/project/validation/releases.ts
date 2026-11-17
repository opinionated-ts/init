import type { ProjectConfig } from "@/config";
import type { ProjectFileResource } from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

function createReleaseValidationLookup(): string {
  return [
    "set -euo pipefail",
    'run_id="$(gh api --paginate "/repos/$GITHUB_REPOSITORY/actions/workflows/validate.yml/runs?event=pull_request&per_page=100" | jq -sr --argjson pr "$PR_NUMBER" \'',
    "  [.[].workflow_runs[]? | select(any(.pull_requests[]?; .number == $pr))]",
    "  | sort_by(.created_at)",
    "  | if length == 0 then empty else last | .id end",
    "')\"",
    'if [[ -z "$run_id" ]]; then',
    '  echo "No validation run was found for pull request #$PR_NUMBER." >&2',
    "  exit 1",
    "fi",
    'gh run watch "$run_id" --exit-status',
    'echo "run-id=$run_id" >> "$GITHUB_OUTPUT"',
    "",
  ].join("\n");
}

function createReleaseTreeVerification(): string {
  return [
    "set -euo pipefail",
    'validated_tree="$(cat "$RUNNER_TEMP/validation/validated-project-tree.sha")"',
    "merged_tree=\"$(git rev-parse 'HEAD^{tree}')\"",
    'if [[ "$validated_tree" != "$merged_tree" ]]; then',
    '  echo "The merged project tree differs from the tree validated in the pull request." >&2',
    "  exit 1",
    "fi",
    "",
  ].join("\n");
}

/** Returns the release workflow when at least one publishing target is enabled. */
export function createReleaseWorkflowResource(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectFileResource | undefined {
  const { github, npm } = config.features.release;

  if (!github && !npm) {
    return undefined;
  }

  const setup = [];

  if (config.runtime.name === "node") {
    setup.push(
      "      - name: Set up project Node.js\n" +
        "        uses: actions/setup-node@v7\n" +
        "        with:\n" +
        "          node-version-file: package.json\n" +
        "          package-manager-cache: false",
    );
  }

  if (config.runtime.name === "bun" || config.packageManager.name === "bun") {
    setup.push("      - name: Set up Bun\n        uses: oven-sh/setup-bun@v2");
  }

  if (config.packageManager.name === "pnpm") {
    setup.push(
      "      - name: Set up pnpm\n" +
        "        uses: pnpm/action-setup@v6.1.0\n" +
        "        with:\n" +
        "          run_install: false",
    );
  }

  const permissions = [
    "      actions: read",
    ...(github ? ["      issues: write", "      pull-requests: write"] : []),
    "      contents: write",
    ...(npm ? ["      id-token: write"] : []),
  ];

  const steps = [
    "      - name: Check out merged pull request",
    "        uses: actions/checkout@v7",
    "        with:",
    "          ref: ${{ github.event.pull_request.merge_commit_sha }}",
    "          fetch-depth: 0",
    ...setup,
    "      - name: Install dependencies",
    "        run: " + toolchain.packageManager.commands.install,
    "      - name: Set up Node.js for Semantic Release and npm",
    "        uses: actions/setup-node@v7",
    "        with:",
    "          node-version: 24",
    ...(npm ? ["          registry-url: https://registry.npmjs.org"] : []),
    "          package-manager-cache: false",
    "      - name: Find successful pull request validation",
    "        id: validation",
    "        env:",
    "          GH_TOKEN: ${{ github.token }}",
    "          PR_NUMBER: ${{ github.event.pull_request.number }}",
    "        run: |",
    ...createReleaseValidationLookup()
      .split("\n")
      .map((line) => "          " + line),
    "      - name: Download validated project tree",
    "        uses: actions/download-artifact@v8",
    "        with:",
    "          name: validated-project-tree-${{ github.event.pull_request.number }}",
    "          run-id: ${{ steps.validation.outputs.run-id }}",
    "          github-token: ${{ github.token }}",
    "          repository: ${{ github.repository }}",
    "          path: ${{ runner.temp }}/validation",
    "      - name: Verify merged project tree",
    "        shell: bash",
    "        run: |",
    ...createReleaseTreeVerification()
      .split("\n")
      .map((line) => "          " + line),
    "      - name: Run Semantic Release",
    "        env:",
    "          GITHUB_TOKEN: ${{ github.token }}",
    "        run: ./node_modules/.bin/semantic-release",
    "",
  ];

  const content = [
    "name: Release",
    "",
    "on:",
    "  pull_request:",
    "    types:",
    "      - closed",
    "    branches:",
    "      - main",
    "      - insiders",
    "      - canary",
    "",
    "concurrency:",
    "  group: release-${{ github.event.pull_request.base.ref }}",
    "  cancel-in-progress: false",
    "",
    "jobs:",
    "  release:",
    "    if: github.event.pull_request.merged == true",
    "    name: Publish release",
    "    runs-on: ubuntu-latest",
    "    timeout-minutes: 20",
    ...(npm
      ? [
          "    # Configure npm Trusted Publishing for this repository and this workflow in npm settings.",
        ]
      : []),
    "    permissions:",
    ...permissions,
    "    steps:",
    ...steps,
  ].join("\n");

  return { path: ".github/workflows/release.yml", content };
}
