import { describe, expect, it } from "vitest";

import { normalizeProjectConfig } from "@/config";
import { composeProject } from "@/project/compose";
import { resolveProjectToolchain } from "@/project/toolchain";
import { createLefthookResources } from "@/project/validation/hooks";
import { createValidationScripts } from "@/project/validation/scripts";
import { createValidationWorkflowResources } from "@/project/validation/workflows";
import { createWebResources } from "@/project/web";

const project = {
  type: "web" as const,
  name: "example-web",
  description: "An example web application.",
};

function createConfig(
  options: {
    runtime?: "bun" | "node";
    packageManager?: "bun" | "pnpm";
    testRunner?: "bun" | "vitest";
    ecosystemPackages?: ("@opinionated-ts/result" | "@opinionated-ts/error-factory")[];
    license?: "MIT" | "Apache-2.0" | "none";
    agentGuidance?: boolean;
  } = {},
) {
  return normalizeProjectConfig({
    project: { ...project, ...(options.license ? { license: options.license } : {}) },
    ...(options.runtime ? { runtime: { name: options.runtime } } : {}),
    ...(options.packageManager ? { packageManager: { name: options.packageManager } } : {}),
    ...(options.testRunner ? { tools: { testRunner: options.testRunner } } : {}),
    ...(options.agentGuidance === undefined
      ? {}
      : { features: { agentGuidance: options.agentGuidance } }),
    ...(options.ecosystemPackages ? { ecosystemPackages: options.ecosystemPackages } : {}),
  });
}

function fileContent(resources: ReturnType<typeof createWebResources>, path: string) {
  return resources.files?.find((file) => file.path === path)?.content;
}

