import { parameterAcSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={parameterAcSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
