import { colorsCircuit } from "examples/data/circuit-to-svg/transient"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={colorsCircuit}
    containerStyle={{ height: "100%" }}
  />
)
