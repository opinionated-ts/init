export const ProjectFeature = {
  TypeCheck: "typeCheck",
  AgentGuidance: "agentGuidance",
  CSpell: "cspell",
  Commitlint: "commitlint",
  Lefthook: "lefthook",
  GitHubRelease: "release.github",
  NpmRelease: "release.npm",
} as const;

export type ProjectFeature = (typeof ProjectFeature)[keyof typeof ProjectFeature];

interface ConditionalResource {
  features?: readonly ProjectFeature[];
}

export interface ProjectFileResource extends ConditionalResource {
  path: string;
  content: string;
  override?: boolean;
}

export interface ProjectFileFragment extends ConditionalResource {
  path: string;
  content: string;
  separator?: string;
}

export interface ProjectDependencyResource extends ConditionalResource {
  name: string;
  version: string;
  override?: boolean;
}

export interface ProjectScriptResource extends ConditionalResource {
  name: string;
  command: string;
  override?: boolean;
}

export type PermissionAccess = "read" | "write" | "none";

export interface ProjectPermissionResource extends ConditionalResource {
  scope: string;
  permission: string;
  access: PermissionAccess;
  override?: boolean;
}

export interface ProjectPackageManifest {
  name: string;
  version: string;
  description?: string;
  type: "module";
  main?: string;
  module?: string;
  types?: string;
  exports?: Record<
    string,
    | string
    | {
        types: string;
        import: string;
      }
  >;
  files?: readonly string[];
  license?: "MIT" | "Apache-2.0";
  engines: Record<string, string>;
  packageManager: string;
}

export interface ProjectResourceSet {
  manifest?: ProjectPackageManifest;
  files?: readonly ProjectFileResource[];
  fragments?: readonly ProjectFileFragment[];
  hooks?: readonly ProjectFileResource[];
  workflows?: readonly ProjectFileResource[];
  dependencies?: readonly ProjectDependencyResource[];
  devDependencies?: readonly ProjectDependencyResource[];
  scripts?: readonly ProjectScriptResource[];
  permissions?: readonly ProjectPermissionResource[];
}

export interface ProjectResourceBundles {
  shared: ProjectResourceSet;
  runtime: ProjectResourceSet;
  projectType: ProjectResourceSet;
}

export interface GeneratedProjectFile {
  path: string;
  content: string;
}

export interface ProjectPlan {
  files: GeneratedProjectFile[];
  package: Partial<ProjectPackageManifest> & {
    dependencies: Record<string, string>;
    devDependencies: Record<string, string>;
    scripts: Record<string, string>;
  };
  permissions: Record<string, Record<string, PermissionAccess>>;
}
