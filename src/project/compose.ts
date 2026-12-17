import { posix } from "node:path";

import type { ProjectConfig } from "@/config";

import {
  ProjectFeature,
  type PermissionAccess,
  type ProjectDependencyResource,
  type ProjectFileFragment,
  type ProjectFileResource,
  type ProjectPackageManifest,
  type ProjectPermissionResource,
  type ProjectPlan,
  type ProjectResourceBundles,
  type ProjectResourceSet,
  type ProjectScriptResource,
} from "./resources";

export const ProjectCompositionErrorCode = {
  InvalidDestination: "invalid-destination",
  ResourceConflict: "resource-conflict",
  OverrideTargetMissing: "override-target-missing",
  FragmentTargetMissing: "fragment-target-missing",
} as const;

export type ProjectCompositionErrorCode =
  (typeof ProjectCompositionErrorCode)[keyof typeof ProjectCompositionErrorCode];

export class ProjectCompositionError extends Error {
  constructor(
    readonly code: ProjectCompositionErrorCode,
    readonly resource: string,
  ) {
    super("Project composition failed.");
    this.name = "ProjectCompositionError";
  }
}

const isFeatureEnabled = {
  [ProjectFeature.TypeCheck]: (config: ProjectConfig) => config.features.typeCheck,
  [ProjectFeature.AgentGuidance]: (config: ProjectConfig) => config.features.agentGuidance,
  [ProjectFeature.CSpell]: (config: ProjectConfig) => config.features.cspell,
  [ProjectFeature.Commitlint]: (config: ProjectConfig) => config.features.commitlint,
  [ProjectFeature.Lefthook]: (config: ProjectConfig) => config.features.lefthook,
  [ProjectFeature.GitHubRelease]: (config: ProjectConfig) => config.features.release.github,
  [ProjectFeature.NpmRelease]: (config: ProjectConfig) => config.features.release.npm,
} satisfies Record<ProjectFeature, (config: ProjectConfig) => boolean>;

function isSelected(
  resource: { features?: readonly ProjectFeature[] },
  config: ProjectConfig,
): boolean {
  return (
    resource.features === undefined ||
    resource.features.length === 0 ||
    resource.features.some((feature) => isFeatureEnabled[feature](config))
  );
}

function sortEntries(resources: Map<string, string>) {
  return Array.from(resources.entries()).toSorted(([left], [right]) =>
    left < right ? -1 : left > right ? 1 : 0,
  );
}

function normalizeDestination(destination: string): string {
  const normalized = posix.normalize(destination.trim().replaceAll("\\", "/"));

  if (
    normalized === "." ||
    normalized === ".." ||
    normalized.startsWith("../") ||
    posix.isAbsolute(normalized) ||
    /^[a-z]:/i.test(normalized)
  ) {
    throw new ProjectCompositionError(ProjectCompositionErrorCode.InvalidDestination, destination);
  }

  return normalized;
}

function addFile(
  files: Map<string, string>,
  resource: ProjectFileResource,
  config: ProjectConfig,
): void {
  if (!isSelected(resource, config)) {
    return;
  }

  const path = normalizeDestination(resource.path);
  const existing = files.get(path);

  if (existing === undefined) {
    if (resource.override) {
      throw new ProjectCompositionError(ProjectCompositionErrorCode.OverrideTargetMissing, path);
    }

    files.set(path, resource.content);
    return;
  }

  if (existing === resource.content) {
    return;
  }

  if (resource.override) {
    files.set(path, resource.content);
    return;
  }

  throw new ProjectCompositionError(ProjectCompositionErrorCode.ResourceConflict, path);
}

function addFragment(
  files: Map<string, string>,
  fragment: ProjectFileFragment,
  config: ProjectConfig,
): void {
  if (!isSelected(fragment, config)) {
    return;
  }

  const path = normalizeDestination(fragment.path);
  const existing = files.get(path);

  if (existing === undefined) {
    throw new ProjectCompositionError(ProjectCompositionErrorCode.FragmentTargetMissing, path);
  }

  files.set(path, `${existing}${fragment.separator ?? ""}${fragment.content}`);
}

function addNamedResource(
  resources: Map<string, string>,
  resource: {
    name: string;
    override?: boolean;
    features?: readonly ProjectFeature[];
  },
  value: string,
  config: ProjectConfig,
): void {
  if (!isSelected(resource, config)) {
    return;
  }

  const existing = resources.get(resource.name);

  if (existing === undefined) {
    if (resource.override) {
      throw new ProjectCompositionError(
        ProjectCompositionErrorCode.OverrideTargetMissing,
        resource.name,
      );
    }

    resources.set(resource.name, value);
    return;
  }

  if (existing === value) {
    return;
  }

  if (resource.override) {
    resources.set(resource.name, value);
    return;
  }

  throw new ProjectCompositionError(ProjectCompositionErrorCode.ResourceConflict, resource.name);
}

