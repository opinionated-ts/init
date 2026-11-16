import { tryResultAsync } from "@opinionated-ts/result";
import { execFile } from "node:child_process";
import { constants } from "node:fs";
import {
  copyFile,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rm,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { basename, dirname, isAbsolute, join, parse, resolve, win32 } from "node:path";
import { promisify } from "node:util";

import type { GeneratedProjectFile, ProjectPlan } from "@/project/resources";

import { generationMessages } from "@/i18n/en/generation";

const executeFile = promisify(execFile);

const initialBranch = "main";
const initialCommitMessage = "chore: initialize project";
const initialTag = "v0.0.0";

/** Stable codes for project-generation failures. */
export const ProjectGenerationErrorCode = {
  InvalidDestination: "invalid-destination",
  DestinationNotEmpty: "destination-not-empty",
  DestinationChanged: "destination-changed",
  InvalidProjectPlan: "invalid-project-plan",
  InvalidFilePath: "invalid-file-path",
  ConflictingFilePath: "conflicting-file-path",
  FileWriteFailed: "file-write-failed",
  GitInitializationFailed: "git-initialization-failed",
  PublishFailed: "publish-failed",
  UnexpectedFailure: "unexpected-failure",
} as const;

/** Union of supported project-generation error codes. */
export type ProjectGenerationErrorCode =
  (typeof ProjectGenerationErrorCode)[keyof typeof ProjectGenerationErrorCode];

function getErrorMessage(
  code: ProjectGenerationErrorCode,
  destination: string,
  filePath?: string,
): string {
  switch (code) {
    case ProjectGenerationErrorCode.InvalidDestination:
      return generationMessages.invalidDestination;
    case ProjectGenerationErrorCode.DestinationNotEmpty:
      return generationMessages.destinationNotEmpty(destination);
    case ProjectGenerationErrorCode.DestinationChanged:
      return generationMessages.destinationChanged(destination);
    case ProjectGenerationErrorCode.InvalidProjectPlan:
      return generationMessages.invalidProjectPlan;
    case ProjectGenerationErrorCode.InvalidFilePath:
      return generationMessages.invalidFilePath(filePath ?? "");
    case ProjectGenerationErrorCode.ConflictingFilePath:
      return generationMessages.conflictingFilePath(filePath ?? "");
    case ProjectGenerationErrorCode.FileWriteFailed:
      return generationMessages.fileWriteFailed(filePath ?? "");
    case ProjectGenerationErrorCode.GitInitializationFailed:
      return generationMessages.gitInitializationFailed(destination);
    case ProjectGenerationErrorCode.PublishFailed:
      return generationMessages.publishFailed(destination);
    case ProjectGenerationErrorCode.UnexpectedFailure:
      return generationMessages.unexpectedFailure(destination);
    default:
      return generationMessages.unexpectedFailure(destination);
  }
}

/** Actionable failure returned by the project-generation pipeline. */
export class ProjectGenerationError extends Error {
  constructor(
    readonly code: ProjectGenerationErrorCode,
    readonly destination: string,
    readonly filePath?: string,
    cause?: unknown,
  ) {
    super(
      getErrorMessage(code, destination, filePath),
      cause === undefined ? undefined : { cause },
    );
    this.name = "ProjectGenerationError";
  }
}

/** Details about a successfully generated local project. */
export interface GeneratedProject {
  destination: string;
  fileCount: number;
  installCommand: "bun install" | "pnpm install";
  branch: typeof initialBranch;
  commit: string;
  tag: typeof initialTag;
}

interface DestinationInfo {
  path: string;
  exists: boolean;
}

interface ValidatedProjectPlan {
  files: GeneratedProjectFile[];
  installCommand: GeneratedProject["installCommand"];
}

function isErrorCode(cause: unknown, code: string): boolean {
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === code;
}

function hasControlCharacter(value: string): boolean {
  return Array.from(value).some((character) => {
    const codePoint = character.codePointAt(0) ?? 0;

    return codePoint <= 0x1f || codePoint === 0x7f;
  });
}

function isInvalidPathSegment(segment: string): boolean {
  const deviceName = segment.split(".")[0]?.trimEnd().toUpperCase();

  return (
    segment.length === 0 ||
    segment === "." ||
    segment === ".." ||
    segment.toLowerCase() === ".git" ||
    segment.includes("\\") ||
    /[<>:"|?*]/.test(segment) ||
    hasControlCharacter(segment) ||
    /[. ]$/.test(segment) ||
    /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(deviceName ?? "")
  );
}

function validateFilePath(filePath: string, destination: string): string[] {
  const segments = filePath.split("/");
  const invalidSegment = segments.some(isInvalidPathSegment);

  if (
    filePath.length === 0 ||
    filePath.startsWith("/") ||
    filePath.includes("\\") ||
    /^[a-z]:/i.test(filePath) ||
    invalidSegment
  ) {
    throw new ProjectGenerationError(
      ProjectGenerationErrorCode.InvalidFilePath,
      destination,
      filePath,
    );
  }

  return segments;
}

function validateProjectPlan(plan: ProjectPlan, destination: string): ValidatedProjectPlan {
  if (
    typeof plan !== "object" ||
    plan === null ||
    !Array.isArray(plan.files) ||
    typeof plan.package !== "object" ||
    plan.package === null
  ) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidProjectPlan, destination);
  }

  const packageManager = plan.package.packageManager;
  const hasSupportedPackageManager =
    typeof packageManager === "string" &&
    /^(?:bun|pnpm)@\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/.test(packageManager);
  const installCommand = hasSupportedPackageManager
    ? packageManager.startsWith("bun@")
      ? "bun install"
      : "pnpm install"
    : undefined;

  if (
    typeof plan.package.name !== "string" ||
    typeof plan.package.version !== "string" ||
    installCommand === undefined
  ) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidProjectPlan, destination);
  }

  const files = [
    ...plan.files,
    {
      path: "package.json",
      content: `${JSON.stringify(plan.package, null, 2)}\n`,
    },
  ];

  const filePaths = new Set<string>();

  for (const file of files) {
    if (typeof file?.path !== "string" || typeof file.content !== "string") {
      throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidProjectPlan, destination);
    }

    const segments = validateFilePath(file.path, destination);
    const pathKey = file.path.normalize("NFC").toLowerCase();

    if (filePaths.has(pathKey)) {
      throw new ProjectGenerationError(
        ProjectGenerationErrorCode.ConflictingFilePath,
        destination,
        file.path,
      );
    }

    filePaths.add(pathKey);

    for (let index = 1; index < segments.length; index += 1) {
      const parentKey = segments.slice(0, index).join("/").normalize("NFC").toLowerCase();

      if (filePaths.has(parentKey)) {
        throw new ProjectGenerationError(
          ProjectGenerationErrorCode.ConflictingFilePath,
          destination,
          file.path,
        );
      }
    }
  }

  for (const file of files) {
    const segments = file.path.split("/");

    for (let index = 1; index < segments.length; index += 1) {
      const parentPath = segments.slice(0, index).join("/").normalize("NFC").toLowerCase();

      if (filePaths.has(parentPath)) {
        throw new ProjectGenerationError(
          ProjectGenerationErrorCode.ConflictingFilePath,
          destination,
          file.path,
        );
      }
    }
  }

  return {
    files: files.toSorted((left, right) =>
      left.path < right.path ? -1 : left.path > right.path ? 1 : 0,
    ),
    installCommand,
  };
}

