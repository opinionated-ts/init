import { expect, test } from "bun:test";

import { isThemePreference } from "./preference";

test("accepts each supported theme preference", () => {
  expect(isThemePreference("system")).toBe(true);
  expect(isThemePreference("light")).toBe(true);
  expect(isThemePreference("dark")).toBe(true);
});

test("rejects unsupported theme preferences", () => {
  expect(isThemePreference("sepia")).toBe(false);
  expect(isThemePreference("")).toBe(false);
});
