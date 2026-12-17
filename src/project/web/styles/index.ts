import type { ProjectFileResource } from "@/project/resources";

import { createControlStyles } from "./controls";
import { createGlobalStyles } from "./global";
import { createLayoutStyles } from "./layout";
import { createPageStyles } from "./pages";

export function createWebStylesResources(): ProjectFileResource[] {
  return [
    ...createLayoutStyles(),
    ...createControlStyles(),
    ...createPageStyles(),
    createGlobalStyles(),
  ];
}
