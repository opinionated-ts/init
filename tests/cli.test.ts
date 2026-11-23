import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const clack = vi.hoisted(() => ({
  intro: vi.fn(),
  outro: vi.fn(),
  note: vi.fn(),
  cancel: vi.fn(),
  isCancel: vi.fn((value: unknown) => typeof value === "symbol"),
  select: vi.fn(),
  text: vi.fn(),
  multiselect: vi.fn(),
  log: {
    error: vi.fn(),
    warn: vi.fn(),
    success: vi.fn(),
  },
}));

const createProject = vi.hoisted(() => vi.fn());

vi.mock("@clack/prompts", () => clack);
vi.mock("@/index", () => ({ createProject }));

import { cliCommand, executeCliArguments, getCliUsage } from "@/cli";
import { cliVersion } from "@/cli/version";
import { messages } from "@/i18n";

let testRoot = "";

const generatedProject = {
  destination: "./generated-package",
  fileCount: 12,
  installCommand: "pnpm install",
  branch: "main",
  commit: "1234567890abcdef",
  tag: "v0.0.0",
};

beforeAll(async () => {
  testRoot = await mkdtemp(join(tmpdir(), "opinionated-ts-cli-"));
});

afterAll(async () => {
  await rm(testRoot, { recursive: true, force: true });
});

beforeEach(() => {
  vi.clearAllMocks();
  process.exitCode = 0;
  createProject.mockResolvedValue({
    ok: true,
    value: generatedProject,
  });
});

afterEach(() => {
  process.exitCode = 0;
});

async function writeConfig(name: string, value: unknown): Promise<string> {
  const path = join(testRoot, name);
  await writeFile(path, JSON.stringify(value), "utf8");
  return path;
}

