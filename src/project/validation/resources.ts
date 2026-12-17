import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectFileResource,
  ProjectResourceSet,
} from "@/project/resources";

function createReleaseConfig(config: ProjectConfig): string {
  const plugins = [
    "@semantic-release/commit-analyzer",
    "@semantic-release/release-notes-generator",
  ];

  if (config.features.release.npm) {
    plugins.push("@semantic-release/npm");
  }

  if (config.features.release.github) {
    plugins.push("@semantic-release/github");
  }

  return `import { type Options } from "semantic-release";

export default {
  branches: [
    "main",
    { name: "insiders", prerelease: true },
    { name: "canary", prerelease: true },
  ],
  plugins: [
    ${plugins.map((plugin) => JSON.stringify(plugin)).join(",\n    ")},
  ],
} satisfies Options;
`;
}

/** Returns shared configuration files and dependencies selected by project features. */
export function createValidationResources(config: ProjectConfig): ProjectResourceSet {
  const files: ProjectFileResource[] = [];
  const devDependencies: ProjectDependencyResource[] = [];

  if (config.features.cspell) {
    files.push({
      path: "cspell.config.ts",
      content: `import { defineConfig } from "cspell";

export default defineConfig({
  version: "0.2",
  language: "en",
  words: ["commitlint", "lightningcss", "nums", "tsgolint", "wouter"],
  ignorePaths: ["node_modules/**", "dist/**"],
});
`,
    });
    devDependencies.push({
      name: "cspell",
      version: "^10.3.6",
    });
  }

  if (config.features.commitlint) {
    files.push({
      path: "commitlint.config.ts",
      content: `import type { UserConfig } from "@commitlint/types";

export default {
  extends: ["@commitlint/config-conventional"],
} satisfies UserConfig;
`,
    });
    devDependencies.push(
      {
        name: "@commitlint/cli",
        version: "^21.2.3",
      },
      {
        name: "@commitlint/config-conventional",
        version: "^21.2.3",
      },
      {
        name: "@commitlint/types",
        version: "^21.2.3",
      },
    );
  }

  if (config.features.release.github || config.features.release.npm) {
    files.push({
      path: "release.config.ts",
      content: createReleaseConfig(config),
    });
    devDependencies.push(
      {
        name: "semantic-release",
        version: "^25.0.9",
      },
      {
        name: "@semantic-release/commit-analyzer",
        version: "^13.0.1",
      },
      {
        name: "@semantic-release/release-notes-generator",
        version: "^14.1.1",
      },
    );

    if (config.features.release.github) {
      devDependencies.push({
        name: "@semantic-release/github",
        version: "^12.0.9",
      });
    }

    if (config.features.release.npm) {
      devDependencies.push({
        name: "@semantic-release/npm",
        version: "^13.1.5",
      });
    }
  }

  return { files, devDependencies };
}
