import type { ProjectConfig } from "@/config";
import type { ProjectFileResource, ProjectResourceSet } from "@/project/resources";

import { web } from "@/i18n/en/web";

import type { ProjectToolchain } from "../../toolchain/types";

import { createWebAgentGuidance } from "./guidance";
import { createWebReadme } from "./readme";

function createApp(): ProjectFileResource {
  return {
    path: "src/App.tsx",
    content: `import { useEffect, useRef } from "preact/hooks";
import { Route, Switch, useLocation } from "wouter-preact";

import { SiteHeader } from "./components/SiteHeader";
import { HomePage } from "./features/home/HomePage";
import { NotFoundPage } from "./features/not-found/NotFoundPage";
import { messages } from "./i18n";
import styles from "./App.module.css";

export function App() {
  const [location] = useLocation();
  const initialRender = useRef(true);

  useEffect(() => {
    document.title =
      location === "/" ? messages.web.documentTitle : messages.web.notFound.documentTitle;

    if (initialRender.current) {
      initialRender.current = false;
      return;
    }

    document.querySelector<HTMLElement>("#page-title")?.focus();
  }, [location]);

  return (
    <div className={styles["shell"]}>
      <a className={styles["skip-link"]} href="#main-content">{messages.web.skipLink}</a>
      <SiteHeader />
      <Switch>
        <Route path="/" component={HomePage} />
        <Route component={NotFoundPage} />
      </Switch>
      <footer className={styles["footer"]}>
        <span>{messages.web.footer.product}</span>
        <span>{messages.web.footer.note}</span>
      </footer>
    </div>
  );
}
`,
  };
}

function createSiteHeader(): ProjectFileResource {
  return {
    path: "src/components/SiteHeader.tsx",
    content: `import { Link } from "wouter-preact";

import { messages } from "../i18n";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles["header"]}>
      <div className={styles["inner"]}>
        <Link className={styles["brand"]} href="/" aria-label={messages.web.brand.homeLabel}>
          <span className={styles["mark"]} aria-hidden="true">O</span>
          <span className={styles["brand-text"]}>
            <strong className={styles["brand-name"]}>{messages.web.brand.name}</strong>
            <span className={styles["brand-descriptor"]}>{messages.web.brand.descriptor}</span>
          </span>
        </Link>

        <nav className={styles["navigation"]} aria-label={messages.web.navigation.label}>
          <Link href="/" className={styles["nav-link"]}>{messages.web.navigation.overview}</Link>
          <a
            className={styles["source-link"]}
            href="https://github.com/opinionated-ts/init"
            target="_blank"
            rel="noreferrer"
          >
            {messages.web.navigation.source}
            <span className={styles["external-mark"]} aria-hidden="true">↗</span>
          </a>
        </nav>

      </div>
    </header>
  );
}
`,
  };
}

function createHomePage(): ProjectFileResource {
  return {
    path: "src/features/home/HomePage.tsx",
    content: `import { Link } from "wouter-preact";

import { messages } from "../../i18n";
import styles from "./HomePage.module.css";

export function HomePage() {
  return (
    <main className={styles["page"]} id="main-content" tabIndex={-1}>
      <section className={styles["hero"]} aria-labelledby="page-title">
        <p className={styles["eyebrow"]}>
          <span className={styles["eyebrow-mark"]} aria-hidden="true" />
          {messages.web.home.eyebrow}
        </p>
        <h1 className={styles["title"]} id="page-title" tabIndex={-1}>
          {messages.web.home.title}
        </h1>
        <p className={styles["intro"]}>{messages.web.home.intro}</p>
        <div className={styles["actions"]}>
          <a
            className={styles["primary-action"]}
            href="https://github.com/opinionated-ts/init"
            target="_blank"
            rel="noreferrer"
          >
            {messages.web.home.primaryAction}
            <span aria-hidden="true">↗</span>
          </a>
          <a className={styles["secondary-action"]} href="#foundation">
            {messages.web.home.secondaryAction}
          </a>
        </div>
        <p className={styles["caption"]}>{messages.web.home.caption}</p>
      </section>

      <section className={styles["foundation"]} id="foundation" aria-labelledby="foundation-title">
        <div className={styles["section-heading"]}>
          <p className={styles["section-eyebrow"]}>{messages.web.foundation.eyebrow}</p>
          <h2 className={styles["section-title"]} id="foundation-title">{messages.web.foundation.title}</h2>
          <p className={styles["section-description"]}>{messages.web.foundation.intro}</p>
        </div>

        <div className={styles["cards"]}>
          {messages.web.foundation.items.map((item) => (
            <article className={styles["card"]} key={item.number}>
              <span className={styles["card-number"]}>{item.number}</span>
              <h3 className={styles["card-title"]}>{item.title}</h3>
              <p className={styles["card-description"]}>{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles["next-step"]} aria-label={messages.web.nextStep.label}>
        <div>
          <p className={styles["section-eyebrow"]}>{messages.web.nextStep.eyebrow}</p>
          <h2 className={styles["next-step-title"]}>{messages.web.nextStep.title}</h2>
          <p className={styles["next-step-description"]}>{messages.web.nextStep.description}</p>
        </div>
        <Link className={styles["next-link"]} href="/404">
          {messages.web.nextStep.exampleLink}
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    </main>
  );
}
`,
  };
}

