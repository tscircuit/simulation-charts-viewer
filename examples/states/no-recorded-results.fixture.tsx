import { mixedTransientCircuit } from "examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={[mixedTransientCircuit[0]!]}
    containerStyle={{ height: "100%" }}
  />
)
