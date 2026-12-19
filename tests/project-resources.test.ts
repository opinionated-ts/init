import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import type { ProjectResourceSet } from "@/project/resources";

import { normalizeProjectConfig } from "@/config";
import { composeProject } from "@/project/compose";
import { resolveProjectToolchain } from "@/project/toolchain";
import { createToolchainResources } from "@/project/toolchain/resources";
import { createValidationResources } from "@/project/validation/resources";

const project = {
  name: "example-package",
  description: "An example package",
};

function createConfig(
  options: {
    runtime?: {
      name?: "bun" | "node";
      version?: string;
    };
    packageManager?: {
      name?: "bun" | "pnpm";
      version?: string;
    };
    tools?: {
      formatter?: "bun" | "oxfmt";
      linter?: "bun" | "oxlint";
      testRunner?: "bun" | "vitest";
    };
    features?: {
      typeCheck?: boolean;
      cspell?: boolean;
      commitlint?: boolean;
      lefthook?: boolean;
      release?: {
        github?: boolean;
        npm?: boolean;
      };
    };
  } = {},
) {
  return normalizeProjectConfig({
    project,
    ...(options.runtime ? { runtime: options.runtime } : {}),
    ...(options.packageManager ? { packageManager: options.packageManager } : {}),
    ...(options.tools ? { tools: options.tools } : {}),
    ...(options.features ? { features: options.features } : {}),
  });
}

function fileContent(resources: ProjectResourceSet, path: string): string | undefined {
  return resources.files?.find((file) => file.path === path)?.content;
}

function dependencyNames(resources: ProjectResourceSet): string[] {
  return (resources.devDependencies ?? []).map(({ name }) => name);
}

const supportsBunOxConfigCompatibility = (() => {
  const [major = 0, minor = 0, patch = 0] = (process.versions.bun ?? "0.0.0")
    .split(".")
    .map(Number);

  return major > 1 || (major === 1 && (minor > 4 || (minor === 4 && patch >= 4)));
})();

