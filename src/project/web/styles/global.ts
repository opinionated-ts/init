import type { ProjectFileResource } from "@/project/resources";

export function createGlobalStyles(): ProjectFileResource {
  return {
    path: "src/styles/global.css",
    content: `@layer reset, tokens, base, components, overrides;

@layer reset {
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  html {
    min-width: 320px;
    min-height: 100%;
  }

  body {
    min-width: 320px;
    min-height: 100vh;
    margin: 0;
  }

  button,
  input,
  select,
  textarea {
    font: inherit;
  }

  img,
  svg {
    display: block;
    max-width: 100%;
  }
}

@layer tokens {
  :root {
    color-scheme: light dark;
    accent-color: var(--color-accent);

    --font-body: inter, ui-sans-serif, system-ui, -apple-system, blinkmacsystemfont, "Segoe UI", sans-serif;
    --font-display: inter, ui-sans-serif, system-ui, -apple-system, blinkmacsystemfont, "Segoe UI", sans-serif;
    --color-canvas: light-dark(oklch(98.5% 0.004 90deg), oklch(16.5% 0.008 250deg));
    --color-surface: light-dark(oklch(99.7% 0.002 90deg), oklch(19.5% 0.009 250deg));
    --color-surface-raised: light-dark(oklch(97.5% 0.005 90deg), oklch(22.5% 0.01 250deg));
    --color-text: light-dark(oklch(22% 0.012 250deg), oklch(93% 0.008 90deg));
    --color-text-muted: light-dark(oklch(48% 0.012 250deg), oklch(72% 0.012 250deg));
    --color-text-subtle: light-dark(oklch(60% 0.01 250deg), oklch(60% 0.012 250deg));
    --color-border: light-dark(oklch(89% 0.008 250deg), oklch(31% 0.01 250deg));
    --color-border-strong: light-dark(oklch(78% 0.012 250deg), oklch(41% 0.012 250deg));
    --color-accent: light-dark(oklch(34% 0.035 190deg), oklch(78% 0.055 185deg));
    --color-accent-hover: light-dark(oklch(28% 0.04 190deg), oklch(84% 0.06 185deg));
    --color-accent-contrast: light-dark(oklch(99% 0.004 90deg), oklch(16% 0.008 250deg));
    --color-focus: light-dark(oklch(48% 0.09 235deg), oklch(78% 0.09 235deg));
    --layout-content: 70rem;
    --layout-copy: 38rem;
    --layout-wide-copy: 48rem;
    --layout-section: 34rem;
    --layout-narrow-copy: 30rem;
    --layout-empty-state: 42rem;
    --space-0-5: 0.125rem;
    --space-1: 0.25rem;
    --space-1-5: 0.375rem;
    --space-2: 0.5rem;
    --space-2-25: 0.6rem;
    --space-2-5: 0.625rem;
    --space-3: 0.75rem;
    --space-4: 1rem;
    --space-5: 1.25rem;
    --space-6: 1.5rem;
    --space-7: 1.75rem;
    --space-8: 2rem;
    --space-9: 2.25rem;
    --space-10: 2.5rem;
    --space-11: 2.75rem;
    --space-12: 3rem;
    --space-14: 3.5rem;
    --space-16: 4rem;
    --space-18: 4.5rem;
    --space-20: 5rem;
    --space-24: 6rem;
    --space-26: 6.5rem;
    --space-30: 7.5rem;
    --radius-sm: 0.6rem;
    --radius-md: 0.75rem;
    --radius-lg: 0.8rem;
    --radius-xl: 1.1rem;
    --size-brand-mark: 2.3rem;
    --size-dot: 0.45rem;
    --size-action-height: 2.8rem;
    --font-size-compact: 0.9rem;
    --font-size-xs: 0.7rem;
    --font-size-sm: 0.75rem;
    --font-size-md: 0.8125rem;
    --font-size-base: 0.875rem;
    --font-size-lg: 0.95rem;
    --font-size-xl: 1rem;
    --font-size-2xl: 1.25rem;
    --font-size-3xl: 1.4rem;
    --font-weight-display: 570;
    --font-weight-medium: 550;
    --font-weight-semibold: 600;
    --font-weight-bold: 650;
    --font-weight-heavy: 700;
    --motion-fast: 160ms;
  }

  :root[data-theme="light"] {
    color-scheme: light;
  }

  :root[data-theme="dark"] {
    color-scheme: dark;
  }

  :root[data-theme="system"] {
    color-scheme: light dark;
  }
}

@layer base {
  body {
    background: var(--color-canvas);
    color: var(--color-text);
    font-family: var(--font-body);
    font-size: 1rem;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizelegibility;
  }

  a {
    color: inherit;
  }

  button,
  select {
    color: inherit;
  }

  ::selection {
    background: light-dark(oklch(84% 0.035 190deg), oklch(38% 0.04 190deg));
    color: var(--color-text);
  }

  :focus-visible {
    outline: 2px solid var(--color-focus);
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: no-preference) {
    html {
      scroll-behavior: smooth;
    }
  }
}
`,
  };
}
