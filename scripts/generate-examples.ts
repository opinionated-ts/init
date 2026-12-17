import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { createProject } from "../src";
import { normalizeProjectConfig } from "../src/config";
import { runtimeNames, supportedProjectTypes } from "../src/config/schema";
import { getEcosystemPackageChoices } from "../src/ecosystem/catalog";

const executeFile = promisify(execFile);
const projectRoot = dirname(fileURLToPath(import.meta.url));
const examplesDirectory = join(projectRoot, "..", "examples");
const identity = {
  GIT_AUTHOR_NAME: "Opinionated TS Examples",
  GIT_AUTHOR_EMAIL: "examples@opinionated-ts.invalid",
  GIT_COMMITTER_NAME: "Opinionated TS Examples",
  GIT_COMMITTER_EMAIL: "examples@opinionated-ts.invalid",
} as const;

async function replaceExample(source: string, destination: string, backup: string): Promise<void> {
  let hasBackup = false;

  try {
    await rename(destination, backup);
    hasBackup = true;
  } catch (cause) {
    if (!isMissingPath(cause)) {
      throw cause;
    }
  }

  try {
    await rename(source, destination);
    await rm(backup, { recursive: true, force: true });
  } catch (cause) {
    if (hasBackup) {
      await rm(destination, { recursive: true, force: true });
      await rename(backup, destination);
    }

    throw cause;
  }
}

function isMissingPath(cause: unknown): boolean {
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === "ENOENT";
}

type ExampleRuntime = (typeof runtimeNames)[number];
type ExampleProjectType = (typeof supportedProjectTypes)[number];

async function generateExample(
  runtime: ExampleRuntime,
  type: ExampleProjectType,
  temporaryDirectory: string,
): Promise<void> {
  const name = `${runtime}-${type}`;
  const input = {
    project: { type, name, destination: temporaryDirectory },
    runtime: { name: runtime },
  };
  const defaults = normalizeProjectConfig(input);
  const result = await createProject({
    ...input,
    ecosystemPackages: getEcosystemPackageChoices(runtime, defaults.runtime.version, true),
  });

  if (!result.ok) {
    throw result.error;
  }

  const generatedDirectory = result.value.destination;
  const gitDirectory = join(generatedDirectory, ".git");
  const destination = join(examplesDirectory, name);
  const backup = join(temporaryDirectory, `.previous-${name}`);

  await rm(gitDirectory, { recursive: true, force: true });
  await replaceExample(generatedDirectory, destination, backup);
}

async function formatExample(runtime: ExampleRuntime, type: ExampleProjectType): Promise<void> {
  await executeFile("bun", ["x", "oxfmt", "--write"], {
    cwd: join(examplesDirectory, `${runtime}-${type}`),
    windowsHide: true,
  });
}

async function generateExamples(): Promise<void> {
  await mkdir(examplesDirectory, { recursive: true });

  const temporaryDirectory = await mkdtemp(join(examplesDirectory, ".generation-"));
  const previousIdentity = Object.fromEntries(
    Object.keys(identity).map((key) => [key, process.env[key]]),
  );

  for (const [key, value] of Object.entries(identity)) {
    process.env[key] ??= value;
  }

  try {
    const combinations = runtimeNames.flatMap((runtime) =>
      supportedProjectTypes.map((type) => ({ runtime, type })),
    );

    const results = await Promise.allSettled(
      combinations.map(({ runtime, type }) => generateExample(runtime, type, temporaryDirectory)),
    );
    const failure = results.find((result) => result.status === "rejected");

    if (failure?.status === "rejected") {
      throw failure.reason;
    }

    const formattingResults = await Promise.allSettled(
      combinations.map(({ runtime, type }) => formatExample(runtime, type)),
    );
    const formattingFailure = formattingResults.find((result) => result.status === "rejected");

    if (formattingFailure?.status === "rejected") {
      throw formattingFailure.reason;
    }
  } finally {
    for (const [key, value] of Object.entries(previousIdentity)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }

    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

await generateExamples();
