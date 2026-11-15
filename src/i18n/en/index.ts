import { cli } from "./cli";
import { common } from "./common";
import { config } from "./config";
import { generation } from "./generation";

export const en = {
  common,
  cli,
  config,
  generation,
} as const;
