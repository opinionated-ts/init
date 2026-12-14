import * as p from "@clack/prompts";
import { defineCommand, runMain, runCommand, renderUsage } from "citty";

import type { ProjectConfigInput } from "@/config";

import { messages } from "@/i18n";
import { createProject } from "@/index";

import { cliArguments, createProjectConfigFromArgs } from "./arguments";
import { cliVersion } from "./version";

export const cliCommand = defineCommand({
  meta: {
    name: "init",
    version: cliVersion,
    description: messages.cli.help.description,
  },
  args: cliArguments,
  async run({ args, data }) {
    const config = createProjectConfigFromArgs(args);

    if (config.project.name === undefined) {
      if (args.interactive === false || !(data?.isInteractive ?? hasInteractiveTerminal())) {
        p.log.error(messages.cli.errors.missingProjectName);
        process.exitCode = 1;
        return;
      }

      p.intro(messages.cli.welcome.title);
      const name = await p.text({
        message: messages.cli.prompts.packageName.message,
        placeholder: messages.cli.prompts.packageName.placeholder,
        validate: (value) =>
          !value || value.trim().length === 0
            ? messages.cli.prompts.packageName.required
            : undefined,
      });

      if (p.isCancel(name)) {
        p.cancel(messages.common.status.cancelled);
        return;
      }

      config.project.name = name;
    }

    const result = await createProject(config as ProjectConfigInput);

    if (!result.ok) {
      p.log.error(result.error.message);
      process.exitCode = 1;
      return;
    }

    p.log.success(`${messages.cli.results.createdAt} ${result.value.destination}`);
    p.note(result.value.installCommand, messages.cli.results.installCommand);
    p.outro(messages.cli.results.completed);
  },
});

/** Returns whether both standard streams are attached to an interactive terminal or PTY. */
export function hasInteractiveTerminal(): boolean {
  return process.stdin.isTTY === true && process.stdout.isTTY === true;
}

/** Runs the Citty command-line entry point, including built-in help and version flags. */
export function runCli() {
  return runMain(cliCommand);
}

/** Renders help text for consumers and tests without starting a prompt session. */
export function getCliUsage() {
  return renderUsage(cliCommand);
}

/** Runs a command with explicit arguments and an injectable terminal capability for tests. */
export function executeCliArguments(rawArgs: string[], isInteractive = hasInteractiveTerminal()) {
  return runCommand(cliCommand, { rawArgs, data: { isInteractive } });
}
