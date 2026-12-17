import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { ProjectConfigInput } from "@/config";

import * as generation from "@/generation";
import { createProject, ProjectCreationErrorCode } from "@/index";
import * as composition from "@/project/compose";

const executeFile = promisify(execFile);
const project = {
  name: "api-package",
  description: "A package created through the public API.",
};

let testRoot = "";
let gitConfigPath = "";
let originalGitConfigGlobal: string | undefined;

async function git(destination: string, ...args: string[]): Promise<string> {
  const result = await executeFile("git", ["-C", destination, ...args], {
    windowsHide: true,
  });

  return result.stdout.trim();
}

function createConfig(overrides: Partial<ProjectConfigInput> = {}): ProjectConfigInput {
  return {
    project: {
      type: "package",
      ...project,
      destination: testRoot,
    },
    ...overrides,
  };
}

beforeAll(async () => {
  testRoot = await mkdtemp(join(tmpdir(), "opinionated-ts-api-"));
  gitConfigPath = join(testRoot, "gitconfig");
  originalGitConfigGlobal = process.env["GIT_CONFIG_GLOBAL"];
  await writeFile(
    gitConfigPath,
    "[user]\n\tname = API Tests\n\temail = api-tests@example.invalid\n",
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

describe("createProject", () => {
  it("creates a package directory from its name using the public API", async () => {
    const destinationParent = join(testRoot, "successful-package");
    const destination = join(destinationParent, project.name);
    await mkdir(destinationParent);

    const result = await createProject({
      project: { type: "package", ...project, destination: destinationParent },
      runtime: { name: "node" },
    });

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value).toMatchObject({
      destination,
      installCommand: "bun install",
      branch: "main",
      tag: "v0.0.0",
    });
    expect(result.value.fileCount).toBeGreaterThan(1);

    const packageJson = JSON.parse(await readFile(join(destination, "package.json"), "utf8"));

    expect(packageJson).toMatchObject({
      name: project.name,
      description: project.description,
      packageManager: "bun@1.4.4",
    });
    expect(await git(destination, "branch", "--show-current")).toBe("main");
    expect(await git(destination, "rev-list", "--count", "HEAD")).toBe("1");
    expect(await git(destination, "rev-parse", "v0.0.0")).toBe(result.value.commit);
    expect(await git(destination, "remote")).toBe("");
    expect(await git(destination, "status", "--porcelain")).toBe("");
    await expect(readdir(join(destination, "node_modules"))).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("returns an actionable configuration failure without touching the destination", async () => {
    const destination = join(testRoot, "invalid-config");
    const result = await createProject({
      project: { ...project, name: "Invalid Name", destination },
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        name: "ProjectCreationError",
        code: ProjectCreationErrorCode.InvalidConfiguration,
      },
    });

    if (!result.ok) {
      expect(result.error.message).toContain("project.name");
      expect(result.error.message).toContain("Correct these options");
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects Bun tools when neither the runtime nor package manager provides Bun", async () => {
    const destination = join(testRoot, "incompatible-tools");
    const result = await createProject({
      project: { type: "package", ...project, destination },
      runtime: { name: "node" },
      packageManager: { name: "pnpm" },
      tools: { formatter: "bun" },
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: ProjectCreationErrorCode.UnsupportedTool,
      },
    });

    if (!result.ok) {
      expect(result.error.message).toContain("Select Bun as the runtime or package manager");
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("creates a web project with its application and browser tooling", async () => {
    const name = "web-starter";
    const destinationParent = join(testRoot, "successful-web");
    const destination = join(destinationParent, name);
    await mkdir(destinationParent);

    const result = await createProject({
      project: {
        type: "web",
        name,
        description: "A web application generated by the public API.",
        destination: destinationParent,
      },
      runtime: { name: "node" },
    });

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.value).toMatchObject({
      destination,
      installCommand: "bun install",
      branch: "main",
      tag: "v0.0.0",
    });

    const packageJson = JSON.parse(await readFile(join(destination, "package.json"), "utf8"));
    expect(packageJson).toMatchObject({
      name,
      packageManager: "bun@1.4.4",
      scripts: {
        dev: "vite",
        build: "vite build",
        "stylelint:check": 'stylelint "src/**/*.css"',
        "stylelint:fix": 'stylelint "src/**/*.css" --fix',
        release: "semantic-release",
      },
    });
    expect(packageJson.devDependencies).toHaveProperty("vitest");
    expect(packageJson.dependencies).toMatchObject({
      preact: "^11.3.0",
      "wouter-preact": "^3.13.0",
    });

    const generatedFiles = await readdir(destination);
    expect(generatedFiles).toContain("AGENTS.md");
    expect(await readFile(join(destination, "AGENTS.md"), "utf8")).toContain("wouter-preact");
    expect(await readFile(join(destination, "src/App.tsx"), "utf8")).toContain(
      'from "wouter-preact"',
    );
    const webMessages = await readFile(join(destination, "src/i18n/web.ts"), "utf8");
    expect(webMessages).toContain("Opinionated TS");
    expect(webMessages).toContain("404");
    expect(
      await readFile(join(destination, "src/features/not-found/NotFoundPage.tsx"), "utf8"),
    ).toContain("messages.web.notFound.code");
    expect(await readFile(join(destination, "src/styles/global.css"), "utf8")).toContain(
      "light-dark(",
    );
    expect(await readFile(join(destination, "public/_redirects"), "utf8")).toBe(
      "/* /index.html 200\n",
    );
  });

  it("omits generated AGENTS.md when agent guidance is disabled", async () => {
    const name = "agent-guidance-disabled";
    const destinationParent = join(testRoot, "agent-guidance-disabled");
    const destination = join(destinationParent, name);
    await mkdir(destinationParent);

    const result = await createProject({
      project: { type: "package", name, destination: destinationParent },
      features: { agentGuidance: false },
    });

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(await readdir(destination)).not.toContain("AGENTS.md");
  });

  it("omits generated web AGENTS.md when agent guidance is disabled", async () => {
    const name = "web-agent-guidance-disabled";
    const destinationParent = join(testRoot, name);
    const destination = join(destinationParent, name);
    await mkdir(destinationParent);

    const result = await createProject({
      project: { type: "web", name, destination: destinationParent },
      features: { agentGuidance: false },
    });

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(await readdir(destination)).not.toContain("AGENTS.md");
  });

  it("rejects the unavailable desktop project type before generation", async () => {
    const type = "desktop";
    const destination = join(testRoot, `unavailable-${type}`);
    const result = await createProject({
      project: { type, ...project, destination },
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: ProjectCreationErrorCode.ProjectTypeUnavailable,
      },
    });

    if (!result.ok) {
      expect(result.error.message).toContain(type);
      expect(result.error.message).toContain('"package" or "web"');
    }

    await expect(readdir(destination)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects an existing package-name directory without changing its contents", async () => {
    const destinationParent = join(testRoot, "existing-package");
    const destination = join(destinationParent, project.name);
    await mkdir(destination, { recursive: true });
    await writeFile(join(destination, "keep.txt"), "preserve");

    const result = await createProject({
      project: { type: "package", ...project, destination: destinationParent },
    });

    expect(result).toMatchObject({
      ok: false,
      error: {
        code: ProjectCreationErrorCode.GenerationFailed,
      },
    });
    expect(await readdir(destination)).toEqual(["keep.txt"]);
    expect(await readFile(join(destination, "keep.txt"), "utf8")).toBe("preserve");
  });

  it("returns an actionable resource-composition failure", async () => {
    const composeSpy = vi.spyOn(composition, "composeProject").mockImplementation(() => {
      throw new composition.ProjectCompositionError(
        composition.ProjectCompositionErrorCode.ResourceConflict,
        "README.md",
      );
    });

    try {
      const result = await createProject(createConfig());

      expect(result).toMatchObject({
        ok: false,
        error: {
          code: ProjectCreationErrorCode.CompositionFailed,
        },
      });

      if (!result.ok) {
        expect(result.error.message).toContain("README.md");
        expect(result.error.message).toContain("explicit override");
      }
    } finally {
      composeSpy.mockRestore();
    }
  });

  it("returns an actionable generation failure", async () => {
    const generateSpy = vi.spyOn(generation, "generateProject").mockResolvedValue({
      ok: false,
      error: new generation.ProjectGenerationError(
        generation.ProjectGenerationErrorCode.GitInitializationFailed,
        join(testRoot, "git-failure"),
      ),
    });

    try {
      const result = await createProject(createConfig());

      expect(result).toMatchObject({
        ok: false,
        error: {
          code: ProjectCreationErrorCode.GenerationFailed,
        },
      });

      if (!result.ok) {
        expect(result.error.message).toContain("Verify Git is installed");
        expect(result.error.cause).toBeInstanceOf(generation.ProjectGenerationError);
      }
    } finally {
      generateSpy.mockRestore();
    }
  });
});
