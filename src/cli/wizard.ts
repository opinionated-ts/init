import * as p from "@clack/prompts";

import type { PartialProjectConfigInput } from "@/cli/arguments";
import type { EcosystemRuntime } from "@/ecosystem/catalog";

import { normalizeProjectConfig, type ProjectConfigInput, type ProjectType } from "@/config";
import { messages } from "@/i18n";

import {
  customizationOptions,
  formatterOptions,
  getEcosystemChoices,
  linterOptions,
  packageManagerOptions,
  projectTypeOptions,
  runtimeOptions,
  testRunnerOptions,
  type WizardCustomization,
} from "./wizard-options";

type CompletedProjectConfig = Omit<PartialProjectConfigInput, "project"> & {
  project: Partial<ProjectConfigInput["project"]> & Pick<ProjectConfigInput["project"], "name">;
};

type WizardResult =
  | { status: "completed"; config: CompletedProjectConfig }
  | { status: "cancelled" };

function cancelWizard(): WizardResult {
  p.cancel(messages.common.status.cancelled);
  return { status: "cancelled" };
}

function isSelected(selection: WizardCustomization[], option: WizardCustomization): boolean {
  return selection.includes(option);
}

function getCustomizationOptions(config: PartialProjectConfigInput) {
  return customizationOptions.filter(({ value }) => {
    switch (value) {
      case "packageManager":
        return (
          config.packageManager?.name === undefined && config.packageManager?.version === undefined
        );
      case "formatter":
        return config.tools?.formatter === undefined;
      case "linter":
        return config.tools?.linter === undefined;
      case "typeCheck":
        return config.features?.typeCheck === undefined;
      case "agentGuidance":
        return config.features?.agentGuidance === undefined;
      case "testRunner":
        return config.tools?.testRunner === undefined;
      default:
        return false;
    }
  });
}

