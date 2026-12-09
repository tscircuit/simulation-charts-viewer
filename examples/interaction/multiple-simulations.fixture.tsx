import { multipleSimulations } from "examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={multipleSimulations}
    containerStyle={{ height: "100%" }}
  />
)