function createNotFoundPage(): ProjectFileResource {
  return {
    path: "src/features/not-found/NotFoundPage.tsx",
    content: `import { Link } from "wouter-preact";

import { messages } from "../../i18n";
import styles from "./NotFoundPage.module.css";

export function NotFoundPage() {
  return (
    <main className={styles["page"]} id="main-content" tabIndex={-1}>
      <section className={styles["content"]} aria-labelledby="page-title">
        <p className={styles["code"]}>{messages.web.notFound.code}</p>
        <h1 className={styles["title"]} id="page-title" tabIndex={-1}>{messages.web.notFound.title}</h1>
        <p className={styles["description"]}>{messages.web.notFound.description}</p>
        <Link className={styles["home-link"]} href="/">
          {messages.web.notFound.homeAction}
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    </main>
  );
}
`,
  };
}

function createApplicationEntry(): ProjectFileResource {
  return {
    path: "src/main.tsx",
    content: `import { render } from "preact";

import { App } from "./App";
import "./styles/global.css";

const root = document.getElementById("app");

if (!root) {
  throw new Error("Application root not found.");
}

render(<App />, root);
`,
  };
}

function createMessages(): ProjectFileResource {
  return {
    path: "src/i18n/web.ts",
    content: `export const web = ${JSON.stringify(web, null, 2)} as const;
`,
  };
}

function createMessageIndex(): ProjectFileResource {
  return {
    path: "src/i18n/index.ts",
    content: `import { web } from "./web";

export const messages = { web } as const;
`,
  };
}

function createStarterTests(config: ProjectConfig): ProjectFileResource {
  const { testImport, testFunction } =
    config.tools.testRunner === "bun"
      ? { testImport: 'import { expect, test } from "bun:test";', testFunction: "test" }
      : { testImport: 'import { expect, it } from "vitest";', testFunction: "it" };

  return {
    path: "src/i18n/web.test.ts",
    content: `${testImport}

import { web } from "./web";

${testFunction}("provides the branded starter homepage content", () => {
  expect(web.home.eyebrow).toContain("Opinionated TS");
  expect(web.home.title).toBeTruthy();
});

${testFunction}("provides the not-found and skip-navigation content", () => {
  expect(web.notFound.code).toContain("404");
  expect(web.skipLink).toBe("Skip to main content");
});
`,
  };
}

/** Returns the Preact application as focused, reusable file resources. */
export function createWebApplicationResources(
  config: ProjectConfig,
  toolchain: ProjectToolchain,
): ProjectResourceSet {
  return {
    files: [
      createMessages(),
      createMessageIndex(),
      createStarterTests(config),
      createApp(),
      createSiteHeader(),
      createWebAgentGuidance(config, toolchain),
      createHomePage(),
      createNotFoundPage(),
      createApplicationEntry(),
      createWebReadme(config),
    ],
  };
}
