import { describe, expect, it } from "vitest";

import type { ProjectConfigInput } from "@/config";
import type { ProjectResourceSet } from "@/project/resources";

import { normalizeProjectConfig } from "@/config";
import { composeProject } from "@/project/compose";
import { createPackageResources } from "@/project/package";
import { resolveProjectToolchain } from "@/project/toolchain";
import { createToolchainResources } from "@/project/toolchain/resources";
import { createLefthookResources } from "@/project/validation/hooks";
import { createValidationResources } from "@/project/validation/resources";
import { createValidationScripts } from "@/project/validation/scripts";
import { createValidationWorkflowResources } from "@/project/validation/workflows";

const project = {
  name: "@example/hello",
  description: "A small example package.",
};

function createConfig(options: Partial<ProjectConfigInput> = {}) {
  return normalizeProjectConfig({ project, ...options });
}

function fileContent(resources: ProjectResourceSet, path: string): string | undefined {
  return resources.files?.find((file) => file.path === path)?.content;
}

function dependencyVersions(resources: ProjectResourceSet): Record<string, string> {
  return Object.fromEntries(
    (resources.devDependencies ?? []).map(({ name, version }) => [name, version]),
  );
}

function scriptCommands(resources: ProjectResourceSet): Record<string, string> {
  return Object.fromEntries((resources.scripts ?? []).map(({ name, command }) => [name, command]));
}

