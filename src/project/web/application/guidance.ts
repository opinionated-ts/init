import type { ProjectConfig } from "@/config";
import type { ProjectFileResource } from "@/project/resources";

import type { ProjectToolchain } from "../../toolchain/types";

import { ProjectFeature } from "../../resources";

export function createWebAgentGuidance(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectFileResource {
  const run = toolchain.packageManager.commands.run;

  return {
    path: "AGENTS.md",
    features: [ProjectFeature.AgentGuidance],
    content: `---
description: "Architecture and commands for this generated Preact web application."
folderDescription: "A Vite-powered Preact single-page application with route pages, CSS Modules, and shared design tokens."
trigger: "Consult when implementing routes, components, application behavior, styling, or validation."
---

# Generated web application

## Why

This file records the actual web architecture and toolchain selected when this repository was generated.

## What

This repository is a Vite and Preact v11 single-page application written in TypeScript. It uses wouter-preact for client-side routing and @preact/signals for reactive state.

## Observable Behavior

- src/main.tsx mounts the application from src/App.tsx.
- The root route renders src/features/home/HomePage.tsx.
- Unmatched routes render src/features/not-found/NotFoundPage.tsx.
- Route changes update the document title and move focus to the page heading.
- The document follows the operating-system color scheme through native CSS color-scheme and light-dark(); there is no persisted theme selector.
- public/_redirects provides a Netlify-style SPA fallback. Other static hosts need an equivalent rewrite for deep links.

## Constraints

- Use wouter-preact for client-side routes and native anchors for external destinations.
- Keep page-specific behavior under src/features/ and reusable site components under src/components/.
- Keep component styles in adjacent CSS Modules. Keep reset, tokens, and document defaults in src/styles/global.css.
- Preserve the cascade layer order reset, tokens, base, components, overrides.
- Use semantic CSS tokens and native CSS. Do not introduce utility CSS frameworks, CSS-in-JS, styling recipes, or preprocessors.
- Keep user-facing text in src/i18n/ rather than embedding copy in components.
- Target WCAG 2.2 AA and preserve keyboard navigation, visible focus, reduced-motion preferences, and route focus behavior.

## Side Effects

- When adding a route, update src/App.tsx, its page module, navigation links where relevant, and route-specific document-title behavior.
- When changing theme tokens or global styles, review src/styles/global.css and all affected CSS Modules.
- When changing deep-link handling, keep public/_redirects and the hosting documentation aligned.

## Additional Information

- Runtime: ${config.runtime.name} ${config.runtime.version}.
- Package manager: ${config.packageManager.name} ${config.packageManager.version}.
- Install dependencies with ${toolchain.packageManager.commands.install}.
- Start development with ${run} dev.
- Build and preview with ${run} build and ${run} preview.
- Run validation with ${run} check and apply fixes with ${run} fix.
- Test runner: ${config.tools.testRunner}.
- Test command: ${toolchain.commands.tests}.
- Formatter command: ${toolchain.commands.formatCheck}.
- Linter command: ${toolchain.commands.linterCheck}.
`,
  };
}
