import { defineConfig } from "cspell";

export default defineConfig({
  version: "0.2",
  language: "en",
  words: ["commitlint", "lightningcss", "nums", "tsgolint", "wouter"],
  ignorePaths: ["node_modules/**", "dist/**"],
});
