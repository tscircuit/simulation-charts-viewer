import { channelCircuit } from "examples/data/channel-eye"
import { SimulationViewer } from "lib"

export default () => (
  <SimulationViewer
    circuitJson={channelCircuit}
    containerStyle={{ height: "100%" }}
  />
)
