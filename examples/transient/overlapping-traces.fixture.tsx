import { overlappingCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={overlappingCircuit}
    containerStyle={{ height: "100%" }}
  />
)
