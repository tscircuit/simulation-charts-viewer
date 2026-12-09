import { voltageTransientCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={voltageTransientCircuit}
    containerStyle={{ height: "100%" }}
  />
)
