import { expect, test } from "bun:test";

import { greet } from "../src/index";

test("greets the provided name", () => {
  expect(greet("TypeScript")).toBe("Hello, TypeScript!");
});
