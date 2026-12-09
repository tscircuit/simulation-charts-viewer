import { dcCurrentSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={dcCurrentSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
