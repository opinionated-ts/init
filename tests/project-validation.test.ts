import { describe, expect, it } from "vitest";

import type { ProjectConfigInput } from "@/config";
import type { ProjectResourceSet } from "@/project/resources";

import { normalizeProjectConfig } from "@/config";
import { composeProject } from "@/project/compose";
import { resolveProjectToolchain } from "@/project/toolchain";
import { createToolchainResources } from "@/project/toolchain/resources";
import { createLefthookResources } from "@/project/validation/hooks";
import { createValidationResources } from "@/project/validation/resources";
import { createValidationScripts } from "@/project/validation/scripts";
import { createValidationWorkflowResources } from "@/project/validation/workflows";

const project = {
  name: "example-package",
  description: "An example package",
};

function createConfig(options: Omit<ProjectConfigInput, "project"> = {}) {
  return normalizeProjectConfig({ project, ...options });
}

function scripts(resources: ProjectResourceSet): Record<string, string> {
  return Object.fromEntries((resources.scripts ?? []).map(({ name, command }) => [name, command]));
}

function fileContent(resources: ProjectResourceSet, path: string): string | undefined {
  return resources.files?.find((file) => file.path === path)?.content;
}

function dependencyNames(resources: ProjectResourceSet): string[] {
  return (resources.devDependencies ?? []).map(({ name }) => name);
}

describe("createValidationScripts", () => {
  it("generates complete Bun scripts without duplicating type checks", () => {
    const config = createConfig();
    const resources = createValidationScripts(config, resolveProjectToolchain(config));

    expect(scripts(resources)).toEqual({
      "format:fix": "bun fmt --no-script",
      "format:check": "bun fmt --no-script --check",
      "linter:fix": "bun lint --no-script --fix",
      "linter:check": "bun lint --no-script",
      tests: "bun test",
      "tests:watch": "bun test --watch",
      coverage: "bun test --coverage",
      audit: "bun audit",
      "audit:fix": "bun audit fix",
      "cspell:check": "cspell lint .",
      "type:check": "bun check --no-script",
      check:
        "bun run format:check && bun run linter:check && bun run cspell:check && bun run type:check && bun run tests && bun run audit",
      fix: "bun run linter:fix && bun run format:fix",
      release: "semantic-release",
    });
  });

  it("uses the selected Node package manager and the Oxlint type check", () => {
    const config = createConfig({
      runtime: { name: "node" },
      packageManager: { name: "pnpm" },
    });
    const resources = createValidationScripts(config, resolveProjectToolchain(config));
    const result = scripts(resources);

    expect(result["format:check"]).toBe("oxfmt --check");
    expect(result["linter:check"]).toBe("oxlint");
    expect(result["type:check"]).toBeUndefined();
    expect(result["check"]).toBe(
      "pnpm run format:check && pnpm run linter:check && pnpm run cspell:check && pnpm run tests && pnpm run audit",
    );
    expect(result["fix"]).toBe("pnpm run linter:fix && pnpm run format:fix");
  });

  it("omits optional checks and release scripts when their features are disabled", () => {
    const config = createConfig({
      features: {
        typeCheck: false,
        cspell: false,
        release: { github: false, npm: false },
      },
    });
    const result = scripts(createValidationScripts(config, resolveProjectToolchain(config)));

    expect(result).not.toHaveProperty("type:check");
    expect(result).not.toHaveProperty("cspell:check");
    expect(result).not.toHaveProperty("release");
    expect(result["check"]).toBe(
      "bun run format:check && bun run linter:check && bun run tests && bun run audit",
    );
  });
});

describe("createLefthookResources", () => {
  it("runs staged fixes in order and validates the full project before pushing", () => {
    const config = createConfig();
    const resources = createLefthookResources(config, resolveProjectToolchain(config));
    const content = fileContent(resources, "lefthook.yml") ?? "";

    expect(dependencyNames(resources)).toEqual(["lefthook"]);
    expect(content).toContain("  parallel: false");
    expect(content).toContain("run: bun lint --no-script --fix {staged_files}");
    expect(content).toContain("run: bun fmt --no-script {staged_files}");
    expect(content).toContain("run: bun x cspell lint {staged_files}");
    expect(content).toContain("run: bun x commitlint --edit {1}");
    expect(content).toContain("run: bun run tests");
    expect(content).toContain("run: bun run audit");
    expect(content).toContain("run: bun run type:check");
    expect(content.indexOf("    lint:")).toBeLessThan(content.indexOf("    format:"));
    expect(content.indexOf("    format:")).toBeLessThan(content.indexOf("    spellcheck:"));
  });

  it("uses the configured pre-push mode and whole-project Oxlint type checking", () => {
    const config = createConfig({
      runtime: { name: "node" },
      packageManager: { name: "pnpm" },
      validation: { prePush: "coverage" },
    });
    const content =
      fileContent(
        createLefthookResources(config, resolveProjectToolchain(config)),
        "lefthook.yml",
      ) ?? "";

    expect(content).toContain("run: pnpm exec cspell lint {staged_files}");
    expect(content).toContain("run: pnpm exec commitlint --edit {1}");
    expect(content).toContain("run: pnpm run coverage");
    expect(content).toContain("run: pnpm run audit");
    expect(content).toContain("run: pnpm run linter:check");
    expect(content).not.toContain("type:check");
  });

  it("omits CSpell and Commitlint hooks when their features are disabled", () => {
    const config = createConfig({
      features: { cspell: false, commitlint: false },
    });
    const content =
      fileContent(
        createLefthookResources(config, resolveProjectToolchain(config)),
        "lefthook.yml",
      ) ?? "";

    expect(content).not.toContain("spellcheck:");
    expect(content).not.toContain("commit-msg:");
  });

  it("omits all Lefthook resources when the feature is disabled", () => {
    const config = createConfig({ features: { lefthook: false } });

    expect(createLefthookResources(config, resolveProjectToolchain(config))).toEqual({});
  });
});