async function inspectDestination(destination: string): Promise<DestinationInfo> {
  if (
    typeof destination !== "string" ||
    destination.trim().length === 0 ||
    destination.includes("\0") ||
    (win32.isAbsolute(destination) && !isAbsolute(destination)) ||
    (/^[a-z]:/i.test(destination) && !win32.isAbsolute(destination))
  ) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidDestination, destination);
  }

  const absolutePath = resolve(destination);

  if (absolutePath === parse(absolutePath).root) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidDestination, destination);
  }

  const parentPath = dirname(absolutePath);
  const directoryName = basename(absolutePath);

  if (isInvalidPathSegment(directoryName)) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidDestination, destination);
  }
  let realParentPath: string;

  try {
    realParentPath = await realpath(parentPath);
  } catch (cause) {
    throw new ProjectGenerationError(
      ProjectGenerationErrorCode.InvalidDestination,
      destination,
      undefined,
      cause,
    );
  }

  const targetPath = join(realParentPath, directoryName);
  let targetInfo: Awaited<ReturnType<typeof lstat>>;

  try {
    targetInfo = await lstat(targetPath);
  } catch (cause) {
    if (isErrorCode(cause, "ENOENT")) {
      return { path: targetPath, exists: false };
    }

    throw new ProjectGenerationError(
      ProjectGenerationErrorCode.InvalidDestination,
      destination,
      undefined,
      cause,
    );
  }

  if (!targetInfo.isDirectory() || targetInfo.isSymbolicLink()) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.InvalidDestination, destination);
  }

  let entries: string[];

  try {
    entries = await readdir(targetPath);
  } catch (cause) {
    throw new ProjectGenerationError(
      ProjectGenerationErrorCode.InvalidDestination,
      destination,
      undefined,
      cause,
    );
  }

  if (entries.length > 0) {
    throw new ProjectGenerationError(ProjectGenerationErrorCode.DestinationNotEmpty, targetPath);
  }

  return { path: targetPath, exists: true };
}

