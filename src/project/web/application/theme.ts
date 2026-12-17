import type { ProjectConfig } from "@/config";
import type { ProjectFileResource } from "@/project/resources";

function createThemePreference(): ProjectFileResource {
  return {
    path: "src/features/theme/preference.ts",
    content: `export type ThemePreference = "system" | "light" | "dark";

export function isThemePreference(value: string): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}
`,
  };
}

function createThemeSelector(): ProjectFileResource {
  return {
    path: "src/features/theme/ThemeSelector.tsx",
    content: `import { useSignal } from "@preact/signals";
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
`,
  };
}

function createThemePreferenceTests(config: ProjectConfig): ProjectFileResource {
  const { testImport, testFunction } =
    config.tools.testRunner === "bun"
      ? { testImport: 'import { expect, test } from "bun:test";', testFunction: "test" }
      : { testImport: 'import { expect, test } from "vitest";', testFunction: "test" };

  return {
    path: "src/features/theme/preference.test.ts",
    content: `${testImport}

import { isThemePreference } from "./preference";

${testFunction}("accepts each supported theme preference", () => {
  expect(isThemePreference("system")).toBe(true);
  expect(isThemePreference("light")).toBe(true);
  expect(isThemePreference("dark")).toBe(true);
});

${testFunction}("rejects unsupported theme preferences", () => {
  expect(isThemePreference("sepia")).toBe(false);
  expect(isThemePreference("")).toBe(false);
});
`,
  };
}

/** Returns the theme selector, its preference model, and a runner-compatible test. */
export function createThemeResources(config: ProjectConfig): ProjectFileResource[] {
  return [createThemePreference(), createThemeSelector(), createThemePreferenceTests(config)];
}
