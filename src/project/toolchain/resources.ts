import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectFileResource,
  ProjectResourceSet,
} from "@/project/resources";

import type { ProjectToolchain } from "./types";

function createOxFormatterConfig(): ProjectFileResource {
  return {
    path: "oxfmt.config.ts",
    content: `export default {
  ignorePatterns: ["dist/**", "coverage/**"],
};
`,
  };
}

function createOxlintConfig(toolchain: ProjectToolchain): ProjectFileResource {
  const options = toolchain.toolOptions.oxlint;

  return {
    path: "oxlint.config.ts",
    content: `export default {
  ignorePatterns: ["dist/**", "coverage/**"],
  options: {
    typeAware: ${options?.typeAware ?? false},
    typeCheck: ${options?.typeCheck ?? false},
  },
};
`,
  };
}

export function createToolchainResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  const files: ProjectFileResource[] = [createOxFormatterConfig(), createOxlintConfig(toolchain)];
  const devDependencies: ProjectDependencyResource[] = [];

  if (config.runtime.name === "node" && config.tools.formatter === "oxfmt") {
    devDependencies.push({
      name: "oxfmt",
      version: "^0.72.0",
    });
  }

  if (config.runtime.name === "node" && config.tools.linter === "oxlint") {
    devDependencies.push({
      name: "oxlint",
      version: "^1.87.0",
    });

    if (toolchain.toolOptions.oxlint?.typeAware) {
      devDependencies.push({
        name: "oxlint-tsgolint",
        version: "^7.0.2003",
      });
    }
  }

  if (config.tools.testRunner === "vitest") {
    const coverageProvider = config.runtime.name === "bun" ? "istanbul" : "v8";

    files.push({
      path: "vitest.config.ts",
      content: `import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "${coverageProvider}",
    },
  },
});
`,
    });
    devDependencies.push(
      {
        name: "vitest",
        version: "^5.0.3",
      },
      {
        name: `@vitest/coverage-${coverageProvider}`,
        version: "^5.0.3",
      },
    );
  }

  return { files, devDependencies };
}
