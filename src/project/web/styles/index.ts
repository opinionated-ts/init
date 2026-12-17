import type { ProjectFileResource } from "@/project/resources";

import { createGlobalStyles } from "./global";
import { createLayoutStyles } from "./layout";
import { createPageStyles } from "./pages";

export function createWebStylesResources(): ProjectFileResource[] {
  return [...createLayoutStyles(), ...createPageStyles(), createGlobalStyles()];
}
