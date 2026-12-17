import type { ProjectConfig } from "@/config";
import type { ProjectResourceSet } from "@/project/resources";

import { createWebApplicationResources } from "./application/resources";
import { createWebStylesResources } from "./styles";

export function createWebApplication(config: ProjectConfig): ProjectResourceSet {
  return {
    files: [...(createWebApplicationResources(config).files ?? []), ...createWebStylesResources()],
  };
}