function addDependencies(
  target: Map<string, string>,
  resources: readonly ProjectDependencyResource[] | undefined,
  config: ProjectConfig,
): void {
  for (const resource of resources ?? []) {
    addNamedResource(target, resource, resource.version, config);
  }
}

function addScripts(
  target: Map<string, string>,
  resources: readonly ProjectScriptResource[] | undefined,
  config: ProjectConfig,
): void {
  for (const resource of resources ?? []) {
    addNamedResource(target, resource, resource.command, config);
  }
}

function addPermissions(
  target: Map<string, Map<string, PermissionAccess>>,
  resources: readonly ProjectPermissionResource[] | undefined,
  config: ProjectConfig,
): void {
  for (const resource of resources ?? []) {
    if (!isSelected(resource, config)) {
      continue;
    }

    const scope = target.get(resource.scope) ?? new Map<string, PermissionAccess>();
    const existing = scope.get(resource.permission);

    if (existing === undefined) {
      if (resource.override) {
        throw new ProjectCompositionError(
          ProjectCompositionErrorCode.OverrideTargetMissing,
          `${resource.scope}:${resource.permission}`,
        );
      }

      scope.set(resource.permission, resource.access);
    } else if (existing === resource.access) {
      continue;
    } else if (resource.override) {
      scope.set(resource.permission, resource.access);
    } else {
      throw new ProjectCompositionError(
        ProjectCompositionErrorCode.ResourceConflict,
        `${resource.scope}:${resource.permission}`,
      );
    }

    target.set(resource.scope, scope);
  }
}

interface PackageManifestState {
  current?: ProjectPackageManifest;
}

function addManifest(
  target: PackageManifestState,
  resource: ProjectPackageManifest | undefined,
): void {
  if (resource === undefined) {
    return;
  }

  if (target.current !== undefined) {
    if (JSON.stringify(target.current) !== JSON.stringify(resource)) {
      throw new ProjectCompositionError(
        ProjectCompositionErrorCode.ResourceConflict,
        "package.json",
      );
    }

    return;
  }

  target.current = resource;
}

function composeResources(
  resources: ProjectResourceSet,
  config: ProjectConfig,
  files: Map<string, string>,
  dependencies: Map<string, string>,
  devDependencies: Map<string, string>,
  scripts: Map<string, string>,
  permissions: Map<string, Map<string, PermissionAccess>>,
  manifest: PackageManifestState,
): void {
  addManifest(manifest, resources.manifest);

  for (const resource of resources.files ?? []) {
    addFile(files, resource, config);
  }

  for (const resource of resources.hooks ?? []) {
    addFile(files, resource, config);
  }

  for (const resource of resources.workflows ?? []) {
    addFile(files, resource, config);
  }

  for (const fragment of resources.fragments ?? []) {
    addFragment(files, fragment, config);
  }

  addDependencies(dependencies, resources.dependencies, config);
  addDependencies(devDependencies, resources.devDependencies, config);
  addScripts(scripts, resources.scripts, config);
  addPermissions(permissions, resources.permissions, config);
}

/**
 * Composes shared and project-specific resources into a deterministic file plan.
 * Feature requirements use OR semantics: a resource is included while any
 * associated feature is enabled. Project-specific resources may explicitly
 * replace shared contributions when override is true.
 */
export function composeProject(
  config: ProjectConfig,
  bundles: ProjectResourceBundles,
): ProjectPlan {
  const files = new Map<string, string>();
  const dependencies = new Map<string, string>();
  const devDependencies = new Map<string, string>();
  const scripts = new Map<string, string>();
  const permissions = new Map<string, Map<string, PermissionAccess>>();
  const manifest: PackageManifestState = {};

  for (const resources of [bundles.shared, bundles.runtime, bundles.projectType]) {
    composeResources(
      resources,
      config,
      files,
      dependencies,
      devDependencies,
      scripts,
      permissions,
      manifest,
    );
  }

  return {
    files: Array.from(files, ([path, content]) => ({ path, content })),
    package: {
      name: manifest.current?.name,
      version: manifest.current?.version,
      description: manifest.current?.description,
      ...(manifest.current?.license === undefined ? {} : { license: manifest.current.license }),
      files: manifest.current?.files,
      type: manifest.current?.type,
      main: manifest.current?.main,
      module: manifest.current?.module,
      types: manifest.current?.types,
      exports: manifest.current?.exports,
      scripts: Object.fromEntries(scripts),
      dependencies: Object.fromEntries(sortEntries(dependencies)),
      devDependencies: Object.fromEntries(sortEntries(devDependencies)),
      engines: manifest.current?.engines,
      packageManager: manifest.current?.packageManager,
    },
    permissions: Object.fromEntries(
      Array.from(permissions, ([scope, entries]) => [scope, Object.fromEntries(entries)]),
    ),
  };
}
