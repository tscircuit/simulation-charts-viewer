import type { CircuitJson } from "circuit-json"
import results from "examples/data/circuit-to-svg/multi-probe.json"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={results.graphs as CircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
