import { longLabelsCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={longLabelsCircuit}
    containerStyle={{ height: "100%" }}
  />
)
