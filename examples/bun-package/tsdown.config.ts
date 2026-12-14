import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts"],
  format: "esm",
  exports: { legacy: true },
  dts: true,
  clean: true,
});
