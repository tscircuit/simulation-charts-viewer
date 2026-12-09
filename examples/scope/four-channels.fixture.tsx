import { fourChannelScopeCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={fourChannelScopeCircuit}
    containerStyle={{ height: "100%" }}
  />
)
