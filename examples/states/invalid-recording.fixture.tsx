import { mixedTransientCircuit } from "examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "lib"

const circuitJson = mixedTransientCircuit.map((record) =>
  record.type === "simulation_transient_voltage_graph"
    ? { ...record, timestamps_ms: [0] }
    : record,
)

export default () => (
  <SimulationChartsViewer
    circuitJson={circuitJson}
    containerStyle={{ height: "100%" }}
  />
)