describe("createToolchainResources", () => {
  it("generates minimal Node tool configurations and their dependencies", () => {
    const config = createConfig({ runtime: { name: "node" } });
    const resources = createToolchainResources(config, resolveProjectToolchain(config));

    expect(resources.files?.map(({ path }) => path)).toEqual([
      "oxfmt.config.ts",
      "oxlint.config.ts",
      "vitest.config.ts",
    ]);
    expect(fileContent(resources, "oxlint.config.ts")).toContain("typeAware: true");
    expect(fileContent(resources, "oxlint.config.ts")).toContain("typeCheck: true");
    expect(fileContent(resources, "oxlint.config.ts")).toContain(
      'ignorePatterns: ["dist/**", "coverage/**"]',
    );
    expect(fileContent(resources, "oxfmt.config.ts")).toContain(
      'ignorePatterns: ["dist/**", "coverage/**"]',
    );
    expect(fileContent(resources, "vitest.config.ts")).toContain('provider: "v8"');
    expect(resources.devDependencies).toEqual(
      expect.arrayContaining([
        { name: "vitest", version: "^5.0.3" },
        { name: "@vitest/coverage-v8", version: "^5.0.3" },
      ]),
    );
    expect(dependencyNames(resources)).toEqual([
      "oxfmt",
      "oxlint",
      "oxlint-tsgolint",
      "vitest",
      "@vitest/coverage-v8",
    ]);
    expect(
      resources.files?.every(({ content }) => !content.includes("@opinionated-ts/config")),
    ).toBe(true);
  });

  it("generates shared Ox configuration for Bun-native tools without adding Ox dependencies", () => {
    const config = createConfig();
    const resources = createToolchainResources(config, resolveProjectToolchain(config));

    expect(resources.files?.map(({ path }) => path)).toEqual([
      "oxfmt.config.ts",
      "oxlint.config.ts",
    ]);
    expect(fileContent(resources, "oxfmt.config.ts")).toContain("export default");
    expect(fileContent(resources, "oxlint.config.ts")).toContain("export default");
    expect(dependencyNames(resources)).toEqual([]);
  });

  it("reuses shared Ox configurations for mixed Bun toolchains without adding Ox dependencies", () => {
    const config = createConfig({
      tools: {
        formatter: "oxfmt",
        linter: "oxlint",
        testRunner: "vitest",
      },
    });
    const resources = createToolchainResources(config, resolveProjectToolchain(config));

    expect(resources.files?.map(({ path }) => path)).toEqual([
      "oxfmt.config.ts",
      "oxlint.config.ts",
      "vitest.config.ts",
    ]);
    expect(dependencyNames(resources)).toEqual(["vitest", "@vitest/coverage-istanbul"]);
  });

  it("uses Istanbul coverage for Vitest on Bun", () => {
    const config = createConfig({
      tools: {
        formatter: "bun",
        linter: "bun",
        testRunner: "vitest",
      },
    });
    const resources = createToolchainResources(config, resolveProjectToolchain(config));

    expect(fileContent(resources, "vitest.config.ts")).toContain('provider: "istanbul"');
    expect(dependencyNames(resources)).toContain("@vitest/coverage-istanbul");
    expect(dependencyNames(resources)).not.toContain("@vitest/coverage-v8");
  });

  it.skipIf(!supportsBunOxConfigCompatibility)(
    "runs the shared generated Ox configs with Bun 1.4.4 or newer",
    () => {
      const config = createConfig();
      const resources = createToolchainResources(config, resolveProjectToolchain(config));
      const directory = mkdtempSync(join(tmpdir(), "init-bun-ox-config-"));

      try {
        writeFileSync(join(directory, "package.json"), '{\n  "type": "module"\n}\n');
        mkdirSync(join(directory, "src"));
        writeFileSync(join(directory, "src", "index.ts"), "export const value = 1;\n");

        for (const file of resources.files ?? []) {
          writeFileSync(join(directory, file.path), file.content);
        }

        const formatter = spawnSync(process.execPath, ["fmt", "--no-script", "--check", "."], {
          cwd: directory,
          encoding: "utf8",
        });
        const linter = spawnSync(process.execPath, ["lint", "--no-script", "."], {
          cwd: directory,
          encoding: "utf8",
        });

        expect(formatter.status, formatter.stdout + formatter.stderr).toBe(0);
        expect(linter.status, linter.stdout + linter.stderr).toBe(0);
      } finally {
        rmSync(directory, { recursive: true, force: true });
      }
    },
  );

  it("omits the Oxlint type-check dependency and options when type checking is disabled", () => {
    const config = createConfig({
      runtime: { name: "node" },
      features: { typeCheck: false },
    });
    const resources = createToolchainResources(config, resolveProjectToolchain(config));
    const oxlintConfig = fileContent(resources, "oxlint.config.ts");

    expect(oxlintConfig).toContain("typeAware: false");
    expect(oxlintConfig).toContain("typeCheck: false");
    expect(dependencyNames(resources)).not.toContain("oxlint-tsgolint");
  });
});

