import { expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import {
  acDecadeSweepCircuitJson,
  mixedTransientCircuit,
} from "../examples/data/circuit-to-svg"
import { mixedScopeCircuit } from "../examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "../lib"

test("adaptive timestamps keep distinct pulses after a dense transient", () => {
  // The first 30,000 samples fit in one pixel. Each later sample is
  // separated from the previous one by more than 70 pixels.
  const dense = Array.from({ length: 30_000 }, (_, i) => i / 1e8)
  const pulses = [0, 4, 0, 1, 0, -3, 0, -1, 0, 0]
  const markup = renderToStaticMarkup(
    <SimulationChartsViewer
      circuitJson={[
        {
          type: "simulation_experiment",
          simulation_experiment_id: "adaptive",
          name: "Adaptive transient",
          experiment_type: "spice_transient_analysis",
        },
        {
          type: "simulation_transient_voltage_graph",
          simulation_transient_voltage_graph_id: "out",
          simulation_experiment_id: "adaptive",
          start_time_ms: 0,
          end_time_ms: 1,
          time_per_step: 1e-8,
          timestamps_ms: [...dense, ...pulses.map((_, i) => (i + 1) / 10)],
          voltage_levels: [...dense.map(() => 0), ...pulses],
        },
      ]}
    />,
  )
  const path = markup.match(/<path [^>]*\bd="([^"]+)"/)?.[1]
  expect(path?.split(" ").length).toBe(2 + pulses.length)
  expect(path).toMatchSnapshot()
})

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
