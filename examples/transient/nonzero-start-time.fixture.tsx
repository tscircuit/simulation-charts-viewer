import { nonzeroStartCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={nonzeroStartCircuit}
    containerStyle={{ height: "100%" }}
  />
)