async function writePlannedFiles(
  stagingPath: string,
  files: readonly GeneratedProjectFile[],
  destination: string,
): Promise<void> {
  const results = await Promise.allSettled(
    files.map(async (file) => {
      const filePath = join(stagingPath, ...file.path.split("/"));

      try {
        await mkdir(dirname(filePath), { recursive: true });
        await writeFile(filePath, file.content, { encoding: "utf8", flag: "wx" });
      } catch (cause) {
        throw new ProjectGenerationError(
          ProjectGenerationErrorCode.FileWriteFailed,
          destination,
          file.path,
          cause,
        );
      }
    }),
  );
  const failure = results.find((result) => result.status === "rejected");

  if (failure?.status === "rejected") {
    throw failure.reason;
  }
}

async function runGit(stagingPath: string, args: string[], destination: string): Promise<string> {
  try {
    const result = await executeFile("git", args, {
      cwd: stagingPath,
      windowsHide: true,
      maxBuffer: 16 * 1024 * 1024,
    });

    return result.stdout.trim();
  } catch (cause) {
    throw new ProjectGenerationError(
      ProjectGenerationErrorCode.GitInitializationFailed,
      destination,
      undefined,
      cause,
    );
  }
}

async function initializeGit(stagingPath: string, destination: string): Promise<string> {
  await runGit(stagingPath, ["init", "--initial-branch", initialBranch], destination);
  await runGit(stagingPath, ["add", "--all", "--force"], destination);
  await runGit(stagingPath, ["commit", "-m", initialCommitMessage], destination);
  await runGit(stagingPath, ["tag", initialTag], destination);

  return runGit(stagingPath, ["rev-parse", "HEAD"], destination);
}

async function copyDirectoryContents(
  sourcePath: string,
  destinationPath: string,
  createdFiles: string[],
  createdDirectories: string[],
): Promise<void> {
  const entries = await readdir(sourcePath, { withFileTypes: true });
  const results = await Promise.allSettled(
    entries.map(async (entry) => {
      const sourceEntry = join(sourcePath, entry.name);
      const destinationEntry = join(destinationPath, entry.name);

      if (entry.isDirectory()) {
        await mkdir(destinationEntry);
        createdDirectories.push(destinationEntry);
        await copyDirectoryContents(
          sourceEntry,
          destinationEntry,
          createdFiles,
          createdDirectories,
        );
        return;
      }

      if (entry.isFile()) {
        await copyFile(sourceEntry, destinationEntry, constants.COPYFILE_EXCL);
        createdFiles.push(destinationEntry);
        return;
      }

      throw new Error("The staging directory contains an unsupported entry.");
    }),
  );
  const failure = results.find((result) => result.status === "rejected");

  if (failure?.status === "rejected") {
    throw failure.reason;
  }
}

