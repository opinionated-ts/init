import { readFile } from "node:fs/promises";
import { ZodError } from "zod";

import { config } from "@/i18n/en/config";

import { projectConfigSchema, type ProjectConfig } from "./schema";

export const ProjectConfigFileErrorCode = {
  InvalidPath: "invalid-path",
  NotFound: "not-found",
  ReadFailed: "read-failed",
  InvalidJson: "invalid-json",
  InvalidShape: "invalid-shape",
} as const;

export type ProjectConfigFileErrorCode =
  (typeof ProjectConfigFileErrorCode)[keyof typeof ProjectConfigFileErrorCode];

export class ProjectConfigFileError extends Error {
  constructor(
    readonly code: ProjectConfigFileErrorCode,
    message: string,
    cause?: unknown,
  ) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ProjectConfigFileError";
  }
}

function getErrorCode(cause: unknown): string | undefined {
  if (typeof cause !== "object" || cause === null || !("code" in cause)) {
    return undefined;
  }

  return typeof cause.code === "string" ? cause.code : undefined;
}

/** Reads, parses, validates, and normalizes a JSON project configuration file. */
export async function loadProjectConfig(path: string): Promise<ProjectConfig> {
  if (path.trim().length === 0) {
    throw new ProjectConfigFileError(
      ProjectConfigFileErrorCode.InvalidPath,
      config.errors.invalidPath,
    );
  }

  let source: string;

  try {
    source = await readFile(path, "utf8");
  } catch (cause) {
    const notFound = getErrorCode(cause) === "ENOENT";

    throw new ProjectConfigFileError(
      notFound ? ProjectConfigFileErrorCode.NotFound : ProjectConfigFileErrorCode.ReadFailed,
      notFound ? config.errors.fileNotFound(path) : config.errors.fileReadFailed(path),
      cause,
    );
  }

  let input: unknown;

  try {
    input = JSON.parse(source);
  } catch (cause) {
    throw new ProjectConfigFileError(
      ProjectConfigFileErrorCode.InvalidJson,
      config.errors.invalidJson,
      cause,
    );
  }

  try {
    return projectConfigSchema.parse(input);
  } catch (cause) {
    const details =
      cause instanceof ZodError
        ? cause.issues
            .map((issue) => {
              const issuePath = issue.path.map(String).join(".");
              return issuePath.length === 0 ? issue.message : `${issuePath}: ${issue.message}`;
            })
            .join("; ")
        : config.errors.invalidShapeFallback;

    throw new ProjectConfigFileError(
      ProjectConfigFileErrorCode.InvalidShape,
      config.errors.invalidShape(details),
      cause,
    );
  }
}
