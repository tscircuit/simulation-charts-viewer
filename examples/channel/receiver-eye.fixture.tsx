import { channelCircuit } from "examples/data/channel-eye"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={channelCircuit}
    eyeDiagramId="receiver-eye"
    hideControls
    containerStyle={{ height: "100%" }}
  />
)
