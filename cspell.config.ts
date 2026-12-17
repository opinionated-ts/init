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
    "blinkmacsystemfont",
    "Citty",
    "citty",
    "endgroup",
    "ffhw",
    "fjjh",
    "gvrf",
    "hqgx",
    "lightningcss",
    "mhqm",
    "rfgr",
    "rgjp",
    "Segoe",
    "wouter",
    "wpwg",
    "cjwv",
    "WCAG",
    // Custom words here
  ],

  // Any additional custom configuration here
});
