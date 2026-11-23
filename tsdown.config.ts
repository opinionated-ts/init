import { defineConfig } from "tsdown";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    cli: "src/cli-main.ts",
  },
  format: "esm",
  exports: false,
  dts: {
    entry: ["src/index.ts"],
  },
  clean: true,
});
