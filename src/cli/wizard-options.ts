import type { ProjectConfigInput } from "@/config";

import {
  formatterNames,
  linterNames,
  packageManagerNames,
  supportedProjectTypes,
  testRunnerNames,
} from "@/config/schema";
import {
  ecosystemPackageCatalog,
  getEcosystemPackageChoices,
  type EcosystemPackageName,
  type EcosystemRuntime,
} from "@/ecosystem/catalog";
import { messages } from "@/i18n";

type PackageManager = NonNullable<NonNullable<ProjectConfigInput["packageManager"]>["name"]>;
type Formatter = NonNullable<NonNullable<ProjectConfigInput["tools"]>["formatter"]>;
type Linter = NonNullable<NonNullable<ProjectConfigInput["tools"]>["linter"]>;
type TestRunner = NonNullable<NonNullable<ProjectConfigInput["tools"]>["testRunner"]>;

export type WizardCustomization =
  | "packageManager"
  | "formatter"
  | "linter"
  | "typeCheck"
  | "testRunner"
  | "agentGuidance";

export const projectTypeOptions = supportedProjectTypes.map((value) => ({
  value,
  label: messages.cli.prompts.projectType.options[value].label,
  hint: messages.cli.prompts.projectType.options[value].hint,
}));

export const runtimeOptions = [
  { value: "bun", label: messages.cli.prompts.runtime.options.bun },
  { value: "node", label: messages.cli.prompts.runtime.options.node },
] satisfies { value: EcosystemRuntime; label: string }[];

export const packageManagerOptions = packageManagerNames.map((value) => ({
  value: value satisfies PackageManager,
  label: messages.cli.prompts.tools.packageManager.options[value],
}));

export const formatterOptions = formatterNames.map((value) => ({
  value: value satisfies Formatter,
  label: messages.cli.prompts.tools.formatter.options[value],
}));

export const linterOptions = linterNames.map((value) => ({
  value: value satisfies Linter,
  label: messages.cli.prompts.tools.linter.options[value],
}));

export const testRunnerOptions = testRunnerNames.map((value) => ({
  value: value satisfies TestRunner,
  label: messages.cli.prompts.tools.testRunner.options[value],
}));

export const customizationOptions = [
  {
    value: "packageManager",
    label: messages.cli.prompts.customization.options.packageManager.label,
    hint: messages.cli.prompts.customization.options.packageManager.hint,
  },
  {
    value: "formatter",
    label: messages.cli.prompts.customization.options.formatter.label,
    hint: messages.cli.prompts.customization.options.formatter.hint,
  },
  {
    value: "linter",
    label: messages.cli.prompts.customization.options.linter.label,
    hint: messages.cli.prompts.customization.options.linter.hint,
  },
  {
    value: "typeCheck",
    label: messages.cli.prompts.customization.options.typeCheck.label,
    hint: messages.cli.prompts.customization.options.typeCheck.hint,
  },
  {
    value: "testRunner",
    label: messages.cli.prompts.customization.options.testRunner.label,
    hint: messages.cli.prompts.customization.options.testRunner.hint,
  },
  {
    value: "agentGuidance",
    label: messages.cli.prompts.customization.options.agentGuidance.label,
    hint: messages.cli.prompts.customization.options.agentGuidance.hint,
  },
] satisfies { value: WizardCustomization; label: string; hint: string }[];

export function getEcosystemChoices(runtime: EcosystemRuntime, version: string) {
  const compatible = getEcosystemPackageChoices(runtime, version);
  const recommended = getEcosystemPackageChoices(runtime, version, true);

  return {
    options: compatible.map((name: EcosystemPackageName) => {
      const definition = ecosystemPackageCatalog[name];
      const description = messages.ecosystem[definition.descriptionKey];

      return {
        value: name,
        label: description.label,
        hint: recommended.includes(name)
          ? `${description.description} ${messages.cli.prompts.ecosystemPackages.recommended}`
          : description.description,
      };
    }),
    recommended,
  };
}
