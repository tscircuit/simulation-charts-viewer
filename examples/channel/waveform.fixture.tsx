import { channelCircuit } from "examples/data/channel-eye"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={channelCircuit}
    containerStyle={{ height: "100%" }}
  />
)
