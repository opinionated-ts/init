import type { ProjectConfig } from "@/config";
import type { ProjectFileResource } from "@/project/resources";

import { web } from "@/i18n/en/web";

export function createWebReadme(config: ProjectConfig): ProjectFileResource {
  const packageManager = config.packageManager.name;
  const run = packageManager === "bun" ? "bun run" : "pnpm run";

  const content = [
    `# ${config.project.name}`,
    "",
    ...(config.project.description ? [config.project.description, ""] : []),
    web.readme.description,
    "",
    "This repository was generated from the **Opinionated TS web template**.",
    "",
    "## Development",
    "",
    `    ${packageManager} install`,
    `    ${run} dev`,
    "",
    "## Scripts",
    "",
    "- dev: start the Vite development server.",
    "- build: create the production build in dist/.",
    "- preview: preview the production build locally.",
    "- tests: run the configured test suite.",
    "- check: run configured project checks, including Stylelint.",
    "- fix: apply configured source and style fixes.",
    "",
    "## Application",
    "",
    "- Preact and wouter-preact provide the client-side application and routing.",
    "- CSS Modules keep component styles local; global CSS defines tokens and document defaults.",
    "- The application follows the operating-system color scheme through native CSS color-scheme and light-dark().",
    "- AGENTS.md records the generated stack, scripts, routes, and styling conventions. Disable it with --no-agent-guidance.",
    "- The catch-all route renders the application 404 page.",
    "",
    "## Static hosting",
    "",
    "The generated public/_redirects file provides an SPA fallback on hosts that support the Netlify redirects format. Other static hosts may require an equivalent rewrite of unknown paths to /index.html. The application 404 route does not by itself guarantee an HTTP 404 status from the hosting provider.",
    "",
  ].join("\n");

  return { path: "README.md", content };
}
