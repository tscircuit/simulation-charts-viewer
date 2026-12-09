import { acDecadeSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={acDecadeSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
