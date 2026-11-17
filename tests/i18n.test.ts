import { describe, expect, it } from "vitest";

import { messages, type LocaleCatalog, type MessageKey } from "@/i18n";

function collectMessages(catalog: unknown): string[] {
  if (typeof catalog === "string") {
    return [catalog];
  }

  if (catalog === null || typeof catalog !== "object") {
    return [];
  }

  return Object.values(catalog).flatMap(collectMessages);
}

function readMessage(catalog: unknown, key: MessageKey): unknown {
  return key.split(".").reduce<unknown>((value, segment) => {
    if (value === null || typeof value !== "object") {
      return undefined;
    }

    return Object.entries(value).find(([name]) => name === segment)?.[1];
  }, catalog);
}

describe("English message catalog", () => {
  it("covers the initial CLI experience", () => {
    const requiredMessages: MessageKey[] = [
      "api.errors.invalidConfiguration",
      "api.errors.projectTypeUnavailable",
      "api.errors.unsupportedTool",
      "api.errors.composition.resourceConflict",
      "api.errors.generationFailure",
      "cli.welcome.title",
      "cli.prompts.projectType.message",
      "cli.prompts.runtime.message",
      "cli.prompts.packageName.message",
      "cli.prompts.packageDescription.message",
      "cli.prompts.license.message",
      "cli.prompts.tools.formatter.message",
      "cli.prompts.tools.linter.message",
      "cli.prompts.tools.testRunner.message",
      "cli.prompts.ecosystemPackages.message",
      "cli.prompts.features.releaseGithub.message",
      "cli.prompts.features.releaseNpm.message",
      "cli.prompts.prePush.message",
      "cli.help.options.config",
      "cli.results.installDependencies",
      "config.errors.invalidJson",
      "generation.status.completed",
      "generation.errors.destinationExists",
    ];

    const values = requiredMessages.map((key) => readMessage(messages, key));

    expect(values.every((value) => typeof value === "string" && value.trim().length > 0)).toBe(
      true,
    );
    expect(messages.cli.welcome.title).toBe("Create a new project");
    expect(messages.cli.prompts.license.options.none).toBe("No license");
  });

  it("contains only non-empty message strings", () => {
    const messageValues = collectMessages(messages satisfies LocaleCatalog);

    expect(messageValues.length).toBeGreaterThan(0);
    expect(messageValues.every((message) => message.trim().length > 0)).toBe(true);
  });
});