describe("createPackageResources", () => {
  it("generates package metadata from normalized identity and toolchain options", () => {
    const config = createConfig({
      runtime: { name: "node", version: "24.12.0" },
      packageManager: { name: "pnpm", version: "10.28.0" },
    });
    const resources = createPackageResources(config, resolveProjectToolchain(config));

    expect(resources.manifest).toMatchObject({
      name: "@example/hello",
      version: "0.0.0",
      description: "A small example package.",
      type: "module",
      main: "./dist/index.mjs",
      module: "./dist/index.mjs",
      types: "./dist/index.d.mts",
      exports: {
        ".": "./dist/index.mjs",
        "./package.json": "./package.json",
      },
      files: ["dist", "docs", "README.md", "LICENSE"],
      engines: { node: "24.12.0" },
      packageManager: "pnpm@10.28.0",
    });
    expect(resources.manifest).not.toHaveProperty("license");
  });

  it("omits optional description text from generated metadata and README", () => {
    const config = createConfig({ project: { name: "undocumented-package" } });
    const resources = createPackageResources(config, resolveProjectToolchain(config));
    const readme = fileContent(resources, "README.md") ?? "";

    expect(resources.manifest?.description).toBeUndefined();
    expect(readme).toContain("# undocumented-package\n\n## Installation");
    expect(readme).not.toContain("undefined");
  });

  it("sets the selected license metadata and generates the matching license file", () => {
    const mitConfig = createConfig({ project: { ...project, license: "MIT" } });
    const apacheConfig = createConfig({ project: { ...project, license: "Apache-2.0" } });

    const mit = createPackageResources(mitConfig, resolveProjectToolchain(mitConfig));
    const apache = createPackageResources(apacheConfig, resolveProjectToolchain(apacheConfig));

    expect(mit.manifest?.license).toBe("MIT");
    expect(fileContent(mit, "LICENSE")).toContain("MIT License");
    expect(fileContent(apache, "LICENSE")).toContain(
      "9. Accepting Warranty or Additional Liability.",
    );
    expect(apache.manifest?.license).toBe("Apache-2.0");
  });

  it("omits the license file and manifest field when no license is selected", () => {
    const config = createConfig({ project: { ...project, license: "none" } });
    const resources = createPackageResources(config, resolveProjectToolchain(config));

    expect(resources.manifest).not.toHaveProperty("license");
    expect(resources.files?.map(({ path }) => path)).not.toContain("LICENSE");
    expect(resources.manifest?.files).toContain("LICENSE");
  });

  it("generates runtime-aware start, test, and type dependencies", () => {
    const bunConfig = createConfig();
    const nodeConfig = createConfig({
      runtime: { name: "node" },
      packageManager: { name: "pnpm" },
    });

    const bunResources = createPackageResources(bunConfig, resolveProjectToolchain(bunConfig));
    const nodeResources = createPackageResources(nodeConfig, resolveProjectToolchain(nodeConfig));

    expect(scriptCommands(bunResources)["start"]).toBe("bun run build && bun ./dist/index.mjs");
    expect(fileContent(bunResources, "tests/index.test.ts")).toContain('from "bun:test"');
    expect(fileContent(nodeResources, "tests/index.test.ts")).toContain('from "vitest"');
    expect(fileContent(bunResources, "tsconfig.json")).toContain('"types": ["bun"]');
    expect(fileContent(nodeResources, "tsconfig.json")).toContain('"types": ["node"]');
    expect(scriptCommands(nodeResources)["start"]).toBe("pnpm run build && node ./dist/index.mjs");
    expect(dependencyVersions(bunResources)).toMatchObject({
      tsdown: "^0.23.1",
      typescript: "^7.0.2",
      "@types/bun": "^1.4.2",
    });
    expect(dependencyVersions(nodeResources)).toMatchObject({
      "@types/node": "^26.6.4",
    });
  });

  it("adds dependencies and starter files only for selected ecosystem packages", () => {
    const resultConfig = createConfig({
      ecosystemPackages: ["@opinionated-ts/result"],
    });
    const resultResources = createPackageResources(
      resultConfig,
      resolveProjectToolchain(resultConfig),
    );

    expect(resultResources.dependencies).toEqual([
      { name: "@opinionated-ts/result", version: "^1.0.0" },
    ]);
    expect(fileContent(resultResources, "src/lib/result.ts")).toContain(
      'from "@opinionated-ts/result"',
    );
    expect(fileContent(resultResources, "src/lib/errors.ts")).toBeUndefined();

    const bunConfig = createConfig({
      ecosystemPackages: ["@opinionated-ts/result", "@opinionated-ts/error-factory"],
    });
    const bunResources = createPackageResources(bunConfig, resolveProjectToolchain(bunConfig));

    expect(bunResources.dependencies).toEqual([
      { name: "@opinionated-ts/result", version: "^1.0.0" },
      { name: "@opinionated-ts/error-factory", version: "^1.0.1" },
    ]);
    expect(fileContent(bunResources, "src/lib/result.ts")).toContain(
      'from "@opinionated-ts/result"',
    );
    expect(fileContent(bunResources, "src/lib/errors.ts")).toContain(
      'from "@opinionated-ts/error-factory"',
    );
    expect(
      bunResources.files?.some(({ content }) => content.includes("@opinionated-ts/init")),
    ).toBe(false);

    const emptyConfig = createConfig();
    const emptyResources = createPackageResources(
      emptyConfig,
      resolveProjectToolchain(emptyConfig),
    );

    expect(emptyResources.dependencies).toBeUndefined();
    expect(emptyResources.files?.map(({ path }) => path)).not.toContain("src/lib/result.ts");
    expect(emptyResources.files?.map(({ path }) => path)).not.toContain("src/lib/errors.ts");
  });

  it("documents npm Trusted Publishing only when npm publishing is enabled", () => {
    const npmConfig = createConfig({ features: { release: { github: false, npm: true } } });
    const npmResources = createPackageResources(npmConfig, resolveProjectToolchain(npmConfig));
    const npmReadme = fileContent(npmResources, "README.md") ?? "";
    const defaultConfig = createConfig();
    const defaultResources = createPackageResources(
      defaultConfig,
      resolveProjectToolchain(defaultConfig),
    );
    const defaultReadme = fileContent(defaultResources, "README.md") ?? "";

    expect(npmReadme).toContain("repository.url");
    expect(npmReadme).toContain("Configure an npm Trusted Publisher");
    expect(npmReadme).toContain(".github/workflows/release.yml");
    expect(defaultReadme).not.toContain("Publishing to npm");
  });

  it("keeps shared validation resources out of the package-specific contribution", () => {
    const config = createConfig();
    const resources = createPackageResources(config, resolveProjectToolchain(config));

    expect(scriptCommands(resources)).toEqual({
      build: "tsdown",
      dev: "tsdown --watch",
      start: "bun run build && bun ./dist/index.mjs",
    });
    expect(resources.files?.map(({ path }) => path)).toEqual([
      ".gitignore",
      "README.md",
      "tsconfig.json",
      "tsdown.config.ts",
      "src/index.ts",
      "tests/index.test.ts",
      "AGENTS.md",
    ]);
  });
});

