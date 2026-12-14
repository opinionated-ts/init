import { execFile } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { beforeAll, describe, expect, it } from "vitest";

import { cliVersion } from "@/cli/version";

import packageJson from "../package.json" with { type: "json" };

const executeFile = promisify(execFile);
const projectRoot = process.cwd();
const distDirectory = join(projectRoot, "dist");

beforeAll(async () => {
  await executeFile("bun", ["run", "build"], {
    cwd: projectRoot,
    windowsHide: true,
  });
});

describe("published package", () => {
  it("declares the standalone executable and the reusable API entry point", () => {
    expect(packageJson).not.toHaveProperty("version");
    expect(packageJson).toMatchObject({
      bin: { init: "./dist/cli.mjs" },
      types: "./dist/index.d.mts",
      exports: {
        ".": {
          types: "./dist/index.d.mts",
          import: "./dist/index.mjs",
        },
        "./package.json": "./package.json",
      },
      files: ["dist"],
      scripts: { start: "bun run build && bun ./dist/cli.mjs" },
    });
  });

  it("builds separate CLI and API artifacts with public API declarations only", async () => {
    const files = await readdir(distDirectory);
    const cliBundle = await readFile(join(distDirectory, "cli.mjs"), "utf8");
    const apiBundle = await readFile(join(distDirectory, "index.mjs"), "utf8");
    const apiDeclarations = await readFile(join(distDirectory, "index.d.mts"), "utf8");

    expect(files).toContain("cli.mjs");
    expect(files).toContain("index.mjs");
    expect(files).toContain("index.d.mts");
    expect(cliBundle.split("\n", 1)[0]).toBe("#!/usr/bin/env bun");
    expect(apiBundle).not.toContain("@clack/prompts");
    expect(apiBundle).not.toContain("citty");
    expect(apiDeclarations).not.toContain("cliCommand");
    expect(apiDeclarations).not.toContain("runCli");
  });

  it("runs the CLI help and version from its built artifact", async () => {
    const help = await executeFile("bun", [join(distDirectory, "cli.mjs"), "--help"], {
      cwd: projectRoot,
      windowsHide: true,
    });
    const version = await executeFile("bun", [join(distDirectory, "cli.mjs"), "--version"], {
      cwd: projectRoot,
      windowsHide: true,
    });

    expect(help.stdout).toContain("--name");
    expect(help.stdout).toContain("--description");
    expect(help.stdout).toContain("--license");
    expect(help.stdout).not.toContain("--config");
    expect(version.stdout).toContain(cliVersion);
  });

  it("imports the public API from the built artifact without exposing CLI internals", async () => {
    const api = await import(pathToFileURL(join(distDirectory, "index.mjs")).href);

    expect(api).toHaveProperty("createProject");
    expect(api).toHaveProperty("ProjectCreationError");
    expect(api).not.toHaveProperty("runCli");
    expect(api).not.toHaveProperty("cliCommand");

    const result = await api.createProject({
      project: {
        type: "package",
        name: "Invalid Name",
        description: "A package configuration rejected by the public API.",
      },
    });

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(api.ProjectCreationErrorCode.InvalidConfiguration);
    }
  });
});
