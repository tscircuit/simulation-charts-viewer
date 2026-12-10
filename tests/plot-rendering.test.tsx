import { expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import {
  acDecadeSweepCircuitJson,
  mixedTransientCircuit,
} from "../examples/data/circuit-to-svg"
import { mixedScopeCircuit } from "../examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "../lib"

test("transient, logarithmic AC, and scope SVGs preserve plot geometry", () => {
  for (const [name, circuitJson] of Object.entries({
    transient: mixedTransientCircuit,
    logarithmic_ac: acDecadeSweepCircuitJson,
    scope: mixedScopeCircuit,
  })) {
    const markup = renderToStaticMarkup(
      <SimulationChartsViewer circuitJson={circuitJson} acSweepView="both" />,
    )
    const plots = Array.from(
      markup.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/g),
      ([svg]) =>
        svg
          .replace(/id="[^"]+-plot"/g, 'id="plot"')
          .replace(/clip-path="url\(#[^)]+\)"/g, 'clip-path="url(#plot)"'),
    )
    expect(plots.length).toBeGreaterThan(0)
    expect(plots).toMatchSnapshot(name)
  }
})
