import { expect, it } from "vitest";

import { web } from "./web";

it("provides the branded starter homepage content", () => {
  expect(web.home.eyebrow).toContain("Opinionated TS");
  expect(web.home.title).toBeTruthy();
});

it("provides the not-found and skip-navigation content", () => {
  expect(web.notFound.code).toContain("404");
  expect(web.skipLink).toBe("Skip to main content");
});
