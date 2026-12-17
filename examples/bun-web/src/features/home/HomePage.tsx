import { Link } from "wouter-preact";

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
          <h2 className={styles["section-title"]} id="foundation-title">
            {messages.web.foundation.title}
          </h2>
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
