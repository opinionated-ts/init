import { describe, expect, it } from "vitest";

import { normalizeProjectConfig } from "@/config";
import { composeProject, ProjectCompositionErrorCode } from "@/project/compose";
import { ProjectFeature, type ProjectResourceBundles } from "@/project/resources";

const project = {
  name: "example-package",
  description: "An example package",
};

function createConfig(features?: {
  typeCheck?: boolean;
  agentGuidance?: boolean;
  cspell?: boolean;
  commitlint?: boolean;
  lefthook?: boolean;
  release?: {
    github?: boolean;
    npm?: boolean;
  };
}) {
  return normalizeProjectConfig({
    project,
    ...(features ? { features } : {}),
  });
}

function createResources(): ProjectResourceBundles {
  return {
    shared: {
      files: [{ path: "README.md", content: "# Example" }],
      dependencies: [{ name: "shared-runtime", version: "^1.0.0" }],
      devDependencies: [{ name: "shared-tool", version: "^2.0.0" }],
      scripts: [{ name: "check", command: "bun run check" }],
      permissions: [
        {
          scope: "validation",
          permission: "contents",
          access: "read",
        },
      ],
    },
    runtime: {
      files: [{ path: "runtime.txt", content: "bun" }],
    },
    projectType: {
      files: [
        { path: "src/index.ts", content: "export {};" },
        {
          path: "AGENTS.md",
          content: "# Generated project guidance",
          features: [ProjectFeature.AgentGuidance],
        },
      ],
      fragments: [
        {
          path: "README.md",
          content: "Generated package.",
          separator: "\n\n",
        },
      ],
      hooks: [
        {
          path: ".lefthook.yml",
          content: "pre-commit:\n  jobs: []",
          features: [ProjectFeature.Lefthook],
        },
      ],
      workflows: [
        {
          path: ".github/workflows/release.yml",
          content: "name: Release",
          features: [ProjectFeature.GitHubRelease, ProjectFeature.NpmRelease],
        },
      ],
      dependencies: [
        {
          name: "release-core",
          version: "^3.0.0",
          features: [ProjectFeature.GitHubRelease, ProjectFeature.NpmRelease],
        },
      ],
      scripts: [
        {
          name: "release",
          command: "semantic-release",
          features: [ProjectFeature.GitHubRelease, ProjectFeature.NpmRelease],
        },
      ],
      permissions: [
        {
          scope: "release",
          permission: "contents",
          access: "write",
          features: [ProjectFeature.GitHubRelease, ProjectFeature.NpmRelease],
        },
      ],
    },
  };
}