/** Collects missing setup values and optional customizations without duplicating schema defaults. */
export async function promptForProjectConfig(
  initialConfig: PartialProjectConfigInput,
): Promise<WizardResult> {
  let projectType = initialConfig.project.type;

  if (projectType === undefined) {
    const selectedProjectType = await p.select<ProjectType>({
      message: messages.cli.prompts.projectType.message,
      options: projectTypeOptions,
      initialValue: "package",
    });

    if (p.isCancel(selectedProjectType)) {
      return cancelWizard();
    }

    projectType = selectedProjectType;
  }

  const projectName = await p.text({
    message: messages.cli.prompts.packageName.message,
    placeholder: messages.cli.prompts.packageName.placeholder,
    validate: (value) =>
      !value || value.trim().length === 0 ? messages.cli.prompts.packageName.required : undefined,
  });

  if (p.isCancel(projectName)) {
    return cancelWizard();
  }

  let runtime = initialConfig.runtime?.name;

  if (runtime === undefined) {
    const selectedRuntime = await p.select<EcosystemRuntime>({
      message: messages.cli.prompts.runtime.message,
      options: runtimeOptions,
      initialValue: "bun",
    });

    if (p.isCancel(selectedRuntime)) {
      return cancelWizard();
    }

    runtime = selectedRuntime;
  }

  const defaults = normalizeProjectConfig({
    project: { type: projectType, name: projectName },
    runtime: { name: runtime },
    packageManager: { name: initialConfig.packageManager?.name },
    tools: {
      formatter: initialConfig.tools?.formatter,
      linter: initialConfig.tools?.linter,
      testRunner: initialConfig.tools?.testRunner,
    },
    features: {
      typeCheck: initialConfig.features?.typeCheck,
      agentGuidance: initialConfig.features?.agentGuidance,
    },
  });

  const defaultsSummary = [
    `${messages.cli.prompts.defaults.packageManager}: ${defaults.packageManager.name}`,
    `${messages.cli.prompts.defaults.formatter}: ${defaults.tools.formatter}`,
    `${messages.cli.prompts.defaults.linter}: ${defaults.tools.linter}`,
    `${messages.cli.prompts.defaults.typeCheck}: ${defaults.features.typeCheck ? messages.cli.prompts.defaults.enabled : messages.cli.prompts.defaults.disabled}`,
    `${messages.cli.prompts.defaults.testRunner}: ${defaults.tools.testRunner}`,
    `${messages.cli.prompts.defaults.agentGuidance}: ${defaults.features.agentGuidance ? messages.cli.prompts.defaults.enabled : messages.cli.prompts.defaults.disabled}`,
  ].join("\n");

  const runtimeLabel = runtimeOptions.find((option) => option.value === runtime)?.label ?? runtime;
  p.note(defaultsSummary, messages.cli.prompts.defaults.title(runtimeLabel));

  const availableCustomizations = getCustomizationOptions(initialConfig);
  let selectedCustomizations: WizardCustomization[] = [];

  if (availableCustomizations.length > 0) {
    const customizationSelection = await p.multiselect<WizardCustomization>({
      message: messages.cli.prompts.customization.message,
      options: availableCustomizations,
      initialValues: [],
      required: false,
    });

    if (p.isCancel(customizationSelection)) {
      return cancelWizard();
    }

    selectedCustomizations = customizationSelection;
  }

  const packageManager = isSelected(selectedCustomizations, "packageManager")
    ? await p.select({
        message: messages.cli.prompts.tools.packageManager.message,
        options: packageManagerOptions,
        initialValue: defaults.packageManager.name,
      })
    : undefined;

  if (p.isCancel(packageManager)) {
    return cancelWizard();
  }

  const formatter = isSelected(selectedCustomizations, "formatter")
    ? await p.select({
        message: messages.cli.prompts.tools.formatter.message,
        options: formatterOptions,
        initialValue: defaults.tools.formatter,
      })
    : undefined;

  if (p.isCancel(formatter)) {
    return cancelWizard();
  }

  const linter = isSelected(selectedCustomizations, "linter")
    ? await p.select({
        message: messages.cli.prompts.tools.linter.message,
        options: linterOptions,
        initialValue: defaults.tools.linter,
      })
    : undefined;

  if (p.isCancel(linter)) {
    return cancelWizard();
  }

  const typeCheck = isSelected(selectedCustomizations, "typeCheck")
    ? await p.confirm({
        message: messages.cli.prompts.tools.typeCheck.message,
        initialValue: defaults.features.typeCheck,
      })
    : undefined;

  if (p.isCancel(typeCheck)) {
    return cancelWizard();
  }

  const testRunner = isSelected(selectedCustomizations, "testRunner")
    ? await p.select({
        message: messages.cli.prompts.tools.testRunner.message,
        options: testRunnerOptions,
        initialValue: defaults.tools.testRunner,
      })
    : undefined;

  if (p.isCancel(testRunner)) {
    return cancelWizard();
  }

  const agentGuidance = isSelected(selectedCustomizations, "agentGuidance")
    ? await p.confirm({
        message: messages.cli.prompts.tools.agentGuidance.message,
        initialValue: defaults.features.agentGuidance,
      })
    : undefined;

  if (p.isCancel(agentGuidance)) {
    return cancelWizard();
  }

  let ecosystemPackages = initialConfig.ecosystemPackages;

  if (ecosystemPackages === undefined) {
    const choices = getEcosystemChoices(
      runtime,
      initialConfig.runtime?.version ?? defaults.runtime.version,
    );
    const selectedEcosystemPackages = await p.multiselect({
      message: messages.cli.prompts.ecosystemPackages.message,
      options: choices.options,
      initialValues: choices.recommended,
      required: false,
    });

    if (p.isCancel(selectedEcosystemPackages)) {
      return cancelWizard();
    }

    ecosystemPackages = selectedEcosystemPackages;
  }

  return {
    status: "completed",
    config: {
      ...initialConfig,
      project: {
        ...initialConfig.project,
        type: projectType,
        name: projectName,
      },
      runtime: {
        ...initialConfig.runtime,
        name: runtime,
      },
      packageManager: {
        ...initialConfig.packageManager,
        ...(packageManager === undefined ? {} : { name: packageManager }),
      },
      tools: {
        ...initialConfig.tools,
        ...(formatter === undefined ? {} : { formatter }),
        ...(linter === undefined ? {} : { linter }),
        ...(testRunner === undefined ? {} : { testRunner }),
      },
      features: {
        ...initialConfig.features,
        ...(typeCheck === undefined ? {} : { typeCheck }),
        ...(agentGuidance === undefined ? {} : { agentGuidance }),
      },
      ecosystemPackages,
    },
  };
}
