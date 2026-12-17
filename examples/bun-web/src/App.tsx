import { useEffect, useRef } from "preact/hooks";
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
      <a className={styles["skip-link"]} href="#main-content">
        {messages.web.skipLink}
      </a>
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
