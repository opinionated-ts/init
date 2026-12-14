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
    expect(usage).toContain("--no-github-release");
    expect(usage).toContain("--ecosystem-packages");
    expect(usage).toContain("--no-interactive");
    expect(usage).not.toContain("--config");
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

  it("skips all prompts when the required name is supplied, even with a TTY", async () => {
    await executeCliArguments(["--name", "minimal-cli-package"], true);

    const config = normalizeProjectConfig(createProject.mock.calls[0]?.[0]);

    expect(config.project.description).toBeUndefined();
    expect(config.project.license).toBe("none");
    expect(config.project.name).toBe("minimal-cli-package");
    expect(clack.intro).not.toHaveBeenCalled();
    expect(clack.text).not.toHaveBeenCalled();
    expect(clack.select).not.toHaveBeenCalled();
    expect(clack.multiselect).not.toHaveBeenCalled();
  });

  it("fails without prompting when no interactive terminal is available", async () => {
    await executeCliArguments(["--runtime", "node", "--license", "MIT"], false);

    expect(createProject).not.toHaveBeenCalled();
    expect(clack.intro).not.toHaveBeenCalled();
    expect(clack.text).not.toHaveBeenCalled();
    expect(clack.select).not.toHaveBeenCalled();
    expect(clack.log.error).toHaveBeenCalledWith(messages.cli.errors.missingProjectName);
    expect(messages.cli.errors.missingProjectName).toContain("--name");
    expect(process.exitCode).toBe(1);
  });

  it("respects --no-interactive even when a TTY is available", async () => {
    await executeCliArguments(["--no-interactive"], true);

    expect(createProject).not.toHaveBeenCalled();
    expect(clack.text).not.toHaveBeenCalled();
    expect(clack.log.error).toHaveBeenCalledWith(messages.cli.errors.missingProjectName);
    expect(process.exitCode).toBe(1);
  });

  it("prompts only for the missing name and preserves all supplied arguments", async () => {
    clack.text.mockResolvedValueOnce("interactive-name");

    await executeCliArguments(
      [
        "--runtime",
        "node",
        "--license",
        "MIT",
        "--description",
        "Provided on the command line.",
        "--no-type-check",
      ],
      true,
    );

    expect(clack.text).toHaveBeenCalledTimes(1);
    expect(clack.text.mock.calls[0]?.[0].message).toBe(messages.cli.prompts.packageName.message);
    expect(clack.select).not.toHaveBeenCalled();
    expect(clack.multiselect).not.toHaveBeenCalled();
    expect(createProject).toHaveBeenCalledWith(
      expect.objectContaining({
        project: {
          type: undefined,
          name: "interactive-name",
          description: "Provided on the command line.",
          destination: undefined,
          license: "MIT",
        },
        runtime: { name: "node", version: undefined },
        features: expect.objectContaining({ typeCheck: false }),
      }),
    );
    expect(process.exitCode).toBe(0);
  });

  it("stops without creating a project when the user cancels the missing-name prompt", async () => {
    clack.text.mockResolvedValueOnce(Symbol.for("cancel"));

    await executeCliArguments([], true);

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
