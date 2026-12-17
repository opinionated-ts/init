import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const promptCalls = vi.hoisted(() => [] as string[]);

const clack = vi.hoisted(() => ({
  intro: vi.fn(),
  outro: vi.fn(),
  note: vi.fn(),
  cancel: vi.fn(),
  isCancel: vi.fn((value: unknown) => typeof value === "symbol"),
  select: vi.fn(),
  text: vi.fn(),
  confirm: vi.fn(),
  multiselect: vi.fn(),
  log: {
    error: vi.fn(),
    warn: vi.fn(),
    success: vi.fn(),
  },
}));

const createProject = vi.hoisted(() => vi.fn());

vi.mock("@clack/prompts", () => ({
  ...clack,
  select: vi.fn((options) => {
    promptCalls.push(options.message);
    return clack.select(options);
  }),
  text: vi.fn((options) => {
    promptCalls.push(options.message);
    return clack.text(options);
  }),
  confirm: vi.fn((options) => {
    promptCalls.push(options.message);
    return clack.confirm(options);
  }),
  multiselect: vi.fn((options) => {
    promptCalls.push(options.message);
    return clack.multiselect(options);
  }),
}));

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
  promptCalls.length = 0;
  process.exitCode = 0;
  createProject.mockResolvedValue({ ok: true, value: generatedProject });
});

afterEach(() => {
  process.exitCode = 0;
});

