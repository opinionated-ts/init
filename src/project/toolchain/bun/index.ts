import type { ProjectConfig } from "@/config";

import type { ResolvedRuntime } from "../types";

export function resolveBunRuntime(config: ProjectConfig): ResolvedRuntime {
  return {
    name: "bun",
    version: config.runtime.version,
    engines: {
      bun: config.runtime.version,
    },
  };
}