describe("createValidationResources", () => {
  it("creates default shared configs and GitHub release support without npm publishing", () => {
    const resources = createValidationResources(createConfig());

    expect(resources.files?.map(({ path }) => path)).toEqual([
      "cspell.config.ts",
      "commitlint.config.ts",
      "release.config.ts",
    ]);
    expect(fileContent(resources, "cspell.config.ts")).toContain('language: "en"');
    expect(fileContent(resources, "commitlint.config.ts")).toContain(
      "@commitlint/config-conventional",
    );
    expect(fileContent(resources, "release.config.ts")).toContain("@semantic-release/github");
    expect(fileContent(resources, "release.config.ts")).toContain('"main"');
    expect(fileContent(resources, "release.config.ts")).toContain(
      '{ name: "insiders", prerelease: true }',
    );
    expect(fileContent(resources, "release.config.ts")).toContain(
      '{ name: "canary", prerelease: true }',
    );
    expect(fileContent(resources, "release.config.ts")).not.toContain("group/");
    expect(fileContent(resources, "release.config.ts")).not.toContain("successCommentCondition");
    expect(fileContent(resources, "release.config.ts")).not.toContain("failCommentCondition");
    expect(fileContent(resources, "release.config.ts")).not.toContain("releasedLabels");
    expect(fileContent(resources, "cspell.config.ts")).toContain("defineConfig");
    expect(fileContent(resources, "commitlint.config.ts")).toContain("satisfies UserConfig");
    expect(fileContent(resources, "release.config.ts")).toContain("satisfies Options");
    expect(fileContent(resources, "release.config.ts")).not.toContain('"@semantic-release/npm"');
    expect(dependencyNames(resources)).toEqual([
      "cspell",
      "@commitlint/cli",
      "@commitlint/config-conventional",
      "@commitlint/types",
      "semantic-release",
      "@semantic-release/commit-analyzer",
      "@semantic-release/release-notes-generator",
      "@semantic-release/github",
    ]);
  });

  it("creates only the npm plugin when npm publishing is enabled without GitHub Releases", () => {
    const resources = createValidationResources(
      createConfig({
        features: {
          release: {
            github: false,
            npm: true,
          },
        },
      }),
    );

    expect(fileContent(resources, "release.config.ts")).toContain('    "@semantic-release/npm",');
    expect(fileContent(resources, "release.config.ts")).toContain("satisfies Options");
    expect(fileContent(resources, "release.config.ts")).not.toContain("@semantic-release/github");
    expect(dependencyNames(resources)).toContain("@semantic-release/npm");
    expect(dependencyNames(resources)).not.toContain("@semantic-release/github");
    expect(dependencyNames(resources)).toContain("semantic-release");
  });

  it("omits every optional validation and release resource when its feature is disabled", () => {
    const resources = createValidationResources(
      createConfig({
        features: {
          cspell: false,
          commitlint: false,
          lefthook: false,
          release: {
            github: false,
            npm: false,
          },
        },
      }),
    );

    expect(resources.files).toEqual([]);
    expect(resources.devDependencies).toEqual([]);
  });

  it("does not introduce generator or shared-config dependencies", () => {
    const resources = createValidationResources(createConfig());
    const resourceText = resources.files?.map(({ content }) => content).join("\n") ?? "";
    const dependencyText = dependencyNames(resources).join("\n");

    expect(resourceText).not.toContain("@opinionated-ts/init");
    expect(resourceText).not.toContain("@opinionated-ts/config");
    expect(dependencyText).not.toContain("@opinionated-ts/init");
    expect(dependencyText).not.toContain("@opinionated-ts/config");
  });
});

describe("composed configuration resources", () => {
  it("produces one project plan from shared and runtime configurations", () => {
    const config = createConfig({ runtime: { name: "node" } });
    const plan = composeProject(config, {
      shared: createValidationResources(config),
      runtime: createToolchainResources(config, resolveProjectToolchain(config)),
      projectType: {},
    });

    expect(plan.files.map(({ path }) => path)).toEqual([
      "cspell.config.ts",
      "commitlint.config.ts",
      "release.config.ts",
      "oxfmt.config.ts",
      "oxlint.config.ts",
      "vitest.config.ts",
    ]);
    expect(plan.package.devDependencies).toMatchObject({
      cspell: "^10.3.6",
      "@commitlint/cli": "^21.2.3",
      "@commitlint/types": "^21.2.3",
      "semantic-release": "^25.0.9",
      oxfmt: "^0.72.0",
      oxlint: "^1.87.0",
      vitest: "^5.0.3",
    });
  });
});
