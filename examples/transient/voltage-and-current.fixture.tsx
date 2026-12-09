import { mixedTransientCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={mixedTransientCircuit}
    containerStyle={{ height: "100%" }}
  />
)