describe("composed package projects", () => {
  it("combines package files and metadata with shared runtime and validation resources", () => {
    const config = createConfig({ runtime: { name: "node" } });
    const toolchain = resolveProjectToolchain(config);
    const plan = composeProject(config, {
      shared: {
        ...createValidationResources(config),
        ...createLefthookResources(config, toolchain),
        ...createValidationScripts(config, toolchain),
        ...createValidationWorkflowResources(config, toolchain),
      },
      runtime: createToolchainResources(config, toolchain),
      projectType: createPackageResources(config, toolchain),
    });

    expect(plan.package).toMatchObject({
      name: "@example/hello",
      description: "A small example package.",
      packageManager: "bun@1.4.4",
      scripts: {
        build: "tsdown",
        dev: "tsdown --watch",
        start: "bun run build && node ./dist/index.mjs",
        check: expect.any(String),
      },
      devDependencies: {
        tsdown: "^0.23.1",
        typescript: "^7.0.2",
        lefthook: "^2.1.17",
        vitest: "^5.0.3",
      },
    });
    expect(plan.files.map(({ path }) => path)).toContain("README.md");
    expect(plan.files.map(({ path }) => path)).toContain(".github/workflows/validate.yml");
    expect(plan.files.map(({ path }) => path)).toContain(".github/workflows/release.yml");
    expect(plan.files.map(({ path }) => path)).toContain("lefthook.yml");
    expect(plan.files.map(({ path }) => path)).toContain("oxlint.config.ts");
    expect(plan.files.map(({ path }) => path)).toContain(".gitignore");
    expect(plan.package.dependencies).toEqual({});
    expect(Object.keys(plan.package.devDependencies)).toEqual(
      Object.keys(plan.package.devDependencies).toSorted(),
    );
  });

  it("composes only selected ecosystem packages into the package manifest", () => {
    const config = createConfig({
      ecosystemPackages: ["@opinionated-ts/result"],
    });
    const toolchain = resolveProjectToolchain(config);
    const plan = composeProject(config, {
      shared: {
        ...createValidationResources(config),
        ...createLefthookResources(config, toolchain),
        ...createValidationScripts(config, toolchain),
        ...createValidationWorkflowResources(config, toolchain),
      },
      runtime: createToolchainResources(config, toolchain),
      projectType: createPackageResources(config, toolchain),
    });

    expect(plan.package.dependencies).toEqual({
      "@opinionated-ts/result": "^1.0.0",
    });
    expect(plan.files.map(({ path }) => path)).toContain("src/lib/result.ts");
    expect(plan.files.map(({ path }) => path)).not.toContain("src/lib/errors.ts");
    expect(plan.package.devDependencies).not.toHaveProperty("@opinionated-ts/config");
  });

  it("rejects conflicting package manifest contributions", () => {
    const config = createConfig();
    const toolchain = resolveProjectToolchain(config);
    const packageResources = createPackageResources(config, toolchain);
    const packageManifest = packageResources.manifest;

    if (packageManifest === undefined) {
      throw new Error("Expected package manifest resources.");
    }

    const conflictingManifest = {
      ...packageManifest,
      description: "A conflicting package description.",
    };

    expect(() =>
      composeProject(config, {
        shared: { manifest: conflictingManifest },
        runtime: {},
        projectType: packageResources,
      }),
    ).toThrow("Project composition failed.");
  });

  it("omits every release dependency and config when both release targets are disabled", () => {
    const config = createConfig({
      features: { release: { github: false, npm: false } },
    });
    const toolchain = resolveProjectToolchain(config);
    const plan = composeProject(config, {
      shared: {
        ...createValidationResources(config),
        ...createLefthookResources(config, toolchain),
        ...createValidationScripts(config, toolchain),
        ...createValidationWorkflowResources(config, toolchain),
      },
      runtime: createToolchainResources(config, toolchain),
      projectType: createPackageResources(config, toolchain),
    });

    expect(plan.files.map(({ path }) => path)).not.toContain("release.config.ts");
    expect(plan.files.map(({ path }) => path)).not.toContain(".github/workflows/release.yml");
    expect(
      plan.files.find(({ path }) => path === ".github/workflows/validate.yml")?.content,
    ).not.toContain("upload-artifact@v7");
    expect(plan.package.devDependencies).not.toHaveProperty("semantic-release");
    expect(plan.package.scripts).not.toHaveProperty("release");
  });
});
