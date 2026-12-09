import { defineConfig } from "tsup"

export default defineConfig({
  entry: ["lib/index.ts", "lib/data/index.ts", "lib/signal-integrity/index.ts"],
  format: "esm",
  platform: "neutral",
  dts: true,
  sourcemap: true,
  clean: true,
  external: [
    "react",
    "react-dom",
    "react/jsx-runtime",
    "circuit-json",
    "@tscircuit/pcb-viewer",
  ],
})
