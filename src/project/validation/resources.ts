import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectFileResource,
  ProjectResourceSet,
} from "@/project/resources";

const releaseBranches = `[
    "main",
    { name: "insiders", prerelease: true },
    { name: "canary", prerelease: true },
  ]`;

function createReleaseConfig(config: ProjectConfig): string {
  const plugins = [
    '"@semantic-release/commit-analyzer"',
    '"@semantic-release/release-notes-generator"',
  ];

  if (config.features.release.github) {
    plugins.push('"@semantic-release/github"');
  }

  if (config.features.release.npm) {
    plugins.push('"@semantic-release/npm"');
  }

  return `export default {
  branches: ${releaseBranches},
  plugins: [
    ${plugins.join(",\n    ")},
  ],
};
`;
}

/** Returns shared configuration files and dependencies selected by project features. */
export function createValidationResources(config: ProjectConfig): ProjectResourceSet {
  const files: ProjectFileResource[] = [];
  const devDependencies: ProjectDependencyResource[] = [];

  if (config.features.cspell) {
    files.push({
      path: "cspell.json",
      content: `{
  "version": "0.2",
  "language": "en",
  "ignorePaths": ["node_modules/**", "dist/**"]
}
`,
    });
    devDependencies.push({
      name: "cspell",
      version: "^10.3.6",
    });
  }

  if (config.features.commitlint) {
    files.push({
      path: "commitlint.config.js",
      content: `export default {
  extends: ["@commitlint/config-conventional"],
};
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
    );
  }

  if (config.features.lefthook) {
    files.push({
      path: "lefthook.yml",
      content: `pre-commit:
  jobs: []
`,
    });
    devDependencies.push({
      name: "lefthook",
      version: "^2.1.17",
    });
  }

  if (config.features.release.github || config.features.release.npm) {
    files.push({
      path: "release.config.js",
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
