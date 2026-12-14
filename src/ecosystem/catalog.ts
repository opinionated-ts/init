export type EcosystemRuntime = "bun" | "node";

interface RuntimeRequirement {
  minimumVersion: string;
  maximumExclusiveVersion?: string;
}

export type EcosystemPackageDescriptionKey = "result" | "errorFactory";

interface EcosystemPackageDefinition {
  version: string;
  recommended: boolean;
  descriptionKey: EcosystemPackageDescriptionKey;
  runtimes: Partial<Record<EcosystemRuntime, RuntimeRequirement>>;
}

export const ecosystemPackageNames = [
  "@opinionated-ts/result",
  "@opinionated-ts/error-factory",
] as const;

export type EcosystemPackageName = (typeof ecosystemPackageNames)[number];

const ecosystemPackageNameSet = new Set<string>(ecosystemPackageNames);

export function isEcosystemPackageName(value: string): value is EcosystemPackageName {
  return ecosystemPackageNameSet.has(value);
}

export const ecosystemPackageCatalog: Record<EcosystemPackageName, EcosystemPackageDefinition> = {
  "@opinionated-ts/result": {
    version: "^1.0.0",
    recommended: true,
    descriptionKey: "result",
    runtimes: {
      bun: { minimumVersion: "1.2.0" },
      node: { minimumVersion: "22.0.0" },
    },
  },
  "@opinionated-ts/error-factory": {
    version: "^1.0.1",
    recommended: false,
    descriptionKey: "errorFactory",
    runtimes: {
      bun: {
        minimumVersion: "1.4.0",
        maximumExclusiveVersion: "2.0.0",
      },
    },
  },
};

function compareVersions(left: string, right: string): number {
  const leftCore = left.split("+", 1).at(0) ?? left;
  const rightCore = right.split("+", 1).at(0) ?? right;
  const leftParts = leftCore.split(".").map(Number);
  const rightParts = rightCore.split(".").map(Number);

  for (const index of [0, 1, 2]) {
    const difference = (leftParts[index] ?? 0) - (rightParts[index] ?? 0);

    if (difference !== 0) {
      return difference;
    }
  }

  return 0;
}

/** Checks whether a published package supports the selected runtime version. */
export function isEcosystemPackageCompatible(
  packageName: EcosystemPackageName,
  runtime: EcosystemRuntime,
  version: string,
): boolean {
  const requirement = ecosystemPackageCatalog[packageName].runtimes[runtime];

  if (requirement === undefined || version.includes("-")) {
    return false;
  }

  return (
    compareVersions(version, requirement.minimumVersion) >= 0 &&
    (requirement.maximumExclusiveVersion === undefined ||
      compareVersions(version, requirement.maximumExclusiveVersion) < 0)
  );
}

/** Returns packages available to the wizard for the selected runtime. */
export function getEcosystemPackageChoices(
  runtime: EcosystemRuntime,
  version: string,
  recommendedOnly = false,
): EcosystemPackageName[] {
  return ecosystemPackageNames.filter(
    (packageName) =>
      (!recommendedOnly || ecosystemPackageCatalog[packageName].recommended) &&
      isEcosystemPackageCompatible(packageName, runtime, version),
  );
}