async function rollbackPublishedProject(
  createdFiles: readonly string[],
  createdDirectories: readonly string[],
): Promise<unknown[]> {
  const failures: unknown[] = [];
  const fileResults = await Promise.all(
    createdFiles.map(async (filePath) => {
      try {
        await unlink(filePath);
        return undefined;
      } catch (cause) {
        return isErrorCode(cause, "ENOENT") ? undefined : cause;
      }
    }),
  );

  failures.push(...fileResults.filter((failure) => failure !== undefined));

  // Remove directories in reverse creation order so children are removed first.
  for (const directoryPath of createdDirectories.toReversed()) {
    try {
      // oxlint-disable-next-line no-await-in-loop
      await rmdir(directoryPath);
    } catch (cause) {
      if (!isErrorCode(cause, "ENOENT") && !isErrorCode(cause, "ENOTEMPTY")) {
        failures.push(cause);
      }
    }
  }

  return failures;
}

async function publishProject(stagingPath: string, destination: DestinationInfo): Promise<void> {
  const createdFiles: string[] = [];
  const createdDirectories: string[] = [];

  try {
    if (destination.exists) {
      const entries = await readdir(destination.path);

      if (entries.length > 0) {
        throw new ProjectGenerationError(
          ProjectGenerationErrorCode.DestinationChanged,
          destination.path,
        );
      }
    } else {
      try {
        await mkdir(destination.path);
        createdDirectories.push(destination.path);
      } catch (cause) {
        if (isErrorCode(cause, "EEXIST")) {
          throw new ProjectGenerationError(
            ProjectGenerationErrorCode.DestinationChanged,
            destination.path,
            undefined,
            cause,
          );
        }

        throw cause;
      }
    }

    await copyDirectoryContents(stagingPath, destination.path, createdFiles, createdDirectories);
  } catch (cause) {
    const rollbackFailures = await rollbackPublishedProject(createdFiles, createdDirectories);

    if (cause instanceof ProjectGenerationError && rollbackFailures.length === 0) {
      throw cause;
    }

    throw new ProjectGenerationError(
      ProjectGenerationErrorCode.PublishFailed,
      destination.path,
      undefined,
      rollbackFailures.length === 0 ? cause : new AggregateError([cause, ...rollbackFailures]),
    );
  }
}

/**
 * Writes a validated project plan to a new or empty destination and initializes
 * a local Git repository containing the generated files.
 *
 * The destination is never overwritten. Dependencies are not installed; the
 * returned install command lets the caller present the next step.
 */
export function generateProject(plan: ProjectPlan, destination: string) {
  return tryResultAsync(
    async () => {
      const validatedPlan = validateProjectPlan(plan, destination);
      const destinationInfo = await inspectDestination(destination);
      const stagingPath = await mkdtemp(
        join(dirname(destinationInfo.path), ".opinionated-ts-init-"),
      );

      try {
        await writePlannedFiles(stagingPath, validatedPlan.files, destinationInfo.path);
        const commit = await initializeGit(stagingPath, destinationInfo.path);
        await publishProject(stagingPath, destinationInfo);

        return {
          destination: destinationInfo.path,
          fileCount: validatedPlan.files.length,
          installCommand: validatedPlan.installCommand,
          branch: initialBranch,
          commit,
          tag: initialTag,
        } satisfies GeneratedProject;
      } finally {
        await rm(stagingPath, { recursive: true, force: true });
      }
    },
    (cause) =>
      cause instanceof ProjectGenerationError
        ? cause
        : new ProjectGenerationError(
            ProjectGenerationErrorCode.UnexpectedFailure,
            destination,
            undefined,
            cause,
          ),
  );
}
