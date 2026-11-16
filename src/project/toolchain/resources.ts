import type { ProjectConfig } from "@/config";
import type {
  ProjectDependencyResource,
  ProjectFileResource,
  ProjectResourceSet,
} from "@/project/resources";

import type { ProjectToolchain } from "./types";

export function createToolchainResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  const files: ProjectFileResource[] = [];
  const devDependencies: ProjectDependencyResource[] = [];

  if (config.tools.formatter === "oxfmt") {
    files.push({
      path: "oxfmt.config.ts",
      content: `import { defineConfig } from "oxfmt";

export default defineConfig({
  ignorePatterns: ["dist/**", "coverage/**"],
});
`,
    });
    devDependencies.push({
      name: "oxfmt",
      version: "^0.72.0",
    });
  }

  if (config.tools.linter === "oxlint") {
    const options = toolchain.toolOptions.oxlint;

    files.push({
      path: "oxlint.config.ts",
      content: `import { defineConfig } from "oxlint";

export default defineConfig({
  ignorePatterns: ["dist/**", "coverage/**"],
  options: {
    typeAware: ${options?.typeAware ?? false},
    typeCheck: ${options?.typeCheck ?? false},
  },
});
`,
    });
    devDependencies.push({
      name: "oxlint",
      version: "^1.87.0",
    });

    if (options?.typeAware) {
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
        version: "5.0.3",
      },
    );
  }

  return { files, devDependencies };
}
