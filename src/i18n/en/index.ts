import { api } from "./api";
import { cli } from "./cli";
import { common } from "./common";
import { config } from "./config";
import { ecosystemPackageMessages } from "./ecosystem";
import { generation } from "./generation";

export const en = {
  api,
  common,
  cli,
  config,
  ecosystem: ecosystemPackageMessages,
  generation,
} as const;
