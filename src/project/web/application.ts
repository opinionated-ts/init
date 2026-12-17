import type { ProjectConfig } from "@/config";
import type { ProjectResourceSet } from "@/project/resources";

import type { ProjectToolchain } from "../toolchain/types";

import { createWebApplicationResources } from "./application/resources";
import { createWebStylesResources } from "./styles";

export function createWebApplication(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  return {
    files: [
      ...(createWebApplicationResources(config, toolchain).files ?? []),
      ...createWebStylesResources(),
    ],
  };
}
