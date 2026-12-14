import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
import { normalizeProjectConfig } from "@/config";
import { messages } from "@/i18n";

const generatedProject = {
  destination: "./generated-package",
  fileCount: 12,
  installCommand: "pnpm install",
  branch: "main",
  commit: "1234567890abcdef",
  tag: "v0.0.0",
};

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

describe("Citty CLI command", () => {
  it("declares version metadata and exposes the supported configuration arguments", async () => {
    const usage = await getCliUsage();

    expect(cliCommand.meta).toMatchObject({
      name: "init",
      version: cliVersion,
    });
    expect(usage).toContain("--project-type");
    expect(usage).toContain("--name");
    expect(usage).toContain("--description");
    expect(usage).toContain("--license");
    expect(usage).toContain("--runtime-version");
    expect(usage).toContain("--package-manager-version");
    expect(usage).toContain("--no-type-check");
    expect(usage).toContain("--no-github-release");
    expect(usage).toContain("--ecosystem-packages");
    expect(usage).not.toContain("--config");
  });

  it("maps every supported CLI option into the shared configuration contract", async () => {
    await executeCliArguments([
      "--project-type",
      "package",
      "--name",
      "cli-package",
      "--description",
      "Configured through CLI arguments.",
      "--destination",
      "./output",
      "--license",
      "Apache-2.0",
      "--runtime",
      "node",
      "--runtime-version",
      "27.0.0",
      "--package-manager",
      "bun",
      "--package-manager-version",
      "1.5.0",
      "--formatter",
      "oxfmt",
      "--linter",
      "oxlint",
      "--test-runner",
      "vitest",
      "--no-type-check",
      "--cspell",
      "--no-commitlint",
      "--lefthook",
      "--no-github-release",
      "--npm-publish",
      "--pre-push",
      "coverage",
      "--ecosystem-packages",
      "@opinionated-ts/result",
    ]);

    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        project: {
          type: "package",
          name: "cli-package",
          description: "Configured through CLI arguments.",
          destination: "./output",
          license: "Apache-2.0",
        },
        runtime: { name: "node", version: "27.0.0" },
        packageManager: { name: "bun", version: "1.5.0" },
        tools: {
          formatter: "oxfmt",
          linter: "oxlint",
          testRunner: "vitest",
        },
        features: {
          typeCheck: false,
          cspell: true,
          commitlint: false,
          lefthook: true,
          release: { github: false, npm: true },
        },
        validation: { prePush: "coverage" },
        ecosystemPackages: ["@opinionated-ts/result"],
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

  it("allows description to be omitted and applies the default license", async () => {
    await executeCliArguments(["--name", "minimal-cli-package"]);

    const input = createProject.mock.calls[0]?.[0];
    const config = normalizeProjectConfig(input);

    expect(config.project.description).toBeUndefined();
    expect(config.project.license).toBe("none");
    expect(config.project.name).toBe("minimal-cli-package");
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

  it("creates package projects from the interactive wizard using the current defaults", async () => {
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

    await executeCliArguments(["--name", "api-failure"]);

    expect(clack.log.error).toHaveBeenCalledWith("The destination is not empty.");
    expect(clack.log.success).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
