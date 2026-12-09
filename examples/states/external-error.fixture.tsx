import { SimulationChartsViewer } from "lib"

export default () => (
  <SimulationChartsViewer
    circuitJson={[]}
    error="Simulation failed to converge."
    containerStyle={{ height: "100%" }}
  />
)