function validationWorkflow(options: Omit<ProjectConfigInput, "project"> = {}): string {
  const config = createConfig(options);
  const resources = createValidationWorkflowResources(config, resolveProjectToolchain(config));

  return (
    resources.workflows?.find(({ path }) => path === ".github/workflows/validate.yml")?.content ??
    ""
  );
}

describe("createValidationWorkflowResources", () => {
  it("validates pull requests targeting supported integration branches with read-only permissions", () => {
    const content = validationWorkflow();

    expect(content).toContain("pull_request:");
    expect(content).toContain("      - main");
    expect(content).toContain("      - canary");
    expect(content).toContain("      - insiders");
    expect(content).toContain("      - 'group/**'");
    expect(content).not.toContain("\n  push:");
    expect(content).toContain("permissions:\n  contents: read");
    expect(content).not.toContain("contents: write");
    expect(content).not.toContain("id-token: write");
    expect(content).toContain("fetch-depth: 0");
    expect(content).toContain("uses: actions/checkout@v7");
    expect(content).toContain("timeout-minutes: 20");
    expect(content).toContain("cancel-in-progress: true");
  });

  it("resolves Bun versions and tools from generated package metadata", () => {
    const content = validationWorkflow();

    expect(content).toContain("uses: oven-sh/setup-bun@v2");
    expect(content).toContain("uses: actions/cache@v6");
    expect(content).toContain("path: ~/.bun/install/cache");
    expect(content).toContain("hashFiles('bun.lock', 'bun.lockb', 'package.json')");
    expect(content).toContain("run: bun install");
    expect(content).toContain("start_check type bun check --no-script");
    expect(content).toContain("start_check tests bun run tests");
    expect(content).toContain("start_check audit bun audit");
  });

  it("reads Node.js and pnpm versions from generated package metadata", () => {
    const content = validationWorkflow({ runtime: { name: "node" } });

    expect(content).toContain("uses: actions/setup-node@v7");
    expect(content).toContain("node-version-file: package.json");
    expect(content).toContain("package-manager-cache: false");
    expect(content).toContain("uses: pnpm/action-setup@v6.1.0");
    expect(content).toContain("cache_dependency_path: pnpm-lock.yaml");
    expect(content).toContain("run: pnpm install");
    expect(content).toContain("start_check lint oxlint");
    expect(content).not.toContain("start_check type ");
    expect(content).not.toContain("uses: oven-sh/setup-bun@v2");
  });

  it("sets up both runtimes when Node.js uses Bun as its package manager", () => {
    const content = validationWorkflow({
      runtime: { name: "node" },
      packageManager: { name: "bun" },
    });

    expect(content).toContain("node-version-file: package.json");
    expect(content).toContain("uses: oven-sh/setup-bun@v2");
    expect(content).toContain("path: ~/.bun/install/cache");
    expect(content).not.toContain("pnpm/action-setup");
  });

  it("sets up Bun and pnpm independently", () => {
    const content = validationWorkflow({
      runtime: { name: "bun" },
      packageManager: { name: "pnpm" },
    });

    expect(content).toContain("uses: oven-sh/setup-bun@v2");
    expect(content).toContain("uses: pnpm/action-setup@v6.1.0");
    expect(content).toContain("run: pnpm install");
    expect(content).not.toContain("uses: actions/setup-node@v7");
    expect(content).not.toContain("uses: actions/cache@v6");
  });

  it("runs the configured checks and omits disabled optional validations", () => {
    const content = validationWorkflow({
      features: {
        typeCheck: false,
        cspell: false,
        commitlint: false,
      },
      validation: { prePush: "coverage" },
    });

    expect(content).toContain("start_check format");
    expect(content).toContain("start_check lint");
    expect(content).toContain("start_check coverage bun run coverage");
    expect(content).toContain("start_check audit bun audit");
    expect(content).not.toContain("start_check spelling");
    expect(content).not.toContain("start_check commitlint");
    expect(content).not.toContain("start_check type ");
  });

  it("runs independent checks concurrently and reports every result", () => {
    const content = validationWorkflow();

    expect(content).toContain('check_process_ids+=("$!")');
    expect(content).toContain('wait "${check_process_ids[$index]}"');
    expect(content).toContain('echo "::group::${check_names[$index]} (${result})"');
    expect(content).toContain('exit "$status"');
  });
});

describe("composed validation resources", () => {
  it("combines scripts, shared configs, tool configs, and local hooks", () => {
    const config = createConfig();
    const toolchain = resolveProjectToolchain(config);
    const plan = composeProject(config, {
      shared: {
        ...createValidationResources(config),
        ...createLefthookResources(config, toolchain),
        ...createValidationScripts(config, toolchain),
        ...createValidationWorkflowResources(config, toolchain),
      },
      runtime: createToolchainResources(config, toolchain),
      projectType: {},
    });

    expect(plan.package.scripts).toMatchObject({
      "format:check": "bun fmt --no-script --check",
      "linter:check": "bun lint --no-script",
      "cspell:check": "cspell lint .",
      "type:check": "bun check --no-script",
      check:
        "bun run format:check && bun run linter:check && bun run cspell:check && bun run type:check && bun run tests && bun run audit",
      fix: "bun run linter:fix && bun run format:fix",
      release: "semantic-release",
    });
    expect(plan.package.devDependencies["lefthook"]).toBe("^2.1.17");
    expect(plan.files.map(({ path }) => path)).toContain("lefthook.yml");
    expect(plan.files.map(({ path }) => path)).toContain(".github/workflows/validate.yml");
  });
});
