import { expect, test } from "bun:test";

import { web } from "./web";

test("provides the branded starter homepage content", () => {
  expect(web.home.eyebrow).toContain("Opinionated TS");
  expect(web.home.title).toBeTruthy();
});

test("provides the not-found and skip-navigation content", () => {
  expect(web.notFound.code).toContain("404");
  expect(web.skipLink).toBe("Skip to main content");
});
