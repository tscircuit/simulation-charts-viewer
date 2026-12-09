import { acOctaveSweepCircuitJson } from "examples/data/circuit-to-svg/non-transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={acOctaveSweepCircuitJson}
    containerStyle={{ height: "100%" }}
  />
)
