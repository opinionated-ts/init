import type { ArgsDef, ParsedArgs } from "citty";

import type { ProjectConfigInput } from "@/config";

import {
  formatterNames,
  licenseNames,
  linterNames,
  packageManagerNames,
  prePushOptions,
  projectTypes,
  runtimeNames,
  testRunnerNames,
} from "@/config/schema";
import { isEcosystemPackageName, type EcosystemPackageName } from "@/ecosystem/catalog";
import { messages } from "@/i18n";

export const cliArguments = {
  "project-type": {
    type: "enum",
    options: [...projectTypes],
    description: messages.cli.help.options.projectType,
  },
  name: {
    type: "string",
    valueHint: "<name>",
    alias: ["n"],
    description: messages.cli.help.options.name,
  },
  description: {
    type: "string",
    valueHint: "<text>",
    description: messages.cli.help.options.description,
  },
  destination: {
    type: "string",
    valueHint: "<path>",
    alias: ["d"],
    description: messages.cli.help.options.destination,
  },
  license: {
    type: "enum",
    options: [...licenseNames],
    description: messages.cli.help.options.license,
  },
  runtime: {
    type: "enum",
    options: [...runtimeNames],
    description: messages.cli.help.options.runtime,
  },
  "runtime-version": {
    type: "string",
    valueHint: "<version>",
    description: messages.cli.help.options.runtimeVersion,
  },
  "package-manager": {
    type: "enum",
    options: [...packageManagerNames],
    description: messages.cli.help.options.packageManager,
  },
  "package-manager-version": {
    type: "string",
    valueHint: "<version>",
    description: messages.cli.help.options.packageManagerVersion,
  },
  formatter: {
    type: "enum",
    options: [...formatterNames],
    description: messages.cli.help.options.formatter,
  },
  linter: {
    type: "enum",
    options: [...linterNames],
    description: messages.cli.help.options.linter,
  },
  "test-runner": {
    type: "enum",
    options: [...testRunnerNames],
    description: messages.cli.help.options.testRunner,
  },
  "type-check": {
    type: "boolean",
    description: messages.cli.help.options.typeCheck,
    negativeDescription: messages.cli.help.options.noTypeCheck,
  },
  "agent-guidance": {
    type: "boolean",
    description: messages.cli.help.options.agentGuidance,
    negativeDescription: messages.cli.help.options.noAgentGuidance,
  },
  cspell: {
    type: "boolean",
    description: messages.cli.help.options.cspell,
    negativeDescription: messages.cli.help.options.noCspell,
  },
  commitlint: {
    type: "boolean",
    description: messages.cli.help.options.commitlint,
    negativeDescription: messages.cli.help.options.noCommitlint,
  },
  lefthook: {
    type: "boolean",
    description: messages.cli.help.options.lefthook,
    negativeDescription: messages.cli.help.options.noLefthook,
  },
  "github-release": {
    type: "boolean",
    description: messages.cli.help.options.githubRelease,
    negativeDescription: messages.cli.help.options.noGithubRelease,
  },
  "npm-publish": {
    type: "boolean",
    description: messages.cli.help.options.npmPublish,
    negativeDescription: messages.cli.help.options.noNpmPublish,
  },
  "pre-push": {
    type: "enum",
    options: [...prePushOptions],
    description: messages.cli.help.options.prePush,
  },
  "ecosystem-packages": {
    type: "string",
    valueHint: "<names>",
    description: messages.cli.help.options.ecosystemPackages,
  },
  interactive: {
    type: "boolean",
    default: true,
    description: messages.cli.help.options.interactive,
    negativeDescription: messages.cli.help.options.noInteractive,
  },
} satisfies ArgsDef;

export type CliArguments = ParsedArgs<typeof cliArguments>;

function parseEcosystemPackages(value: string | undefined): EcosystemPackageName[] | undefined {
  if (value === undefined) {
    return undefined;
  }

  return value
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => {
      if (!isEcosystemPackageName(name)) {
        throw new Error(messages.cli.errors.unknownEcosystemPackage(name));
      }

      return name;
    });
}

export type PartialProjectConfigInput = Omit<ProjectConfigInput, "project"> & {
  project: Partial<ProjectConfigInput["project"]>;
};

/** Maps supplied Citty arguments without applying defaults or discarding partial input. */
export function createProjectConfigFromArgs(args: CliArguments): PartialProjectConfigInput {
  return {
    project: {
      type: args["project-type"],
      name: args.name,
      description: args.description,
      destination: args.destination,
      license: args.license,
    },
    runtime: {
      name: args.runtime,
      version: args["runtime-version"],
    },
    packageManager: {
      name: args["package-manager"],
      version: args["package-manager-version"],
    },
    tools: {
      formatter: args.formatter,
      linter: args.linter,
      testRunner: args["test-runner"],
    },
    features: {
      typeCheck: args["type-check"],
      agentGuidance: args["agent-guidance"],
      cspell: args.cspell,
      commitlint: args.commitlint,
      lefthook: args.lefthook,
      release: {
        github: args["github-release"],
        npm: args["npm-publish"],
      },
    },
    validation: {
      prePush: args["pre-push"],
    },
    ecosystemPackages: parseEcosystemPackages(args["ecosystem-packages"]),
  };
}
