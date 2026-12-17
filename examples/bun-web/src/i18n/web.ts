export const web = {
  documentTitle: "Opinionated TS — Web Template",
  readme: {
    description: "A considered starting point for a Preact web application.",
  },
  brand: {
    name: "Opinionated TS",
    descriptor: "Web template",
    homeLabel: "Opinionated TS home",
  },
  navigation: {
    label: "Main navigation",
    overview: "Overview",
    source: "Source code",
  },
  theme: {
    label: "Appearance",
    options: {
      system: "System",
      light: "Light",
      dark: "Dark",
    },
  },
  home: {
    eyebrow: "Opinionated TS · Web starter",
    title: "A considered starting point for the web.",
    intro:
      "A calm, adaptable foundation for building your next idea. The essentials are in place; the product decisions are yours to make.",
    primaryAction: "Explore the generator",
    secondaryAction: "See what is included",
    caption: "Generated with Opinionated TS · Preact · Vite",
  },
  foundation: {
    eyebrow: "The foundation",
    title: "A small set of useful defaults.",
    intro:
      "A native, standards-based foundation that stays close to the browser and leaves room for your own architecture.",
    items: [
      {
        number: "01",
        title: "A focused application layer",
        description:
          "Preact, Signals, and wouter-preact provide a lightweight place for components, state, and client-side routes.",
      },
      {
        number: "02",
        title: "Styles that stay understandable",
        description:
          "Native CSS, CSS Modules, semantic tokens, Lightning CSS, and Stylelint keep presentation close to the platform.",
      },
      {
        number: "03",
        title: "A foundation you can shape",
        description:
          "Accessible HTML, keyboard-friendly navigation, responsive layouts, and reduced-motion support start in the right place.",
      },
    ],
  },
  nextStep: {
    label: "Next step",
    eyebrow: "Make it yours",
    title: "Start with the first real feature.",
    description:
      "Replace this starter content with the needs of your product. Keep the parts that help and remove the ones that do not.",
    exampleLink: "Open the example 404 page",
  },
  notFound: {
    documentTitle: "Page not found — Opinionated TS",
    code: "404 · NOT FOUND",
    title: "This page isn't here.",
    description:
      "The address may be incorrect, or the page may have moved. Return to the overview to continue.",
    homeAction: "Back to overview",
  },
  footer: {
    product: "Opinionated TS · Web template",
    note: "A practical foundation, ready for your ideas.",
  },
} as const;
