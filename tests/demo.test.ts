import { describe, expect, it } from "vitest";

import { createProject, ProjectCreationError, ProjectCreationErrorCode } from "@/index";

describe("public API", () => {
  it("exposes project creation and its predictable error contract", () => {
    expect(createProject).toBeTypeOf("function");
    expect(ProjectCreationError).toBeTypeOf("function");
    expect(ProjectCreationErrorCode).toMatchObject({
      InvalidConfiguration: "invalid-configuration",
      ProjectTypeUnavailable: "project-type-unavailable",
      GenerationFailed: "generation-failed",
    });
  });
});
