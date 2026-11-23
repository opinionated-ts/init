import * as p from "@clack/prompts";
import { defineCommand, runMain, runCommand, renderUsage } from "citty";

import { loadProjectConfig, ProjectConfigFileError } from "@/config";
import { messages } from "@/i18n";
import { createProject } from "@/index";

import { cliVersion } from "./version";
import { promptForProjectConfig } from "./wizard";

export const cliCommand = defineCommand({
  meta: {
    name: "init",
    version: cliVersion,
    description: messages.cli.help.description,
  },
  args: {
    config: {
      type: "string",
      alias: "c",
      valueHint: "<path>",
      description: messages.cli.help.options.config,
    },
  },
  async run({ args }) {
    let config;

    if (args.config !== undefined) {
      try {
        config = await loadProjectConfig(args.config);
      } catch (cause) {
        p.log.error(
          cause instanceof ProjectConfigFileError
            ? cause.message
            : messages.cli.errors.creationFailed,
        );
        process.exitCode = 1;
        return;
      }
    } else {
      const wizard = await promptForProjectConfig();

      if (wizard.status === "cancelled") {
        return;
      }

      if (wizard.status === "unavailable") {
        process.exitCode = 1;
        return;
      }

      config = wizard.config;
    }

    const result = await createProject(config);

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

/** Runs the Citty command-line entry point, including built-in help and version flags. */
export function runCli() {
  return runMain(cliCommand);
}

/** Renders help text for consumers and tests without starting a prompt session. */
export function getCliUsage() {
  return renderUsage(cliCommand);
}

/** Runs a command with explicit arguments without depending on process.argv. */
export function executeCliArguments(rawArgs: string[]) {
  return runCommand(cliCommand, { rawArgs });
}
