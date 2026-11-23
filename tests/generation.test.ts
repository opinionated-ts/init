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
  packageName = "example-package",
): ProjectPlan {
  return {
    files,
    package: {
      name: packageName,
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
  const destination = join(testRoot, name);
  await mkdir(destination, { recursive: true });
  return destination;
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
  it("creates a package-name directory and initializes one clean commit on main", async () => {
    const destination = await createTemporaryDestination("new-project");
    const projectDirectory = join(destination, "example-package");
    const result = await generateProject(createPlan(), destination);

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value).toMatchObject({
      destination: projectDirectory,
      fileCount: 2,
      installCommand: "bun install",
      branch: "main",
      tag: "v0.0.0",
    });
    expect(await readFile(join(projectDirectory, "src/index.ts"), "utf8")).toBe("export {};\n");

    const packageJson = JSON.parse(await readFile(join(projectDirectory, "package.json"), "utf8"));

    expect(packageJson).toMatchObject({ name: "example-package" });
    expect(await git(projectDirectory, "branch", "--show-current")).toBe("main");
    expect(await git(projectDirectory, "log", "-1", "--format=%s")).toBe(
      "chore: initialize project",
    );
    expect(await git(projectDirectory, "rev-list", "--count", "HEAD")).toBe("1");
    expect(await git(projectDirectory, "rev-parse", "v0.0.0")).toBe(result.value.commit);
    expect(await git(projectDirectory, "remote")).toBe("");
    expect(await git(projectDirectory, "status", "--porcelain")).toBe("");
    await expect(readdir(join(projectDirectory, "node_modules"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("uses only the unscoped package name for scoped package directories", async () => {
    const destination = await createTemporaryDestination("scoped-project");
    const packageName = "@opinionated-ts/example-package";
    const projectDirectory = join(destination, "example-package");
    const result = await generateProject(
      createPlan(undefined, undefined, packageName),
      destination,
    );

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value.destination).toBe(projectDirectory);
    const packageJson = JSON.parse(await readFile(join(projectDirectory, "package.json"), "utf8"));
    expect(packageJson.name).toBe(packageName);
  });

  it("rejects an existing empty package-name directory", async () => {
    const destination = await createTemporaryDestination("empty-project");
    const projectDirectory = join(destination, "example-package");
    await mkdir(projectDirectory);

    const result = await generateProject(
      createPlan([{ path: "README.md", content: "# Generated\n" }], "pnpm@12.19.0"),
      destination,
    );

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.DestinationExists);
      expect(result.error.message).toContain("folder with the package name already exists");
    }

    expect(await readdir(projectDirectory)).toEqual([]);
  });

  it("rejects an existing package-name directory without modifying its contents", async () => {
    const destination = await createTemporaryDestination("existing-project");
    const projectDirectory = join(destination, "example-package");
    await mkdir(projectDirectory);
    await writeFile(join(projectDirectory, "keep.txt"), "preserve");

    const result = await generateProject(createPlan(), destination);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.DestinationExists);
    }

    expect(await readdir(projectDirectory)).toEqual(["keep.txt"]);
    expect(await readFile(join(projectDirectory, "keep.txt"), "utf8")).toBe("preserve");
  });

  it("rejects a file at the package-name path", async () => {
    const destination = await createTemporaryDestination("not-a-directory");
    const projectDirectory = join(destination, "example-package");
    await writeFile(projectDirectory, "preserve");

    const result = await generateProject(createPlan(), destination);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.InvalidDestination);
    }

    expect(await readFile(projectDirectory, "utf8")).toBe("preserve");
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

    await expect(readdir(join(destination, "example-package"))).rejects.toMatchObject({
      code: "ENOENT",
    });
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

    await expect(readdir(join(destination, "example-package"))).rejects.toMatchObject({
      code: "ENOENT",
    });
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

    await expect(readdir(join(destination, "example-package"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("rejects an empty or invalid package manager in the plan", async () => {
    const destination = await createTemporaryDestination("invalid-plan");
    const result = await generateProject(createPlan([], "npm@10.0.0"), destination);

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.error.code).toBe(ProjectGenerationErrorCode.InvalidProjectPlan);
    }

    await expect(readdir(join(destination, "example-package"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });
});
