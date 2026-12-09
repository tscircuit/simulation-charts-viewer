import { dacCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={dacCircuit}
    containerStyle={{ height: "100%" }}
  />
)
