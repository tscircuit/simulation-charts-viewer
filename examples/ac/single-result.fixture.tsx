import { acDecadeSweepCircuitJson } from "examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "lib"

const circuitJson = acDecadeSweepCircuitJson.filter(
  (element) => element.type !== "simulation_ac_sweep_current_graph",
)

export default () => (
  <div style={{ width: 540, maxWidth: "100%", height: "100%" }}>
    <SimulationChartsViewer
      circuitJson={circuitJson}
      plotHeight={320}
      containerStyle={{ height: "100%" }}
    />
  </div>
)
