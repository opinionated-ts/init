import { execFile } from "node:child_process";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

import { cliVersion } from "@/cli/version";

import packageJson from "../package.json" with { type: "json" };

const executeFile = promisify(execFile);
const projectRoot = process.cwd();
const distDirectory = join(projectRoot, "dist");
const cliBundlePath = join(distDirectory, "cli.mjs");
let gitConfigDirectory = "";
let gitConfigPath = "";

type RuntimeName = "bun" | "node";
const generatedManifestSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  license: z.string().optional(),
  packageManager: z.string(),
  scripts: z.record(z.string(), z.string()),
  dependencies: z.record(z.string(), z.string()).optional(),
  devDependencies: z.record(z.string(), z.string()),
});

async function generateCliProject(runtime: RuntimeName, license: "none" | "MIT") {
  const name = `cli-e2e-${runtime}`;
  const description = `Generated through the ${runtime} CLI path.`;
  const destination = await mkdtemp(join(tmpdir(), "opinionated-ts-init-e2e-"));

  try {
    await executeFile(
      "bun",
      [
        cliBundlePath,
        "--no-interactive",
        "--name",
        name,
        "--destination",
        destination,
        "--runtime",
        runtime,
        "--description",
        description,
        "--license",
        license,
        "--no-cspell",
        "--no-commitlint",
        "--no-lefthook",
        "--no-github-release",
        "--no-npm-publish",
      ],
      {
        cwd: projectRoot,
        windowsHide: true,
        env: {
          ...process.env,
          GIT_CONFIG_GLOBAL: gitConfigPath,
          GIT_AUTHOR_NAME: "CLI integration test",
          GIT_AUTHOR_EMAIL: "cli-integration@example.invalid",
          GIT_COMMITTER_NAME: "CLI integration test",
          GIT_COMMITTER_EMAIL: "cli-integration@example.invalid",
        },
      },
    );

    const projectDirectory = join(destination, name);
    const manifest = generatedManifestSchema.parse(
      JSON.parse(await readFile(join(projectDirectory, "package.json"), "utf8")),
    );

    return {
      manifest,
      readme: await readFile(join(projectDirectory, "README.md"), "utf8"),
      files: await readdir(projectDirectory),
      formatterConfig: await readFile(join(projectDirectory, "oxfmt.config.ts"), "utf8"),
      linterConfig: await readFile(join(projectDirectory, "oxlint.config.ts"), "utf8"),
    };
  } finally {
    await rm(destination, { recursive: true, force: true });
  }
}

beforeAll(async () => {
  gitConfigDirectory = await mkdtemp(join(tmpdir(), "opinionated-ts-distribution-"));
  gitConfigPath = join(gitConfigDirectory, "gitconfig");
  await writeFile(
    gitConfigPath,
    "[user]\n\tname = CLI integration test\n\temail = cli-integration@example.invalid\n",
  );

  await executeFile("bun", ["run", "build"], {
    cwd: projectRoot,
    windowsHide: true,
  });
});

afterAll(async () => {
  await rm(gitConfigDirectory, { recursive: true, force: true });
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

  it("fails without a TTY when a required project name is missing", async () => {
    const execution = executeFile("bun", [cliBundlePath, "--no-interactive"], {
      cwd: projectRoot,
      windowsHide: true,
    });

    await expect(execution).rejects.toMatchObject({ code: 1 });
    await execution.catch((error: { stdout?: string; stderr?: string }) => {
      expect(`${error.stdout ?? ""}\n${error.stderr ?? ""}`).toContain("--name");
    });
  });

  it.each([
    { runtime: "bun", license: "none" },
    { runtime: "node", license: "MIT" },
  ] as const)(
    "creates a complete $runtime project from CLI arguments without prompts",
    async ({ runtime, license }) => {
      const project = await generateCliProject(runtime, license);
      const { manifest, readme, files, formatterConfig, linterConfig } = project;

      expect(manifest.name).toBe(`cli-e2e-${runtime}`);
      expect(manifest.description).toBe(`Generated through the ${runtime} CLI path.`);
      expect(readme).toContain(manifest.description);
      expect(files).toContain("oxfmt.config.ts");
      expect(files).toContain("oxlint.config.ts");
      expect(formatterConfig).toContain('ignorePatterns: ["dist/**", "coverage/**"]');
      expect(linterConfig).toContain('ignorePatterns: ["dist/**", "coverage/**"]');

      if (runtime === "bun") {
        expect(manifest.packageManager).toBe("bun@1.4.4");
        expect(manifest.scripts["format:fix"]).toBe("bun fmt --no-script");
        expect(manifest.scripts["linter:check"]).toBe("bun lint --no-script --format=agent");
        expect(manifest.scripts["type:check"]).toBe("bun check --no-script");
        expect(manifest.devDependencies).not.toHaveProperty("oxfmt");
        expect(manifest.devDependencies).not.toHaveProperty("oxlint");
        expect(linterConfig).toContain("typeAware: false");
        expect(linterConfig).toContain("typeCheck: false");
        expect(manifest).not.toHaveProperty("license");
        expect(files).not.toContain("LICENSE");
      } else {
        expect(manifest.packageManager).toBe("bun@1.4.4");
        expect(manifest.scripts["format:fix"]).toBe("oxfmt --write");
        expect(manifest.scripts["linter:check"]).toBe("oxlint --format=agent");
        expect(manifest.scripts).not.toHaveProperty("type:check");
        expect(manifest.devDependencies).toHaveProperty("oxfmt");
        expect(manifest.devDependencies).toHaveProperty("oxlint");
        expect(manifest.devDependencies).toHaveProperty("oxlint-tsgolint");
        expect(linterConfig).toContain("typeAware: true");
        expect(linterConfig).toContain("typeCheck: true");
        expect(manifest.license).toBe("MIT");
        expect(files).toContain("LICENSE");
      }
    },
  );

  it.each([
    { runtime: "bun", packageManager: "bun@1.4.4" },
    { runtime: "node", packageManager: "bun@1.4.4" },
  ] as const)(
    "keeps the committed $runtime example aligned with default settings",
    async ({ runtime, packageManager }) => {
      const exampleDirectory = join(projectRoot, "examples", `${runtime}-package`);
      const manifest = generatedManifestSchema.parse(
        JSON.parse(await readFile(join(exampleDirectory, "package.json"), "utf8")),
      );
      const files = await readdir(exampleDirectory);

      expect(manifest.name).toBe(`${runtime}-package`);
      expect(manifest.packageManager).toBe(packageManager);
      expect(manifest.license).toBeUndefined();
      expect(manifest.dependencies).toHaveProperty("@opinionated-ts/result", "^1.0.0");
      expect(files).not.toContain(".git");

      if (runtime === "bun") {
        expect(manifest.scripts["linter:check"]).toBe("bun lint --no-script --format=agent");
        expect(manifest.devDependencies).not.toHaveProperty("oxlint");
      } else {
        expect(manifest.scripts["linter:check"]).toBe("oxlint --format=agent");
        expect(manifest.devDependencies).toHaveProperty("oxlint");
      }
    },
  );
});
