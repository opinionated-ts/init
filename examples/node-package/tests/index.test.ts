import { expect, it } from "vitest";

import { greet } from "../src/index";

it("greets the provided name", () => {
  expect(greet("TypeScript")).toBe("Hello, TypeScript!");
});
