import type { ProjectFileResource } from "@/project/resources";

export function createPageStyles(): ProjectFileResource[] {
  return [
    {
      path: "src/features/home/HomePage.module.css",
      content: `@layer components {
  .page {
    width: min(100% - var(--space-12), var(--layout-content));
    margin: 0 auto;
    padding: clamp(var(--space-16), 9vw, var(--space-30)) 0 var(--space-20);
  }

  .hero {
    max-width: var(--layout-wide-copy);
    padding-bottom: clamp(var(--space-16), 8vw, var(--space-26));
  }

  .eyebrow,
  .section-eyebrow {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-bold);
    letter-spacing: 0.11em;
    line-height: 1.5;
    text-transform: uppercase;
  }

  .eyebrow {
    margin: 0 0 var(--space-6);
  }

  .eyebrow-mark {
    width: var(--size-dot);
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--color-accent);
  }

  .title {
    max-width: 12ch;
    margin: 0;
    color: var(--color-text);
    font-family: var(--font-display);
    font-size: clamp(3rem, 7vw, 5.7rem);
    font-weight: var(--font-weight-display);
    letter-spacing: -0.075em;
    line-height: 0.99;
    text-wrap: balance;
  }

  .intro {
    max-width: var(--layout-copy);
    margin: var(--space-7) 0 0;
    color: var(--color-text-muted);
    font-size: clamp(1rem, 1.6vw, 1.15rem);
    line-height: 1.75;
    text-wrap: pretty;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    margin-top: var(--space-8);
  }

  .primary-action,
  .secondary-action {
    min-height: var(--size-action-height);
    padding: var(--space-3) var(--space-4);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-lg);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    text-decoration: none;
    transition: background var(--motion-fast) ease, border-color var(--motion-fast) ease, transform var(--motion-fast) ease;
  }

  .primary-action {
    border-color: var(--color-accent);
    background: var(--color-accent);
    color: var(--color-accent-contrast);
  }

  .primary-action:hover {
    border-color: var(--color-accent-hover);
    background: var(--color-accent-hover);
    transform: translateY(-1px);
  }

  .secondary-action {
    background: var(--color-surface);
    color: var(--color-text);
  }

  .secondary-action:hover {
    border-color: var(--color-border-strong);
    background: var(--color-surface-raised);
  }

  .caption {
    margin: var(--space-5) 0 0;
    color: var(--color-text-subtle);
    font-size: var(--font-size-sm);
  }

  .foundation {
    padding: clamp(var(--space-8), 4vw, var(--space-14));
    border: 1px solid var(--color-border);
    border-radius: var(--radius-xl);
    background: var(--color-surface);
  }

  .section-heading {
    max-width: var(--layout-section);
  }

  .section-eyebrow {
    margin: 0 0 var(--space-3);
  }

  .section-title,
  .next-step-title {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(1.6rem, 3vw, 2.25rem);
    font-weight: var(--font-weight-display);
    letter-spacing: -0.05em;
    line-height: 1.15;
  }

  .section-description,
  .next-step-description {
    margin: var(--space-3) 0 0;
    color: var(--color-text-muted);
    line-height: 1.7;
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-4);
    margin-top: var(--space-8);
  }

  .card {
    min-width: 0;
    padding: var(--space-5);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-lg);
    background: var(--color-surface-raised);
  }

  .card-number {
    color: var(--color-text-subtle);
    font-size: var(--font-size-xs);
    font-variant-numeric: tabular-nums;
  }

  .card-title {
    margin: var(--space-4) 0 0;
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    letter-spacing: -0.02em;
  }

  .card-description {
    margin: var(--space-2) 0 0;
    color: var(--color-text-muted);
    font-size: var(--font-size-base);
    line-height: 1.65;
  }

  .next-step {
    margin-top: var(--space-6);
    padding: var(--space-8) 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-8);
    border-top: 1px solid var(--color-border);
  }

  .next-step-title {
    font-size: var(--font-size-3xl);
  }

  .next-step-description {
    max-width: var(--layout-copy);
    font-size: var(--font-size-compact);
  }

  .next-link {
    flex: 0 0 auto;
    display: inline-flex;
    align-items: center;
    gap: var(--space-2-25);
    color: var(--color-text);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-semibold);
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 0.25em;
  }

  .next-link:hover {
    color: var(--color-accent);
  }

  @media (width <= 48rem) {
    .page {
      width: min(100% - var(--space-8), var(--layout-content));
      padding-top: var(--space-16);
    }

    .cards {
      grid-template-columns: 1fr;
    }

    .next-step {
      align-items: flex-start;
      flex-direction: column;
      gap: var(--space-4);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .primary-action,
    .secondary-action {
      transition: none;
    }
  }
}
`,
    },
    {
      path: "src/features/not-found/NotFoundPage.module.css",
      content: `@layer components {
  .page {
    width: min(100% - var(--space-12), var(--layout-content));
    min-height: min(65vh, var(--layout-empty-state));
    margin: 0 auto;
    display: grid;
    align-items: center;
  }

  .content {
    max-width: var(--layout-section);
    padding: var(--space-20) 0;
  }

  .code {
    margin: 0 0 var(--space-4);
    color: var(--color-accent);
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-heavy);
    letter-spacing: 0.14em;
  }

  .title {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(3.5rem, 8vw, 6rem);
    font-weight: var(--font-weight-display);
    letter-spacing: -0.08em;
    line-height: 0.98;
  }

  .description {
    max-width: var(--layout-narrow-copy);
    margin: var(--space-6) 0 0;
    color: var(--color-text-muted);
    font-size: var(--font-size-xl);
    line-height: 1.7;
  }

  .home-link {
    margin-top: var(--space-8);
    display: inline-flex;
    align-items: center;
    gap: var(--space-2-5);
    color: var(--color-text);
    font-size: var(--font-size-base);
    font-weight: var(--font-weight-bold);
    text-decoration-color: var(--color-border-strong);
    text-underline-offset: 0.25em;
  }

  .home-link:hover {
    color: var(--color-accent);
  }

  @media (width <= 38rem) {
    .page {
      width: min(100% - var(--space-8), var(--layout-content));
    }
  }
}
`,
    },
  ];
}
