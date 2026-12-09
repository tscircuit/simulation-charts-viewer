import { scopeCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={scopeCircuit}
    containerStyle={{ height: "100%" }}
  />
)
