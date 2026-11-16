import type { ProjectConfig } from "@/config";

export type RuntimeName = ProjectConfig["runtime"]["name"];
export type PackageManagerName = ProjectConfig["packageManager"]["name"];

export interface PackageManagerCommands {
  install: string;
  add: string;
  addDev: string;
  remove: string;
  run: string;
  exec: string;
  audit: string;
  auditFix: string;
}

export interface ResolvedPackageManager {
  name: PackageManagerName;
  version: string;
  manifestValue: string;
  commands: PackageManagerCommands;
}

export interface ResolvedRuntime {
  name: RuntimeName;
  version: string;
  engines: Partial<Record<RuntimeName, string>>;
}

export interface ToolchainCommands {
  formatFix: string;
  formatCheck: string;
  linterFix: string;
  linterCheck: string;
  tests: string;
  testsWatch: string;
  coverage: string;
  audit: string;
  auditFix: string;
  typeCheck?: string;
}

export type TypeCheckProvider = "disabled" | "linter" | "standalone";

export interface ProjectToolchain {
  runtime: ResolvedRuntime;
  packageManager: ResolvedPackageManager;
  tools: ProjectConfig["tools"];
  commands: ToolchainCommands;
  capabilities: {
    typeCheck: {
      enabled: boolean;
      provider: TypeCheckProvider;
    };
  };
  toolOptions: {
    oxlint?: {
      typeAware: boolean;
      typeCheck: boolean;
    };
  };
}
