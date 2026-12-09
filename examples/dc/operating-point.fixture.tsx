import { dcOperatingPointCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={dcOperatingPointCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
