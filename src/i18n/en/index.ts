import { api } from "./api";
import { cli } from "./cli";
import { common } from "./common";
import { config } from "./config";
import { generation } from "./generation";

export const en = {
  api,
  common,
  cli,
  config,
  generation,
} as const;