describe("Citty CLI command", () => {
  it("declares version metadata and describes the JSON configuration option", async () => {
    const usage = await getCliUsage();

    expect(cliCommand.meta).toMatchObject({
      name: "init",
      version: cliVersion,
    });
    expect(usage).toContain("--config");
    expect(usage).toContain(messages.cli.help.options.config);
  });

  it("loads JSON configuration without prompts and prints the install command", async () => {
    const path = await writeConfig("valid.json", {
      project: {
        type: "package",
        name: "json-package",
        description: "Created without prompts.",
      },
      runtime: { name: "node", version: "27.1.0" },
      packageManager: { name: "bun", version: "1.5.0" },
      features: {
        cspell: false,
        release: {
          github: false,
          npm: false,
        },
      },
    });

    await executeCliArguments(["--config", path]);

    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        project: {
          type: "package",
          name: "json-package",
          description: "Created without prompts.",
          destination: ".",
          license: "none",
        },
        runtime: {
          name: "node",
          version: "27.1.0",
        },
        packageManager: {
          name: "bun",
          version: "1.5.0",
        },
        features: expect.objectContaining({
          cspell: false,
          release: {
            github: false,
            npm: false,
          },
        }),
      }),
    );
    expect(clack.select).not.toHaveBeenCalled();
    expect(clack.text).not.toHaveBeenCalled();
    expect(clack.multiselect).not.toHaveBeenCalled();
    expect(clack.log.success).toHaveBeenCalledWith(
      `${messages.cli.results.createdAt} ${generatedProject.destination}`,
    );
    expect(clack.note).toHaveBeenCalledWith(
      generatedProject.installCommand,
      messages.cli.results.installCommand,
    );
    expect(process.exitCode).toBe(0);
  });

  it("reports missing JSON files without starting the wizard", async () => {
    await executeCliArguments(["--config", join(testRoot, "missing.json")]);

    expect(createProject).not.toHaveBeenCalled();
    expect(clack.select).not.toHaveBeenCalled();
    expect(clack.log.error).toHaveBeenCalledWith(expect.stringContaining("missing.json"));
    expect(process.exitCode).toBe(1);
  });

  it("reports malformed JSON without calling the creation API", async () => {
    const path = join(testRoot, "malformed.json");
    await writeFile(path, "{", "utf8");

    await executeCliArguments(["--config", path]);

    expect(createProject).not.toHaveBeenCalled();
    expect(clack.log.error).toHaveBeenCalledWith(messages.config.errors.invalidJson);
    expect(process.exitCode).toBe(1);
  });

  it("reports configuration schema issues without starting the wizard", async () => {
    const path = await writeConfig("invalid-shape.json", {
      project: {
        type: "package",
        name: "Invalid Name",
        description: "Invalid package name.",
      },
    });

    await executeCliArguments(["--config", path]);

    expect(createProject).not.toHaveBeenCalled();
    expect(clack.log.error).toHaveBeenCalledWith(expect.stringContaining("project.name"));
    expect(process.exitCode).toBe(1);
  });

  it.each(["web", "desktop"] as const)(
    "keeps %s visible and stops without falling back to package",
    async (projectType) => {
      clack.select.mockResolvedValueOnce(projectType);

      await executeCliArguments([]);

      const firstPrompt = clack.select.mock.calls[0]?.[0];

      expect(firstPrompt.options.map(({ value }: { value: string }) => value)).toEqual([
        "package",
        "web",
        "desktop",
      ]);
      expect(firstPrompt.initialValue).toBe("package");
      expect(createProject).not.toHaveBeenCalled();
      expect(clack.log.warn).toHaveBeenCalledWith(expect.stringContaining(projectType));
      expect(process.exitCode).toBe(1);
    },
  );

  it("creates package projects from the interactive wizard using recommended defaults", async () => {
    clack.select
      .mockResolvedValueOnce("package")
      .mockResolvedValueOnce("node")
      .mockResolvedValueOnce("none")
      .mockResolvedValueOnce("oxfmt")
      .mockResolvedValueOnce("oxlint")
      .mockResolvedValueOnce("vitest");
    clack.text
      .mockResolvedValueOnce("wizard-package")
      .mockResolvedValueOnce("Created through the interactive wizard.");
    clack.multiselect.mockResolvedValueOnce(["@opinionated-ts/result"]);

    await executeCliArguments([]);

    expect(createProject).toHaveBeenCalledWith({
      project: {
        type: "package",
        name: "wizard-package",
        description: "Created through the interactive wizard.",
        license: "none",
      },
      runtime: { name: "node" },
      tools: {
        formatter: "oxfmt",
        linter: "oxlint",
        testRunner: "vitest",
      },
      ecosystemPackages: ["@opinionated-ts/result"],
    });
    expect(clack.select.mock.calls[1]?.[0].initialValue).toBe("bun");
    expect(clack.select.mock.calls[2]?.[0].initialValue).toBe("none");
    expect(clack.select.mock.calls[3]?.[0].initialValue).toBe("oxfmt");
    expect(clack.select.mock.calls[4]?.[0].initialValue).toBe("oxlint");
    expect(clack.select.mock.calls[5]?.[0].initialValue).toBe("vitest");
    expect(clack.multiselect.mock.calls[0]?.[0].initialValues).toEqual(["@opinionated-ts/result"]);
    expect(clack.note).toHaveBeenCalledWith(
      generatedProject.installCommand,
      messages.cli.results.installCommand,
    );
    expect(process.exitCode).toBe(0);
  });

  it("stops the wizard when the user cancels a prompt", async () => {
    clack.select.mockResolvedValueOnce("package").mockResolvedValueOnce(Symbol.for("cancel"));

    await executeCliArguments([]);

    expect(clack.cancel).toHaveBeenCalledWith(messages.common.status.cancelled);
    expect(createProject).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });

  it("reports API failures and does not display a success message", async () => {
    createProject.mockResolvedValueOnce({
      ok: false,
      error: new Error("The destination is not empty."),
    });

    const path = await writeConfig("api-failure.json", {
      project: {
        type: "package",
        name: "api-failure",
        description: "A generated package.",
      },
    });

    await executeCliArguments(["--config", path]);

    expect(clack.log.error).toHaveBeenCalledWith("The destination is not empty.");
    expect(clack.log.success).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