describe("createWebResources", () => {
  it("creates a Vite, Preact, and native-CSS application foundation", () => {
    const config = createConfig();
    const resources = createWebResources(config, resolveProjectToolchain(config));

    expect(resources.manifest).toMatchObject({
      name: project.name,
      version: "0.0.0",
      type: "module",
      engines: { bun: config.runtime.version },
      packageManager: "bun@1.4.4",
    });
    expect(resources.dependencies).toEqual([
      { name: "preact", version: "^11.3.0" },
      { name: "@preact/signals", version: "^2.11.4" },
      { name: "wouter-preact", version: "^3.13.0" },
    ]);
    expect(resources.devDependencies).toEqual(
      expect.arrayContaining([
        { name: "@preact/preset-vite", version: "^2.10.6" },
        { name: "vite", version: "^8.4.4" },
        { name: "lightningcss", version: "^1.33.0" },
        { name: "stylelint", version: "^18.2.0" },
        { name: "stylelint-config-standard", version: "^41.1.0" },
        { name: "@types/bun", version: "^1.4.4" },
      ]),
    );
    expect(resources.scripts).toEqual(
      expect.arrayContaining([
        { name: "dev", command: "vite" },
        { name: "build", command: "vite build" },
        { name: "preview", command: "vite preview" },
        { name: "stylelint:check", command: 'stylelint "src/**/*.css"' },
        { name: "stylelint:fix", command: 'stylelint "src/**/*.css" --fix' },
      ]),
    );
    expect(fileContent(resources, "vite.config.ts")).toContain('transformer: "lightningcss"');
    expect(fileContent(resources, "vite.config.ts")).toContain('cssMinify: "lightningcss"');
    expect(fileContent(resources, "index.html")).toContain(
      '<meta name="color-scheme" content="light dark" />',
    );
    expect(fileContent(resources, "index.html")).not.toContain("localStorage");
    expect(fileContent(resources, "AGENTS.md")).toContain("wouter-preact");
    expect(fileContent(resources, "src/App.tsx")).toContain("messages.web.skipLink");
    const entry = fileContent(resources, "src/main.tsx") ?? "";
    expect(entry.indexOf('import "./styles/global.css";')).toBeLessThan(
      entry.indexOf('import { App } from "./App";'),
    );
    expect(fileContent(resources, "src/i18n/web.ts")).toContain("Skip to main content");
    expect(fileContent(resources, "README.md")).toContain(project.description);
    expect(fileContent(resources, "public/_redirects")).toBe("/* /index.html 200\n");
    const plan = composeProject(config, { shared: {}, runtime: {}, projectType: resources });
    expect(plan.files.some((file) => file.path === "AGENTS.md")).toBe(true);
  });

  it("omits generated agent guidance when disabled", () => {
    const config = createConfig({ agentGuidance: false });
    const resources = createWebResources(config, resolveProjectToolchain(config));
    const plan = composeProject(config, { shared: {}, runtime: {}, projectType: resources });

    expect(plan.files.some((file) => file.path === "AGENTS.md")).toBe(false);
  });

  it("uses layered CSS tokens and explicit component selectors", () => {
    const config = createConfig();
    const resources = createWebResources(config, resolveProjectToolchain(config));
    const appStyles = fileContent(resources, "src/App.module.css");
    const globalStyles = fileContent(resources, "src/styles/global.css");
    const pageStyles = fileContent(resources, "src/features/home/HomePage.module.css");
    const headerStyles = fileContent(resources, "src/components/SiteHeader.module.css");

    expect(appStyles?.match(/\.skip-link\s*\{/g)).toHaveLength(1);
    expect(appStyles?.match(/\.skip-link:focus\s*\{/g)).toHaveLength(1);
    expect(globalStyles).toContain("@layer reset, tokens, base, components, overrides;");
    expect(globalStyles).toContain("--layout-content: 70rem");
    expect(globalStyles).toContain("--space-12: 3rem");
    expect(globalStyles).toContain("--color-canvas: light-dark(");
    expect(pageStyles).toContain("var(--space-12)");
    expect(pageStyles).not.toMatch(/\\.(?:card|sectionHeading|nextStep)\\s+(?:h[1-6]|p)\\b/);
    expect(headerStyles).not.toMatch(/\\.brandText\\s+(?:span|strong)\\b/);
    expect(headerStyles).not.toMatch(/\\.sourceLink\\s+span\\b/);
  });

  it("keeps runtime-specific type declarations and test-runner defaults", () => {
    const bunConfig = createConfig();
    const nodeConfig = createConfig({ runtime: "node" });
    const bun = createWebResources(bunConfig, resolveProjectToolchain(bunConfig));
    const node = createWebResources(nodeConfig, resolveProjectToolchain(nodeConfig));

    expect(fileContent(bun, "tsconfig.json")).toContain('"types": ["vite/client","bun"]');
    expect(fileContent(node, "tsconfig.json")).toContain('"types": ["vite/client","node"]');
    expect(fileContent(bun, "src/i18n/web.test.ts")).toContain('from "bun:test"');
    expect(fileContent(node, "src/i18n/web.test.ts")).toContain('from "vitest"');
    expect(bunConfig.tools.testRunner).toBe("bun");
    expect(nodeConfig.tools.testRunner).toBe("vitest");
    expect(nodeConfig.packageManager.name).toBe("bun");

    const bunWithVitest = createConfig({ runtime: "bun", testRunner: "vitest" });
    const nodeWithBunTest = createConfig({
      runtime: "node",
      packageManager: "bun",
      testRunner: "bun",
    });
    expect(resolveProjectToolchain(bunWithVitest).commands.tests).toBe("vitest run --reporter=dot");
    expect(resolveProjectToolchain(nodeWithBunTest).commands.tests).toBe(
      "bun test --reporter=dots",
    );

    const bunVitestResources = createWebResources(
      bunWithVitest,
      resolveProjectToolchain(bunWithVitest),
    );
    const nodeBunTestResources = createWebResources(
      nodeWithBunTest,
      resolveProjectToolchain(nodeWithBunTest),
    );

    expect(fileContent(bunVitestResources, "src/i18n/web.test.ts")).toContain('from "vitest"');
    expect(fileContent(nodeBunTestResources, "src/i18n/web.test.ts")).toContain('from "bun:test"');
    expect(fileContent(nodeBunTestResources, "tsconfig.json")).toContain(
      '"types": ["vite/client","node","bun"]',
    );
    expect(nodeBunTestResources.devDependencies).toContainEqual({
      name: "@types/bun",
      version: "^1.4.4",
    });
  });

  it("preserves explicit package-manager and test-runner overrides", () => {
    const config = createConfig({
      runtime: "bun",
      packageManager: "pnpm",
      testRunner: "vitest",
    });
    const resources = createWebResources(config, resolveProjectToolchain(config));

    expect(resources.manifest?.packageManager).toBe("pnpm@12.19.0");
    expect(config.tools.testRunner).toBe("vitest");
    expect(fileContent(resources, "README.md")).toContain("pnpm install");
    expect(fileContent(resources, "README.md")).toContain("pnpm run dev");
  });

  it("integrates Stylelint with scripts, staged-file hooks, and CI", () => {
    const config = createConfig();
    const toolchain = resolveProjectToolchain(config);
    const scripts = createValidationScripts(config, toolchain, {
      checks: ["stylelint:check"],
      fixes: ["stylelint:fix"],
    });
    const hooks = createLefthookResources(config, toolchain, [
      { name: "stylelint", command: "stylelint --fix {staged_files}", glob: "*.css" },
    ]);
    const workflows = createValidationWorkflowResources(config, toolchain, [
      { name: "stylelint", command: "bun run stylelint:check" },
    ]);

    expect(scripts.scripts).toEqual(
      expect.arrayContaining([
        { name: "check", command: expect.stringContaining("bun run stylelint:check") },
        { name: "fix", command: expect.stringContaining("bun run stylelint:fix") },
      ]),
    );
    expect(hooks.files?.[0]?.content).toContain("stylelint --fix {staged_files}");
    expect(workflows.workflows?.[0]?.content).toContain(
      "start_check stylelint bun run stylelint:check",
    );
  });

  it("includes selected Opinionated TS packages in web projects", () => {
    const config = createConfig({ ecosystemPackages: ["@opinionated-ts/result"] });
    const resources = createWebResources(config, resolveProjectToolchain(config));

    expect(resources.dependencies).toContainEqual({
      name: "@opinionated-ts/result",
      version: "^1.0.0",
    });
    expect(fileContent(resources, "src/lib/result.ts")).toContain('from "@opinionated-ts/result"');
  });

  it("preserves selected license metadata and license files", () => {
    const mitConfig = createConfig({ license: "MIT" });
    const apacheConfig = createConfig({ license: "Apache-2.0" });
    const unlicensedConfig = createConfig();

    const mit = createWebResources(mitConfig, resolveProjectToolchain(mitConfig));
    const apache = createWebResources(apacheConfig, resolveProjectToolchain(apacheConfig));
    const unlicensed = createWebResources(
      unlicensedConfig,
      resolveProjectToolchain(unlicensedConfig),
    );

    expect(mit.manifest?.license).toBe("MIT");
    expect(fileContent(mit, "LICENSE")).toContain("MIT License");
    expect(apache.manifest?.license).toBe("Apache-2.0");
    expect(fileContent(apache, "LICENSE")).toContain("Apache License");
    expect(unlicensed.manifest).not.toHaveProperty("license");
    expect(fileContent(unlicensed, "LICENSE")).toBeUndefined();
  });

  it("retains package release defaults for web projects", () => {
    const config = createConfig();
    expect(config.features.release).toEqual({ github: true, npm: false });
  });
});
