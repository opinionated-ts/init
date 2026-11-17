import * as p from "@clack/prompts";

import { normalizeProjectConfig, type ProjectConfigInput, type ProjectType } from "@/config";
import {
  ecosystemPackageCatalog,
  getEcosystemPackageChoices,
  type EcosystemRuntime,
} from "@/ecosystem/catalog";
import { messages } from "@/i18n";

type WizardResult =
  | { status: "completed"; config: ProjectConfigInput }
  | { status: "cancelled" }
  | { status: "unavailable" };

const projectTypeOptions = [
  {
    value: "package",
    label: messages.cli.prompts.projectType.options.package.label,
    hint: messages.cli.prompts.projectType.options.package.hint,
  },
  {
    value: "web",
    label: messages.cli.prompts.projectType.options.web.label,
    hint: messages.cli.prompts.projectType.options.web.hint,
  },
  {
    value: "desktop",
    label: messages.cli.prompts.projectType.options.desktop.label,
    hint: messages.cli.prompts.projectType.options.desktop.hint,
  },
] satisfies { value: ProjectType; label: string; hint: string }[];

type ProjectLicense = NonNullable<ProjectConfigInput["project"]["license"]>;
type ProjectFormatter = NonNullable<NonNullable<ProjectConfigInput["tools"]>["formatter"]>;
type ProjectLinter = NonNullable<NonNullable<ProjectConfigInput["tools"]>["linter"]>;
type ProjectTestRunner = NonNullable<NonNullable<ProjectConfigInput["tools"]>["testRunner"]>;

const runtimeOptions = [
  { value: "bun", label: messages.cli.prompts.runtime.options.bun },
  { value: "node", label: messages.cli.prompts.runtime.options.node },
] satisfies { value: EcosystemRuntime; label: string }[];

const licenseOptions = [
  { value: "MIT", label: messages.cli.prompts.license.options.mit },
  { value: "Apache-2.0", label: messages.cli.prompts.license.options.apache },
  { value: "none", label: messages.cli.prompts.license.options.none },
] satisfies { value: ProjectLicense; label: string }[];

const formatterOptions = [
  { value: "bun", label: messages.cli.prompts.tools.formatter.options.bun },
  { value: "oxfmt", label: messages.cli.prompts.tools.formatter.options.oxfmt },
] satisfies { value: ProjectFormatter; label: string }[];

const linterOptions = [
  { value: "bun", label: messages.cli.prompts.tools.linter.options.bun },
  { value: "oxlint", label: messages.cli.prompts.tools.linter.options.oxlint },
] satisfies { value: ProjectLinter; label: string }[];

const testRunnerOptions = [
  { value: "bun", label: messages.cli.prompts.tools.testRunner.options.bun },
  { value: "vitest", label: messages.cli.prompts.tools.testRunner.options.vitest },
] satisfies { value: ProjectTestRunner; label: string }[];

function formatMessage(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replaceAll(`{${key}}`, value),
    template,
  );
}

function cancelWizard(): WizardResult {
  p.cancel(messages.common.status.cancelled);
  return { status: "cancelled" };
}

function getEcosystemChoices(runtime: EcosystemRuntime) {
  const defaults = normalizeProjectConfig({
    project: {
      name: "wizard-defaults",
      description: "Resolve the selected runtime defaults.",
    },
    runtime: { name: runtime },
  });
  const compatible = getEcosystemPackageChoices(runtime, defaults.runtime.version);
  const recommended = getEcosystemPackageChoices(runtime, defaults.runtime.version, true);

  return {
    options: compatible.map((name) => {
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

/** Collects package configuration without duplicating schema defaults or validation. */
export async function promptForProjectConfig(): Promise<WizardResult> {
  p.intro(messages.cli.welcome.title);
  p.note(messages.cli.welcome.message);

  const projectType = await p.select({
    message: messages.cli.prompts.projectType.message,
    options: projectTypeOptions,
    initialValue: "package",
  });

  if (p.isCancel(projectType)) {
    return cancelWizard();
  }

  if (projectType !== "package") {
    p.log.warn(
      formatMessage(messages.cli.errors.projectTypeUnavailable, {
        projectType,
      }),
    );
    p.outro(messages.cli.results.notAvailable);
    return { status: "unavailable" };
  }

  const runtime = await p.select<EcosystemRuntime>({
    message: messages.cli.prompts.runtime.message,
    options: runtimeOptions,
    initialValue: "bun",
  });

  if (p.isCancel(runtime)) {
    return cancelWizard();
  }

  const packageName = await p.text({
    message: messages.cli.prompts.packageName.message,
    placeholder: messages.cli.prompts.packageName.placeholder,
    validate: (value) =>
      !value || value.trim().length === 0 ? messages.cli.prompts.packageName.required : undefined,
  });

  if (p.isCancel(packageName)) {
    return cancelWizard();
  }

  const description = await p.text({
    message: messages.cli.prompts.packageDescription.message,
    placeholder: messages.cli.prompts.packageDescription.placeholder,
    validate: (value) =>
      !value || value.trim().length === 0
        ? messages.cli.prompts.packageDescription.required
        : undefined,
  });

  if (p.isCancel(description)) {
    return cancelWizard();
  }

  const license = await p.select<ProjectLicense>({
    message: messages.cli.prompts.license.message,
    options: licenseOptions,
    initialValue: "none",
  });

  if (p.isCancel(license)) {
    return cancelWizard();
  }

  const formatter = await p.select<ProjectFormatter>({
    message: messages.cli.prompts.tools.formatter.message,
    options: formatterOptions,
    initialValue: runtime === "bun" ? "bun" : "oxfmt",
  });

  if (p.isCancel(formatter)) {
    return cancelWizard();
  }

  const linter = await p.select<ProjectLinter>({
    message: messages.cli.prompts.tools.linter.message,
    options: linterOptions,
    initialValue: runtime === "bun" ? "bun" : "oxlint",
  });

  if (p.isCancel(linter)) {
    return cancelWizard();
  }

  const testRunner = await p.select<ProjectTestRunner>({
    message: messages.cli.prompts.tools.testRunner.message,
    options: testRunnerOptions,
    initialValue: runtime === "bun" ? "bun" : "vitest",
  });

  if (p.isCancel(testRunner)) {
    return cancelWizard();
  }

  const ecosystemChoices = getEcosystemChoices(runtime);
  const ecosystemPackages = await p.multiselect({
    message: messages.cli.prompts.ecosystemPackages.message,
    options: ecosystemChoices.options,
    initialValues: ecosystemChoices.recommended,
    required: false,
  });

  if (p.isCancel(ecosystemPackages)) {
    return cancelWizard();
  }

  return {
    status: "completed",
    config: {
      project: {
        type: "package",
        name: packageName,
        description,
        license,
      },
      runtime: { name: runtime },
      tools: {
        formatter,
        linter,
        testRunner,
      },
      ecosystemPackages,
    },
  };
}
