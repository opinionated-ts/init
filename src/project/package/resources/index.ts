import type { ProjectConfig } from "@/config";
import type { ProjectFileResource } from "@/project/resources";

import { createLicenseResource } from "@/project/licenses";

function createReadme(config: ProjectConfig): string {
  const installCommand =
    config.packageManager.name === "bun"
      ? `bun add ${config.project.name}`
      : `pnpm add ${config.project.name}`;

  const readme = [
    `# ${config.project.name}`,
    "",
    ...(config.project.description ? [config.project.description, ""] : []),
    "## Installation",
    "",
    "```sh",
    installCommand,
    "```",
    "",
    "## Usage",
    "",
    "```ts",
    `import { greet } from "${config.project.name}";`,
    "",
    'console.log(greet("TypeScript"));',
    "```",
    "",
  ].join("\n");

  if (!config.features.release.npm) {
    return readme;
  }

  return [
    readme,
    "## Publishing to npm",
    "",
    "Set `repository.url` in package.json to this repository's exact GitHub URL. Configure an npm Trusted Publisher for this repository and `.github/workflows/release.yml` in your package's npm settings before the first release.",
    "Select GitHub Actions and match the repository owner, repository name, and workflow filename.",
    "See the [npm Trusted Publishing guide](https://docs.npmjs.com/trusted-publishers).",
    "",
  ].join("\n");
}

function createStarterTest(config: ProjectConfig): string {
  if (config.tools.testRunner === "bun") {
    return `import { expect, test } from "bun:test";

import { greet } from "../src/index";

test("greets the provided name", () => {
  expect(greet("TypeScript")).toBe("Hello, TypeScript!");
});
`;
  }

  return `import { expect, it } from "vitest";

import { greet } from "../src/index";

it("greets the provided name", () => {
  expect(greet("TypeScript")).toBe("Hello, TypeScript!");
});
`;
}

/** Returns package-specific source, test, build, README, and license files. */
export function createPackageFiles(config: ProjectConfig): ProjectFileResource[] {
  const files: ProjectFileResource[] = [
    {
      path: ".gitignore",
      content: "node_modules/\ndist/\ncoverage/\n",
    },
    {
      path: "README.md",
      content: createReadme(config),
    },
    {
      path: "tsconfig.json",
      content: `{
  "compilerOptions": {
    "target": "ESNext",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noEmit": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
    "noUncheckedIndexedAccess": true,
    "types": ["${config.runtime.name === "bun" ? "bun" : "node"}"],
    "skipLibCheck": true
  },
  "include": ["src", "tests", "*.config.ts"],
  "exclude": ["node_modules", "dist"]
}
`,
    },
    {
      path: "tsdown.config.ts",
      content: `import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  exports: { legacy: true },
  dts: true,
  clean: true,
});
`,
    },
    {
      path: "src/index.ts",
      content: `/**
 * Returns a greeting for the provided name.
 */
export function greet(name: string): string {
  return \`Hello, \${name}!\`;
}
`,
    },
    {
      path: "tests/index.test.ts",
      content: createStarterTest(config),
    },
  ];

  const licenseFile = createLicenseResource(config);
  if (licenseFile) files.push(licenseFile);

  return files;
}
