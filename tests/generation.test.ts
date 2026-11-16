import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import type { ProjectPlan } from "@/project/resources";

import { generateProject, ProjectGenerationErrorCode } from "@/generation";

const executeFile = promisify(execFile);

let testRoot = "";
let originalGitConfigGlobal: string | undefined;
let gitConfigPath = "";

function createPlan(
  files: ProjectPlan["files"] = [{ path: "src/index.ts", content: "export {};\n" }],
  packageManager = "bun@1.4.4",
): ProjectPlan {
  return {
    files,
    package: {
      name: "example-package",
      version: "0.0.0",
      description: "A generated test package.",
      type: "module",
      main: "./dist/index.mjs",
      module: "./dist/index.mjs",
      types: "./dist/index.d.mts",
      exports: { ".": "./dist/index.mjs" },
      files: ["dist", "README.md"],
      engines: { bun: "1.4.4" },
      packageManager,
      dependencies: {},
      devDependencies: {},
      scripts: {},
    },
    permissions: {},
  };
}

async function git(destination: string, ...args: string[]): Promise<string> {
  const result = await executeFile("git", ["-C", destination, ...args], {
    windowsHide: true,
  });

  return result.stdout.trim();
}

async function createTemporaryDestination(name: string): Promise<string> {
  return join(testRoot, name);
}

beforeAll(async () => {
  testRoot = await mkdtemp(join(tmpdir(), "opinionated-ts-generation-"));
  gitConfigPath = join(testRoot, "gitconfig");
  originalGitConfigGlobal = process.env["GIT_CONFIG_GLOBAL"];
  await writeFile(
    gitConfigPath,
    "[user]\n\tname = Generator Tests\n\temail = generator-tests@example.invalid\n",
  );
  process.env["GIT_CONFIG_GLOBAL"] = gitConfigPath;
});

afterAll(async () => {
  if (originalGitConfigGlobal === undefined) {
    delete process.env["GIT_CONFIG_GLOBAL"];
  } else {
    process.env["GIT_CONFIG_GLOBAL"] = originalGitConfigGlobal;
  }

  await rm(testRoot, { recursive: true, force: true });
});

describe("generateProject", () => {
  it("writes the package plan and initializes one clean commit on main", async () => {
    const destination = await createTemporaryDestination("new-project");
    const result = await generateProject(createPlan(), destination);

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value).toMatchObject({
      destination,
      fileCount: 2,
      installCommand: "bun install",
      branch: "main",
      tag: "v0.0.0",
    });
    expect(await readFile(join(destination, "src/index.ts"), "utf8")).toBe("export {};\n");

    const packageJson = JSON.parse(await readFile(join(destination, "package.json"), "utf8"));

    expect(packageJson).toMatchObject({ name: "example-package" });
    expect(await git(destination, "branch", "--show-current")).toBe("main");
    expect(await git(destination, "log", "-1", "--format=%s")).toBe("chore: initialize project");
    expect(await git(destination, "rev-list", "--count", "HEAD")).toBe("1");
    expect(await git(destination, "rev-parse", "v0.0.0")).toBe(result.value.commit);
    expect(await git(destination, "remote")).toBe("");
    expect(await git(destination, "status", "--porcelain")).toBe("");
    await expect(readdir(join(destination, "node_modules"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("accepts an existing empty destination without replacing it", async () => {
    const destination = await createTemporaryDestination("empty-project");
    await mkdir(destination);

    const result = await generateProject(
      createPlan([{ path: "README.md", content: "# Generated\n" }], "pnpm@12.19.0"),
      destination,
    );

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.value.installCommand).toBe("pnpm install");
    }

    expect(await readFile(join(destination, "README.md"), "utf8")).toBe("# Generated\n");
    expect(await git(destination, "branch", "--show-current")).toBe("main");
    expect(await git(destination, "rev-list", "--count", "HEAD")).toBe("1");
  });

  it("rejects a non-empty destination without modifying its contents", async () => {
    const destination = await createTemporaryDestination("existing-project");
    await mkdir(destination);
    await writeFile(join(destination, "keep.txt"), "preserve");

    const result = await generateProject(createPlan(), destination);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.DestinationNotEmpty);
    }

    expect(await readdir(destination)).toEqual(["keep.txt"]);
    expect(await readFile(join(destination, "keep.txt"), "utf8")).toBe("preserve");
  });

  it("rejects a file as the destination", async () => {
    const destination = await createTemporaryDestination("not-a-directory");
    await writeFile(destination, "preserve");

    const result = await generateProject(createPlan(), destination);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.InvalidDestination);
    }

    expect(await readFile(destination, "utf8")).toBe("preserve");
  });

  it.each([
    "../outside.txt",
    "/absolute.txt",
    "C:/outside.txt",
    "src\\outside.ts",
    "src//outside.ts",
    ".git/config",
    "src/../outside.ts",
    "CON.txt",
    "trailing./file.txt",
  ])("rejects an unsafe planned path: %s", async (filePath) => {
    const destination = await createTemporaryDestination("unsafe-planned-path");
    const result = await generateProject(
      createPlan([{ path: filePath, content: "unsafe" }]),
      destination,
    );

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.InvalidFilePath);
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects duplicate and parent-child file conflicts", async () => {
    const destination = await createTemporaryDestination("conflicting-projects");

    const conflictingPlans = [
      [
        { path: "README.md", content: "first" },
        { path: "README.md", content: "second" },
      ],
      [
        { path: "src", content: "file" },
        { path: "src/index.ts", content: "nested" },
      ],
      [
        { path: "Readme.md", content: "first" },
        { path: "README.md", content: "second" },
      ],
      [{ path: "package.json", content: "{}" }],
    ];
    const results = await Promise.all(
      conflictingPlans.map((files) => generateProject(createPlan(files), destination)),
    );

    for (const result of results) {
      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.error.code).toBe(ProjectGenerationErrorCode.ConflictingFilePath);
      }
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("does not leave a destination when Git initialization fails", async () => {
    const destination = await createTemporaryDestination("git-failure");
    const originalPath = process.env["PATH"];

    try {
      process.env["PATH"] = "";

      const result = await generateProject(createPlan(), destination);

      expect(result.ok).toBe(false);

      if (!result.ok) {
        expect(result.error.code).toBe(ProjectGenerationErrorCode.GitInitializationFailed);
      }
    } finally {
      if (originalPath === undefined) {
        delete process.env["PATH"];
      } else {
        process.env["PATH"] = originalPath;
      }
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects an empty or invalid package manager in the plan", async () => {
    const destination = await createTemporaryDestination("invalid-plan");
    const result = await generateProject(createPlan([], "npm@10.0.0"), destination);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.InvalidProjectPlan);
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });
});
