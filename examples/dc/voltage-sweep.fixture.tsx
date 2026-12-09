import { dcVoltageSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={dcVoltageSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
