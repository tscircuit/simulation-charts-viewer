import { fiveChannelScopeCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={fiveChannelScopeCircuit}
    containerStyle={{ height: "100%" }}
  />
)
