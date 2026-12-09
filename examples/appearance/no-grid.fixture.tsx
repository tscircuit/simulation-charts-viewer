import { mixedTransientCircuit } from "examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={mixedTransientCircuit}
    hideGrid
    containerStyle={{ height: "100%" }}
  />
)
