import { parameterTransientCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={parameterTransientCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
