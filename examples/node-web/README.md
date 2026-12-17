# node-web

A considered starting point for a Preact web application.

This repository was generated from the **Opinionated TS web template**.

## Development

    bun install
    bun run dev

## Scripts

- dev: start the Vite development server.
- build: create the production build in dist/.
- preview: preview the production build locally.
- tests: run the configured test suite.
- check: run configured project checks, including Stylelint.
- fix: apply configured source and style fixes.

## Application

- Preact and wouter-preact provide the client-side application and routing.
- CSS Modules keep component styles local; global CSS defines tokens and document defaults.
- The theme selector supports system, light, and dark preferences and remembers the selection in browser storage.
- The catch-all route renders the application 404 page.

## Static hosting

The generated public/_redirects file provides an SPA fallback on hosts that support the Netlify redirects format. Other static hosts may require an equivalent rewrite of unknown paths to /index.html. The application 404 route does not by itself guarantee an HTTP 404 status from the hosting provider.
