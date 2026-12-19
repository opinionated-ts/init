import { cspellConfig } from "@opinionated-ts/config";
import { defineConfig } from "cspell";

export default defineConfig({
  ...cspellConfig,

  dictionaries: [
    ...cspellConfig.dictionaries,
    // Custom dictionaries here
  ],

  import: [
    ...cspellConfig.import,
    // Custom import paths here
  ],

  words: [
    ...cspellConfig.words,
    "argjson",
    "Citty",
    "citty",
    "endgroup",
    "ffhw",
    "fjjh",
    "gvrf",
    "hqgx",
    "mhqm",
    "rfgr",
    "rgjp",
    "wpwg",
    "cjwv",
    // Custom words here
  ],

  // Any additional custom configuration here
});
