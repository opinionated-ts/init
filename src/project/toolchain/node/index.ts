import type { ProjectConfig } from "@/config";

import type { ResolvedRuntime } from "../types";

export function resolveNodeRuntime(config: ProjectConfig): ResolvedRuntime {
  return {
    name: "node",
    version: config.runtime.version,
    engines: {
      node: config.runtime.version,
    },
  };
}
