import { mixedTransientCircuit } from "examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "lib"

export default () => (
  <div style={{ width: 320, maxWidth: "100%", height: "100%" }}>
    <SimulationChartsViewer
      circuitJson={mixedTransientCircuit}
      containerStyle={{ height: "100%" }}
    />
  </div>
)
