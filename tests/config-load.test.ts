import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { loadProjectConfig, ProjectConfigFileErrorCode, ProjectConfigFileError } from "@/config";

let testRoot = "";

beforeAll(async () => {
  testRoot = await mkdtemp(join(tmpdir(), "opinionated-ts-config-"));
});

afterAll(async () => {
  await rm(testRoot, { recursive: true, force: true });
});

async function writeConfig(name: string, value: string): Promise<string> {
  const path = join(testRoot, name);
  await writeFile(path, value, "utf8");
  return path;
}

describe("loadProjectConfig", () => {
  it("loads and normalizes JSON configuration with every advanced option", async () => {
    const path = await writeConfig(
      "advanced.json",
      JSON.stringify({
        project: {
          type: "package",
          name: "advanced-package",
          description: "An advanced package configuration.",
        },
        runtime: {
          name: "node",
          version: "27.1.0",
        },
        packageManager: {
          name: "bun",
          version: "1.5.0",
        },
        tools: {
          formatter: "oxfmt",
          linter: "bun",
          testRunner: "vitest",
        },
        features: {
          typeCheck: false,
          cspell: false,
          commitlint: true,
          lefthook: false,
          release: {
            github: false,
            npm: false,
          },
        },
        validation: {
          prePush: "coverage",
        },
        ecosystemPackages: ["@opinionated-ts/result"],
      }),
    );

    const config = await loadProjectConfig(path);

    expect(config).toMatchObject({
      project: {
        type: "package",
        name: "advanced-package",
      },
      runtime: {
        name: "node",
        version: "27.1.0",
      },
      packageManager: {
        name: "bun",
        version: "1.5.0",
      },
      tools: {
        formatter: "oxfmt",
        linter: "bun",
        testRunner: "vitest",
      },
      features: {
        typeCheck: false,
        cspell: false,
        commitlint: true,
        lefthook: false,
        release: {
          github: false,
          npm: false,
        },
      },
      validation: {
        prePush: "coverage",
      },
      ecosystemPackages: ["@opinionated-ts/result"],
    });
  });

  it("reports a missing file with its path", async () => {
    const path = join(testRoot, "missing.json");

    await expect(loadProjectConfig(path)).rejects.toMatchObject({
      name: "ProjectConfigFileError",
      code: ProjectConfigFileErrorCode.NotFound,
      message: expect.stringContaining(path),
    });
  });

  it("rejects empty paths", async () => {
    await expect(loadProjectConfig(" ")).rejects.toMatchObject({
      name: "ProjectConfigFileError",
      code: ProjectConfigFileErrorCode.InvalidPath,
    });
  });

  it("reports invalid JSON", async () => {
    const path = await writeConfig("invalid.json", "{");

    await expect(loadProjectConfig(path)).rejects.toMatchObject({
      name: "ProjectConfigFileError",
      code: ProjectConfigFileErrorCode.InvalidJson,
    });
  });

  it("reports schema issues with option paths", async () => {
    const path = await writeConfig(
      "invalid-shape.json",
      JSON.stringify({
        project: {
          type: "package",
          name: "Invalid Name",
          description: "An invalid package.",
        },
      }),
    );

    await expect(loadProjectConfig(path)).rejects.toMatchObject({
      name: "ProjectConfigFileError",
      code: ProjectConfigFileErrorCode.InvalidShape,
      message: expect.stringContaining("project.name"),
    });
  });

  it("preserves the original validation error as the cause", async () => {
    const path = await writeConfig("invalid-cause.json", JSON.stringify({ project: {} }));

    try {
      await loadProjectConfig(path);
      throw new Error("Expected configuration loading to fail.");
    } catch (cause) {
      expect(cause).toBeInstanceOf(ProjectConfigFileError);

      if (cause instanceof ProjectConfigFileError) {
        expect(cause.cause).toBeDefined();
      }
    }
  });

  it("keeps the existing config file untouched", async () => {
    const source = JSON.stringify({
      project: {
        type: "package",
        name: "preserved-package",
        description: "A valid package.",
      },
    });
    const path = await writeConfig("preserved.json", source);

    await loadProjectConfig(path);

    expect(await readFile(path, "utf8")).toBe(source);
  });
});
