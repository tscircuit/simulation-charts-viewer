import { mixedScopeCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={mixedScopeCircuit}
    containerStyle={{ height: "100%" }}
  />
)