describe("Citty CLI command", () => {
  it("declares version metadata and exposes supported configuration arguments", async () => {
    const usage = await getCliUsage();

    expect(cliCommand.meta).toMatchObject({ name: "init", version: cliVersion });
    expect(usage).toContain("--project-type");
    expect(usage).toContain("--name");
    expect(usage).toContain("--description");
    expect(usage).toContain("--license");
    expect(usage).toContain("--runtime-version");
    expect(usage).toContain("--package-manager-version");
    expect(usage).toContain("--no-type-check");
    expect(usage).toContain("--agent-guidance");
    expect(usage).toContain("--no-agent-guidance");
    expect(usage).toContain("--no-github-release");
    expect(usage).toContain("--ecosystem-packages");
    expect(usage).toContain("--no-interactive");
    expect(usage).not.toContain("--config");
  });

  it("enables generated agent guidance when requested explicitly", async () => {
    await executeCliArguments(
      [
        "--project-type",
        "package",
        "--name",
        "guided-package",
        "--agent-guidance",
        "--no-interactive",
      ],
      true,
    );

    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        project: expect.objectContaining({ name: "guided-package" }),
        features: expect.objectContaining({ agentGuidance: true }),
      }),
    );
  });

  it("maps every supported CLI option into the shared configuration contract", async () => {
    await executeCliArguments(
      [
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
        "--no-agent-guidance",
        "--cspell",
        "--no-commitlint",
        "--lefthook",
        "--no-github-release",
        "--npm-publish",
        "--pre-push",
        "coverage",
        "--ecosystem-packages",
        "@opinionated-ts/result",
      ],
      true,
    );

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
        tools: { formatter: "oxfmt", linter: "oxlint", testRunner: "vitest" },
        features: {
          typeCheck: false,
          agentGuidance: false,
          cspell: true,
          commitlint: false,
          lefthook: true,
          release: { github: false, npm: true },
        },
        validation: { prePush: "coverage" },
        ecosystemPackages: ["@opinionated-ts/result"],
      }),
    );
    expect(clack.text).not.toHaveBeenCalled();
    expect(clack.select).not.toHaveBeenCalled();
    expect(clack.multiselect).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });

  it("skips the wizard when the required name is supplied, even with a TTY", async () => {
    await executeCliArguments(["--name", "minimal-cli-package"], true);

    const config = normalizeProjectConfig(createProject.mock.calls[0]?.[0]);

    expect(config.project.description).toBeUndefined();
    expect(config.project.license).toBe("none");
    expect(config.project.name).toBe("minimal-cli-package");
    expect(promptCalls).toEqual([]);
  });

  it("fails without prompting when no interactive terminal is available", async () => {
    await executeCliArguments(["--runtime", "node", "--license", "MIT"], false);

    expect(createProject).not.toHaveBeenCalled();
    expect(promptCalls).toEqual([]);
    expect(clack.log.error).toHaveBeenCalledWith(messages.cli.errors.missingProjectName);
    expect(messages.cli.errors.missingProjectName).toContain("--name");
    expect(process.exitCode).toBe(1);
  });

  it("respects --no-interactive even when a TTY is available", async () => {
    await executeCliArguments(["--no-interactive"], true);

    expect(createProject).not.toHaveBeenCalled();
    expect(promptCalls).toEqual([]);
    expect(clack.log.error).toHaveBeenCalledWith(messages.cli.errors.missingProjectName);
    expect(process.exitCode).toBe(1);
  });

  it("runs the four-step wizard and keeps ecosystem packages as its final prompt", async () => {
    clack.select.mockResolvedValueOnce("package").mockResolvedValueOnce("bun");
    clack.text.mockResolvedValueOnce("wizard-package");
    clack.multiselect.mockResolvedValueOnce([]).mockResolvedValueOnce(["@opinionated-ts/result"]);

    await executeCliArguments([], true);

    expect(clack.select).toHaveBeenCalledTimes(2);
    expect(clack.select.mock.calls[0]?.[0]).toMatchObject({
      message: messages.cli.prompts.projectType.message,
      options: [{ value: "package" }, { value: "web" }],
    });
    expect(clack.text).toHaveBeenCalledTimes(1);
    expect(clack.text.mock.calls[0]?.[0].message).toBe(messages.cli.prompts.packageName.message);
    expect(clack.select.mock.calls[1]?.[0].message).toBe(messages.cli.prompts.runtime.message);
    expect(clack.note).toHaveBeenCalledWith(
      expect.stringContaining("Package manager: bun"),
      messages.cli.prompts.defaults.title("Bun"),
    );
    expect(clack.multiselect.mock.calls[0]?.[0]).toMatchObject({
      message: messages.cli.prompts.customization.message,
      initialValues: [],
      required: false,
    });
    expect(clack.multiselect.mock.calls[1]?.[0].message).toBe(
      messages.cli.prompts.ecosystemPackages.message,
    );
    expect(
      clack.multiselect.mock.calls[1]?.[0].options.map((option: { value: string }) => option.value),
    ).toContain("@opinionated-ts/error-factory");
    expect(clack.multiselect.mock.calls[1]?.[0].initialValues).toEqual(["@opinionated-ts/result"]);
    expect(promptCalls.at(-1)).toBe(messages.cli.prompts.ecosystemPackages.message);
    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        project: { type: "package", name: "wizard-package" },
        runtime: { name: "bun" },
        ecosystemPackages: ["@opinionated-ts/result"],
      }),
    );
    const config = normalizeProjectConfig(createProject.mock.calls[0]?.[0]);
    expect(config.project.description).toBeUndefined();
    expect(config.project.license).toBe("none");
    expect(config.tools).toEqual({ formatter: "bun", linter: "bun", testRunner: "bun" });
    expect(config.features.typeCheck).toBe(true);
  });

  it("prompts only for selected customizations and keeps the package picker last", async () => {
    clack.select
      .mockResolvedValueOnce("package")
      .mockResolvedValueOnce("bun")
      .mockResolvedValueOnce("pnpm")
      .mockResolvedValueOnce("oxlint")
      .mockResolvedValueOnce("vitest");
    clack.text.mockResolvedValueOnce("custom-package");
    clack.confirm.mockResolvedValueOnce(false).mockResolvedValueOnce(false);
    clack.multiselect
      .mockResolvedValueOnce([
        "packageManager",
        "linter",
        "typeCheck",
        "testRunner",
        "agentGuidance",
      ])
      .mockResolvedValueOnce(["@opinionated-ts/result"]);

    await executeCliArguments([], true);

    expect(clack.select).toHaveBeenCalledTimes(5);
    expect(clack.confirm).toHaveBeenCalledTimes(2);
    expect(clack.confirm.mock.calls[0]?.[0]).toMatchObject({
      message: messages.cli.prompts.tools.typeCheck.message,
      initialValue: true,
    });
    expect(clack.confirm.mock.calls[1]?.[0]).toMatchObject({
      message: messages.cli.prompts.tools.agentGuidance.message,
      initialValue: true,
    });
    expect(clack.select.mock.calls[2]?.[0]).toMatchObject({
      message: messages.cli.prompts.tools.packageManager.message,
      initialValue: "bun",
    });
    expect(clack.select.mock.calls[3]?.[0].message).toBe(messages.cli.prompts.tools.linter.message);
    expect(clack.select.mock.calls[4]?.[0].message).toBe(
      messages.cli.prompts.tools.testRunner.message,
    );
    expect(
      clack.multiselect.mock.calls[0]?.[0].options.map((option: { value: string }) => option.value),
    ).toEqual([
      "packageManager",
      "formatter",
      "linter",
      "typeCheck",
      "testRunner",
      "agentGuidance",
    ]);
    expect(promptCalls.at(-1)).toBe(messages.cli.prompts.ecosystemPackages.message);
    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        packageManager: expect.objectContaining({ name: "pnpm" }),
        tools: expect.objectContaining({ linter: "oxlint", testRunner: "vitest" }),
        features: expect.objectContaining({ typeCheck: false, agentGuidance: false }),
      }),
    );
  });

  it("preserves CLI description and license and skips already configured customizations", async () => {
    clack.text.mockResolvedValueOnce("partial-cli-package");
    clack.select.mockResolvedValueOnce("package").mockResolvedValueOnce("oxlint");
    clack.multiselect.mockResolvedValueOnce(["linter"]).mockResolvedValueOnce([]);

    await executeCliArguments(
      [
        "--runtime",
        "node",
        "--description",
        "Provided through CLI.",
        "--license",
        "MIT",
        "--formatter",
        "oxfmt",
        "--no-type-check",
      ],
      true,
    );

    expect(clack.select).toHaveBeenCalledTimes(2);
    expect(clack.select.mock.calls[0]?.[0].message).toBe(messages.cli.prompts.projectType.message);
    expect(clack.select.mock.calls[1]?.[0].message).toBe(messages.cli.prompts.tools.linter.message);
    expect(clack.confirm).not.toHaveBeenCalled();
    expect(
      clack.multiselect.mock.calls[0]?.[0].options.map((option: { value: string }) => option.value),
    ).toEqual(["packageManager", "linter", "testRunner", "agentGuidance"]);
    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        project: expect.objectContaining({
          type: "package",
          name: "partial-cli-package",
          description: "Provided through CLI.",
          license: "MIT",
        }),
        runtime: expect.objectContaining({ name: "node" }),
        tools: expect.objectContaining({ formatter: "oxfmt", linter: "oxlint" }),
        features: expect.objectContaining({ typeCheck: false }),
        ecosystemPackages: [],
      }),
    );
  });

  it("preserves runtime compatibility filtering for ecosystem package choices", async () => {
    clack.text.mockResolvedValueOnce("node-package");
    clack.select.mockResolvedValueOnce("node");
    clack.multiselect.mockResolvedValueOnce([]).mockResolvedValueOnce([]);

    await executeCliArguments(["--project-type", "package"], true);

    const ecosystemOptions = clack.multiselect.mock.calls[1]?.[0].options;

    expect(ecosystemOptions.map((option: { value: string }) => option.value)).toEqual([
      "@opinionated-ts/result",
    ]);
    expect(clack.note).toHaveBeenCalledWith(
      expect.stringContaining("Package manager: bun"),
      messages.cli.prompts.defaults.title("Node.js"),
    );
    expect(clack.multiselect.mock.calls[1]?.[0].initialValues).toEqual(["@opinionated-ts/result"]);
  });

  it("stops without creating a project when the user cancels a wizard prompt", async () => {
    clack.select.mockResolvedValueOnce(Symbol.for("cancel"));

    await executeCliArguments([], true);

    expect(clack.cancel).toHaveBeenCalledWith(messages.common.status.cancelled);
    expect(createProject).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });

  it("rejects ecosystem package names outside the catalog", async () => {
    await expect(
      executeCliArguments(
        ["--name", "invalid-package", "--ecosystem-packages", "@unknown/package"],
        false,
      ),
    ).rejects.toThrow(messages.cli.errors.unknownEcosystemPackage("@unknown/package"));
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
