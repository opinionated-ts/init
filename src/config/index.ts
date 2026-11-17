export { loadProjectConfig, ProjectConfigFileError, ProjectConfigFileErrorCode } from "./load";
export { projectConfigSchema } from "./schema";
export type { ProjectConfig, ProjectConfigInput, ProjectType } from "./schema";

import { projectConfigSchema } from "./schema";

export function normalizeProjectConfig(input: unknown) {
  return projectConfigSchema.parse(input);
}
