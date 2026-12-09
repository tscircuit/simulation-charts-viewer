import { channelCircuit } from "examples/data/channel-eye"
import { SimulationViewer } from "lib"

export default () => (
  <SimulationViewer
    circuitJson={channelCircuit}
    eyeDiagramId="receiver-eye"
    hideControls
    containerStyle={{ height: "100%" }}
  />
)
