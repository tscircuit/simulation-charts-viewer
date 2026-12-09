import { parameterOperatingPointCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={parameterOperatingPointCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
