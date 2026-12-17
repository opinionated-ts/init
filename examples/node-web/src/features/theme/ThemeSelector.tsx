import { useSignal } from "@preact/signals";
import { useEffect } from "preact/hooks";

import { messages } from "../../i18n";
import { isThemePreference, type ThemePreference } from "./preference";
import styles from "./ThemeSelector.module.css";

function saveThemePreference(preference: ThemePreference): void {
  const root = document.documentElement;
  const storageKey = root.dataset["themeStorageKey"];

  root.dataset["theme"] = preference;

  try {
    if (storageKey) {
      localStorage.setItem(storageKey, preference);
    }
  } catch {
    // The current page theme still applies when browser storage is unavailable.
  }
}

export function ThemeSelector() {
  const preference = useSignal<ThemePreference>("system");

  useEffect(() => {
    const initialPreference = document.documentElement.dataset["theme"] ?? "system";

    if (isThemePreference(initialPreference)) {
      preference.value = initialPreference;
    }
  }, []);

  function handleChange(event: Event) {
    const target = event.currentTarget;

    if (!(target instanceof HTMLSelectElement) || !isThemePreference(target.value)) {
      return;
    }

    preference.value = target.value;
    saveThemePreference(target.value);
  }

  return (
    <label className={styles["control"]}>
      <span className={styles["label"]}>{messages.web.theme.label}</span>
      <select
        className={styles["select"]}
        value={preference.value}
        onChange={handleChange}
        aria-label={messages.web.theme.label}
      >
        <option value="system">{messages.web.theme.options.system}</option>
        <option value="light">{messages.web.theme.options.light}</option>
        <option value="dark">{messages.web.theme.options.dark}</option>
      </select>
    </label>
  );
}
