import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import { messages } from "./i18n/en";

const semanticVersionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const version = process.argv[2];

if (version === undefined || !semanticVersionPattern.test(version)) {
  throw new Error(messages.errors.invalidSemanticReleaseVersion);
}

const versionFilePath = fileURLToPath(new URL("../src/cli/version.ts", import.meta.url));

await writeFile(versionFilePath, `export const cliVersion = ${JSON.stringify(version)};\n`, "utf8");
