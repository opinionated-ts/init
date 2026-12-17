import { describe, expect, it } from "vitest";

import { normalizeProjectConfig } from "@/config";
import {
  ProjectToolchainErrorCode,
  ProjectToolchainError,
  resolveProjectToolchain,
} from "@/project/toolchain";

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
    typeCheck?: boolean;
  } = {},
) {
  return normalizeProjectConfig({
    project,
    ...(options.runtime ? { runtime: options.runtime } : {}),
    ...(options.packageManager ? { packageManager: options.packageManager } : {}),
    ...(options.tools ? { tools: options.tools } : {}),
    ...(options.typeCheck === undefined ? {} : { features: { typeCheck: options.typeCheck } }),
  });
}

describe("resolveProjectToolchain", () => {
  it("resolves Bun defaults, package metadata, commands, and standalone type checking", () => {
    const toolchain = resolveProjectToolchain(createConfig());

    expect(toolchain.runtime).toEqual({
      name: "bun",
      version: "1.4.4",
      engines: { bun: "1.4.4" },
    });
    expect(toolchain.packageManager).toEqual({
      name: "bun",
      version: "1.4.4",
      manifestValue: "bun@1.4.4",
      commands: {
        install: "bun install",
        add: "bun add",
        addDev: "bun add -d",
        remove: "bun remove",
        run: "bun run",
        exec: "bun x",
        audit: "bun audit",
        auditFix: "bun audit fix",
      },
    });
    expect(toolchain.tools).toEqual({
      formatter: "bun",
      linter: "bun",
      testRunner: "bun",
    });
    expect(toolchain.commands).toEqual({
      formatFix: "bun fmt --no-script",
      formatCheck: "bun fmt --no-script --check",
      linterFix: "bun lint --no-script --fix --format=agent",
      linterCheck: "bun lint --no-script --format=agent",
      tests: "bun test --reporter=dots",
      testsWatch: "bun test --watch --reporter=dots",
      coverage: "bun test --coverage --reporter=dots",
      audit: "bun audit",
      auditFix: "bun audit fix",
      typeCheck: "bun check --no-script",
    });
    expect(toolchain.capabilities.typeCheck).toEqual({
      enabled: true,
      provider: "standalone",
    });
  });

  it("resolves Node defaults and delegates type checking to Oxlint", () => {
    const toolchain = resolveProjectToolchain(createConfig({ runtime: { name: "node" } }));

    expect(toolchain.runtime).toEqual({
      name: "node",
      version: "26.13.0",
      engines: { node: "26.13.0" },
    });
    expect(toolchain.packageManager).toMatchObject({
      name: "bun",
      version: "1.4.4",
      manifestValue: "bun@1.4.4",
      commands: {
        install: "bun install",
        add: "bun add",
        addDev: "bun add -d",
        remove: "bun remove",
        run: "bun run",
        exec: "bun x",
        audit: "bun audit",
        auditFix: "bun audit fix",
      },
    });
    expect(toolchain.tools).toEqual({
      formatter: "oxfmt",
      linter: "oxlint",
      testRunner: "vitest",
    });
    expect(toolchain.commands).toEqual({
      formatFix: "oxfmt --write",
      formatCheck: "oxfmt --list-different",
      linterFix: "oxlint --fix --format=agent",
      linterCheck: "oxlint --format=agent",
      tests: "vitest run --reporter=dot",
      testsWatch: "vitest --reporter=dot",
      coverage: "vitest run --coverage --reporter=dot",
      audit: "bun audit",
      auditFix: "bun audit fix",
    });
    expect(toolchain.capabilities.typeCheck).toEqual({
      enabled: true,
      provider: "linter",
    });
    expect(toolchain.toolOptions.oxlint).toEqual({
      typeAware: true,
      typeCheck: true,
    });
  });

  it.each([
    {
      runtime: { name: "bun" as const },
      packageManager: { name: "pnpm" as const, version: "12.20.0" },
      runtimeName: "bun",
      packageManagerName: "pnpm",
      packageManagerVersion: "12.20.0",
    },
    {
      runtime: { name: "node" as const },
      packageManager: { name: "bun" as const, version: "1.5.0" },
      runtimeName: "node",
      packageManagerName: "bun",
      packageManagerVersion: "1.5.0",
    },
  ])("keeps runtime and package manager selections independent", (selection) => {
    const config = createConfig({
      runtime: selection.runtime,
      packageManager: selection.packageManager,
    });
    const toolchain = resolveProjectToolchain(config);

    expect(toolchain.runtime.name).toBe(selection.runtimeName);
    expect(toolchain.packageManager.name).toBe(selection.packageManagerName);
    expect(toolchain.packageManager.version).toBe(selection.packageManagerVersion);
    expect(toolchain.packageManager.manifestValue).toBe(
      `${selection.packageManagerName}@${selection.packageManagerVersion}`,
    );
  });

  it("preserves explicit runtime and package-manager versions in generated metadata", () => {
    const toolchain = resolveProjectToolchain(
      createConfig({
        runtime: { name: "node", version: "27.0.0" },
        packageManager: { name: "bun", version: "1.5.0" },
      }),
    );

    expect(toolchain.runtime.engines).toEqual({ node: "27.0.0" });
    expect(toolchain.packageManager.manifestValue).toBe("bun@1.5.0");
  });

  it("keeps Bun native commands when OX-compatible tools are selected", () => {
    const toolchain = resolveProjectToolchain(
      createConfig({
        tools: {
          formatter: "oxfmt",
          linter: "oxlint",
          testRunner: "vitest",
        },
      }),
    );

    expect(toolchain.commands).toMatchObject({
      formatFix: "bun fmt --no-script",
      formatCheck: "bun fmt --no-script --check",
      linterFix: "bun lint --no-script --fix --format=agent",
      linterCheck: "bun lint --no-script --format=agent",
      tests: "vitest run --reporter=dot",
      testsWatch: "vitest --reporter=dot",
      coverage: "vitest run --coverage --reporter=dot",
      typeCheck: "bun check --no-script",
    });
    expect(toolchain.capabilities.typeCheck).toEqual({
      enabled: true,
      provider: "standalone",
    });
    expect(toolchain.toolOptions.oxlint).toBeUndefined();
  });

  it("allows Bun tools with Node.js when Bun is selected as the package manager", () => {
    const toolchain = resolveProjectToolchain(
      createConfig({
        runtime: { name: "node" },
        packageManager: { name: "bun" },
        tools: {
          formatter: "bun",
          linter: "bun",
          testRunner: "vitest",
        },
      }),
    );

    expect(toolchain.runtime.name).toBe("node");
    expect(toolchain.packageManager.name).toBe("bun");
    expect(toolchain.commands.formatCheck).toBe("bun fmt --no-script --check");
    expect(toolchain.commands.linterCheck).toBe("bun lint --no-script --format=agent");
    expect(toolchain.commands.tests).toBe("vitest run --reporter=dot");
    expect(toolchain.commands.typeCheck).toBe("bun check --no-script");
  });

  it.each([
    { formatter: "bun" as const, tool: "formatter" },
    { linter: "bun" as const, tool: "linter" },
    { testRunner: "bun" as const, tool: "testRunner" },
  ])("rejects Bun $tool when neither runtime nor package manager provides Bun", (selection) => {
    const config = createConfig({
      runtime: { name: "node" },
      packageManager: { name: "pnpm" },
      tools: {
        ...(selection.formatter ? { formatter: selection.formatter } : {}),
        ...(selection.linter ? { linter: selection.linter } : {}),
        ...(selection.testRunner ? { testRunner: selection.testRunner } : {}),
      },
    });

    expect(() => resolveProjectToolchain(config)).toThrowError(
      expect.objectContaining({
        name: "ProjectToolchainError",
        code: ProjectToolchainErrorCode.UnsupportedTool,
        tool: selection.tool,
        runtime: "node",
        packageManager: "pnpm",
      }),
    );
  });

  it("omits standalone type checking when disabled", () => {
    const toolchain = resolveProjectToolchain(createConfig({ typeCheck: false }));

    expect(toolchain.commands).not.toHaveProperty("typeCheck");
    expect(toolchain.capabilities.typeCheck).toEqual({
      enabled: false,
      provider: "disabled",
    });
  });

  it("does not enable Oxlint type checking when the feature is disabled", () => {
    const toolchain = resolveProjectToolchain(
      createConfig({
        runtime: { name: "node" },
        typeCheck: false,
      }),
    );

    expect(toolchain.toolOptions.oxlint).toEqual({
      typeAware: false,
      typeCheck: false,
    });
  });

  it("throws a structured error for unsupported tool combinations", () => {
    const error = new ProjectToolchainError(
      ProjectToolchainErrorCode.UnsupportedTool,
      "node",
      "pnpm",
      "formatter",
    );

    expect(error).toMatchObject({
      name: "ProjectToolchainError",
      code: ProjectToolchainErrorCode.UnsupportedTool,
      runtime: "node",
      packageManager: "pnpm",
      tool: "formatter",
    });
  });
});
