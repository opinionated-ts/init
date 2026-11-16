import { describe, expect, it } from "vitest";

import {
  ecosystemPackageCatalog,
  ecosystemPackageNames,
  getEcosystemPackageChoices,
  isEcosystemPackageCompatible,
} from "@/ecosystem/catalog";

describe("ecosystemPackageCatalog", () => {
  it("contains only the initial stable public packages", () => {
    expect(ecosystemPackageNames).toEqual([
      "@opinionated-ts/result",
      "@opinionated-ts/error-factory",
    ]);
    expect(ecosystemPackageCatalog["@opinionated-ts/result"]).toMatchObject({
      version: "^1.0.0",
      recommended: true,
    });
    expect(ecosystemPackageCatalog["@opinionated-ts/error-factory"]).toMatchObject({
      version: "^1.0.1",
      recommended: false,
    });
  });

  it("provides a shorter recommended list and all runtime-compatible choices", () => {
    expect(getEcosystemPackageChoices("bun", "1.4.4", true)).toEqual(["@opinionated-ts/result"]);
    expect(getEcosystemPackageChoices("bun", "1.4.4")).toEqual([
      "@opinionated-ts/result",
      "@opinionated-ts/error-factory",
    ]);
    expect(getEcosystemPackageChoices("node", "26.13.0")).toEqual(["@opinionated-ts/result"]);
  });

  it("checks package runtime and version requirements", () => {
    expect(isEcosystemPackageCompatible("@opinionated-ts/result", "node", "26.13.0")).toBe(true);
    expect(isEcosystemPackageCompatible("@opinionated-ts/result", "node", "20.0.0")).toBe(false);
    expect(isEcosystemPackageCompatible("@opinionated-ts/error-factory", "bun", "1.4.4")).toBe(
      true,
    );
    expect(isEcosystemPackageCompatible("@opinionated-ts/error-factory", "bun", "1.3.0")).toBe(
      false,
    );
    expect(isEcosystemPackageCompatible("@opinionated-ts/error-factory", "node", "24.12.0")).toBe(
      false,
    );
  });
});
