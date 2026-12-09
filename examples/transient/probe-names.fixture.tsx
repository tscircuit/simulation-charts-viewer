import { probeNamesCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={probeNamesCircuit}
    containerStyle={{ height: "100%" }}
  />
)
