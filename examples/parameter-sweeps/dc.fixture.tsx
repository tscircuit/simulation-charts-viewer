import { parameterDcSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={parameterDcSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
