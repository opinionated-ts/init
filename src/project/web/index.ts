import type { ProjectConfig } from "@/config";
import type { ProjectResourceSet } from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

import { createWebApplication } from "./application";
import { createWebFoundationResources } from "./foundation";

/** Returns the web project layered over the shared runtime and validation resources. */
export function createWebResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  const foundation = createWebFoundationResources(config, toolchain);
  const application = createWebApplication(config, toolchain);

  return {
    ...foundation,
    files: [...(foundation.files ?? []), ...(application.files ?? [])],
  };
}
