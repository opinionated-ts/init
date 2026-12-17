import { Link } from "wouter-preact";

import { messages } from "../../i18n";
import styles from "./NotFoundPage.module.css";

export function NotFoundPage() {
  return (
    <main className={styles["page"]} id="main-content" tabIndex={-1}>
      <section className={styles["content"]} aria-labelledby="page-title">
        <p className={styles["code"]}>{messages.web.notFound.code}</p>
        <h1 className={styles["title"]} id="page-title" tabIndex={-1}>
          {messages.web.notFound.title}
        </h1>
        <p className={styles["description"]}>{messages.web.notFound.description}</p>
        <Link className={styles["home-link"]} href="/">
          {messages.web.notFound.homeAction}
          <span aria-hidden="true">→</span>
        </Link>
      </section>
    </main>
  );
}
