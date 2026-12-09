import { acLinearSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={acLinearSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
