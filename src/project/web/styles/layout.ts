import type { ProjectFileResource } from "@/project/resources";

export function createLayoutStyles(): ProjectFileResource[] {
  return [
    {
      path: "src/App.module.css",
      content: `@layer components {
  .shell {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .skip-link {
    position: absolute;
    inset-block-start: var(--space-3);
    inset-inline-start: var(--space-3);
    z-index: 1;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-text);
    transform: translateY(calc(-100% - var(--space-4)));
  }

  .skip-link:focus {
    transform: translateY(0);
  }

  .skip-link {
    position: absolute;
    inset-block-start: var(--space-3);
    inset-inline-start: var(--space-3);
    z-index: 1;
    padding: var(--space-3) var(--space-4);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    color: var(--color-text);
    transform: translateY(calc(-100% - var(--space-4)));
  }

  .skip-link:focus {
    transform: translateY(0);
  }

  .footer {
    width: min(100% - var(--space-12), var(--layout-content));
    margin: auto auto 0;
    padding: var(--space-8) 0 var(--space-10);
    display: flex;
    justify-content: space-between;
    gap: var(--space-4);
    border-top: 1px solid var(--color-border);
    color: var(--color-text-muted);
    font-size: var(--font-size-md);
  }

  @media (width <= 38rem) {
    .footer {
      width: min(100% - var(--space-8), var(--layout-content));
      flex-direction: column;
      gap: 0.4rem;
    }
  }
}
`,
    },
    {
      path: "src/components/SiteHeader.module.css",
      content: `@layer components {
  .header {
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface);
  }

  .inner {
    width: min(100% - var(--space-12), var(--layout-content));
    min-height: var(--space-20);
    margin: 0 auto;
    display: flex;
    align-items: center;
    gap: var(--space-8);
  }

  .brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    color: var(--color-text);
    text-decoration: none;
  }

  .mark {
    width: var(--size-brand-mark);
    aspect-ratio: 1;
    display: grid;
    place-items: center;
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-md);
    background: var(--color-surface-raised);
    font-family: var(--font-display);
    font-size: var(--font-size-2xl);
    font-weight: var(--font-weight-bold);
  }

  .brand-text {
    display: grid;
    gap: var(--space-0-5);
  }

  .brand-name {
    font-size: var(--font-size-compact);
    letter-spacing: -0.02em;
  }

  .brand-descriptor {
    color: var(--color-text-muted);
    font-size: var(--font-size-xs);
  }

  .navigation {
    display: flex;
    align-items: center;
    gap: var(--space-6);
    margin-left: auto;
  }

  .nav-link,
  .source-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1-5);
    color: var(--color-text-muted);
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-medium);
    text-decoration: none;
    transition: color var(--motion-fast) ease;
  }

  .nav-link:hover,
  .source-link:hover {
    color: var(--color-text);
  }

  .external-mark {
    color: var(--color-text-subtle);
    font-size: var(--font-size-compact);
  }

  @media (width <= 38rem) {
    .inner {
      width: min(100% - var(--space-8), var(--layout-content));
      min-height: var(--space-18);
      gap: var(--space-3);
    }

    .brand-descriptor,
    .nav-link {
      display: none;
    }

    .navigation {
      gap: var(--space-3);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .nav-link,
    .source-link {
      transition: none;
    }
  }
}
`,
    },
  ];
}
