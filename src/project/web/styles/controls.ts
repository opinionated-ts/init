import type { ProjectFileResource } from "@/project/resources";

export function createControlStyles(): ProjectFileResource[] {
  return [
    {
      path: "src/features/theme/ThemeSelector.module.css",
      content: `@layer components {
  .control {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  .select {
    min-height: var(--space-9);
    padding: var(--space-1-5) var(--space-8) var(--space-1-5) var(--space-2-5);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    color: var(--color-text);
    font: inherit;
    cursor: pointer;
  }

  .select:hover {
    border-color: var(--color-border-strong);
  }

  .select:focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 2px;
  }

  @media (width <= 38rem) {
    .control {
      gap: 0;
    }

    .label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }
}
`,
    },
  ];
}
