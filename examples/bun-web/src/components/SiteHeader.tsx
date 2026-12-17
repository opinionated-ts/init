import { Link } from "wouter-preact";

import { ThemeSelector } from "../features/theme/ThemeSelector";
import { messages } from "../i18n";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles["header"]}>
      <div className={styles["inner"]}>
        <Link className={styles["brand"]} href="/" aria-label={messages.web.brand.homeLabel}>
          <span className={styles["mark"]} aria-hidden="true">
            O
          </span>
          <span className={styles["brand-text"]}>
            <strong className={styles["brand-name"]}>{messages.web.brand.name}</strong>
            <span className={styles["brand-descriptor"]}>{messages.web.brand.descriptor}</span>
          </span>
        </Link>

        <nav className={styles["navigation"]} aria-label={messages.web.navigation.label}>
          <Link href="/" className={styles["nav-link"]}>
            {messages.web.navigation.overview}
          </Link>
          <a
            className={styles["source-link"]}
            href="https://github.com/opinionated-ts/init"
            target="_blank"
            rel="noreferrer"
          >
            {messages.web.navigation.source}
            <span className={styles["external-mark"]} aria-hidden="true">
              ↗
            </span>
          </a>
        </nav>

        <ThemeSelector />
      </div>
    </header>
  );
}
