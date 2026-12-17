export type ThemePreference = "system" | "light" | "dark";

export function isThemePreference(value: string): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}
