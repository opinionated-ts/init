import type { ProjectConfig } from "@/config";

import type { PackageManagerCommands, ResolvedPackageManager } from "./types";

const commands = {
  bun: {
    install: "bun install",
    add: "bun add",
    addDev: "bun add -d",
    remove: "bun remove",
    run: "bun run",
    exec: "bun x",
    audit: "bun audit",
    auditFix: "bun audit fix",
  },
  pnpm: {
    install: "pnpm install",
    add: "pnpm add",
    addDev: "pnpm add -D",
    remove: "pnpm remove",
    run: "pnpm run",
    exec: "pnpm exec",
    audit: "pnpm audit",
    auditFix: "pnpm audit --fix",
  },
} satisfies Record<ProjectConfig["packageManager"]["name"], PackageManagerCommands>;

export function resolvePackageManager(config: ProjectConfig): ResolvedPackageManager {
  const { name, version } = config.packageManager;

  return {
    name,
    version,
    manifestValue: `${name}@${version}`,
    commands: commands[name],
  };
}