describe("composeProject", () => {
  it("combines shared and project-specific files and contributions in a stable order", () => {
    const plan = composeProject(createConfig(), createResources());

    expect(plan.files).toEqual([
      { path: "README.md", content: "# Example\n\nGenerated package." },
      { path: "runtime.txt", content: "bun" },
      { path: "src/index.ts", content: "export {};" },
      { path: "AGENTS.md", content: "# Generated project guidance" },
      { path: ".lefthook.yml", content: "pre-commit:\n  jobs: []" },
      { path: ".github/workflows/release.yml", content: "name: Release" },
    ]);
    expect(plan.package).toEqual({
      dependencies: {
        "shared-runtime": "^1.0.0",
        "release-core": "^3.0.0",
      },
      devDependencies: {
        "shared-tool": "^2.0.0",
      },
      scripts: {
        check: "bun run check",
        release: "semantic-release",
      },
    });
    expect(plan.permissions).toEqual({
      validation: {
        contents: "read",
      },
      release: {
        contents: "write",
      },
    });
  });

  it("includes a resource when any associated feature is enabled", () => {
    const config = createConfig({
      cspell: false,
      commitlint: true,
      lefthook: false,
      release: {
        github: false,
        npm: false,
      },
    });
    const resources = createResources();

    resources.projectType.files = [
      {
        path: "spellcheck.yml",
        content: "enabled",
        features: [ProjectFeature.CSpell, ProjectFeature.Commitlint],
      },
    ];

    const plan = composeProject(config, resources);

    expect(plan.files.map(({ path }) => path)).toContain("spellcheck.yml");
    expect(plan.files.map(({ path }) => path)).not.toContain(".lefthook.yml");
    expect(plan.files.map(({ path }) => path)).not.toContain(".github/workflows/release.yml");
    expect(plan.package.dependencies).not.toHaveProperty("release-core");
    expect(plan.package.scripts).not.toHaveProperty("release");
    expect(plan.permissions).not.toHaveProperty("release");
  });

  it("omits optional resources when every dependent feature is disabled", () => {
    const config = createConfig({
      typeCheck: false,
      agentGuidance: false,
      cspell: false,
      commitlint: false,
      lefthook: false,
      release: {
        github: false,
        npm: false,
      },
    });
    const plan = composeProject(config, createResources());

    expect(plan.files).toEqual([
      { path: "README.md", content: "# Example\n\nGenerated package." },
      { path: "runtime.txt", content: "bun" },
      { path: "src/index.ts", content: "export {};" },
    ]);
    expect(plan.package.dependencies).toEqual({
      "shared-runtime": "^1.0.0",
    });
    expect(plan.package.devDependencies).toEqual({
      "shared-tool": "^2.0.0",
    });
    expect(plan.package.scripts).toEqual({
      check: "bun run check",
    });
    expect(plan.permissions).toEqual({
      validation: {
        contents: "read",
      },
    });
  });

  it("allows explicit project-specific overrides of shared resources", () => {
    const resources = createResources();

    resources.projectType.files = [
      {
        path: "README.md",
        content: "# Package",
        override: true,
      },
    ];
    resources.projectType.dependencies = [
      {
        name: "shared-runtime",
        version: "^2.0.0",
        override: true,
      },
    ];
    resources.projectType.scripts = [
      {
        name: "check",
        command: "pnpm check",
        override: true,
      },
    ];
    resources.projectType.permissions = [
      {
        scope: "validation",
        permission: "contents",
        access: "write",
        override: true,
      },
    ];

    const plan = composeProject(createConfig(), resources);

    expect(plan.files[0]).toEqual({
      path: "README.md",
      content: "# Package\n\nGenerated package.",
    });
    expect(plan.package.dependencies["shared-runtime"]).toBe("^2.0.0");
    expect(plan.package.scripts["check"]).toBe("pnpm check");
    expect(plan.permissions["validation"]?.["contents"]).toBe("write");
  });

  it.each([
    {
      resources: (bundles: ProjectResourceBundles) => {
        bundles.projectType.files = [{ path: "README.md", content: "Conflict" }];
      },
      resource: "README.md",
    },
    {
      resources: (bundles: ProjectResourceBundles) => {
        bundles.projectType.scripts = [{ name: "check", command: "pnpm check" }];
      },
      resource: "check",
    },
  ])("reports conflicting destinations or contributions", ({ resources, resource }) => {
    const bundles = createResources();
    resources(bundles);

    expect(() => composeProject(createConfig(), bundles)).toThrowError(
      expect.objectContaining({
        name: "ProjectCompositionError",
        code: ProjectCompositionErrorCode.ResourceConflict,
        resource,
      }),
    );
  });

  it("rejects overrides without a shared target and fragments without a file", () => {
    const missingOverride = createResources();
    missingOverride.projectType.files = [{ path: "LICENSE", content: "MIT", override: true }];

    expect(() => composeProject(createConfig(), missingOverride)).toThrowError(
      expect.objectContaining({
        code: ProjectCompositionErrorCode.OverrideTargetMissing,
        resource: "LICENSE",
      }),
    );

    const missingFragment = createResources();
    missingFragment.projectType.fragments = [{ path: "LICENSE", content: "MIT" }];

    expect(() => composeProject(createConfig(), missingFragment)).toThrowError(
      expect.objectContaining({
        code: ProjectCompositionErrorCode.FragmentTargetMissing,
        resource: "LICENSE",
      }),
    );
  });

  it("rejects destinations outside the generated project", () => {
    const resources = createResources();
    resources.projectType.files = [{ path: "../outside.txt", content: "unsafe" }];

    expect(() => composeProject(createConfig(), resources)).toThrowError(
      expect.objectContaining({
        code: ProjectCompositionErrorCode.InvalidDestination,
        resource: "../outside.txt",
      }),
    );
  });

  it("returns the same plan for the same configuration and resources", () => {
    const config = createConfig();
    const resources = createResources();

    expect(composeProject(config, resources)).toEqual(composeProject(config, resources));
  });
});
