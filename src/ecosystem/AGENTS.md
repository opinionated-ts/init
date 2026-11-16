---
description: "Supported Opinionated TS ecosystem package catalog."
folderDescription: "Published package metadata shared by config validation, CLI choices, and package generation."
trigger: "Relevant when adding supported ecosystem packages or changing their runtime compatibility and recommendations."
---

# Catalog ownership

- Keep package names, published version ranges, runtime requirements, and recommendation flags here.
- Include only public packages suitable for generated projects.
- Keep localized labels and descriptions in `i18n/<locale>/`.
- Let configuration validation and CLI choices read the same catalog.
- Keep generated package files and dependency resources in `project/package/`.

# Boundaries

- Do not include `@opinionated-ts/config` as a generated dependency or configuration source in version 1.
- Exclude packages explicitly marked as experimental or not ready for use.
- Do not add packages that require `@opinionated-ts/init`.
- Do not duplicate package metadata in the CLI or project composer.
