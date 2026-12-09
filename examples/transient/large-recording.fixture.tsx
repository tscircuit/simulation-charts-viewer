import { createLargeCircuit } from "examples/data/circuit-to-svg/large-recording"
import { SimulationChartsViewer } from "lib"
import { useMemo } from "react"

export default function LargeRecordingFixture() {
  const circuitJson = useMemo(createLargeCircuit, [])
  return (
    <SimulationChartsViewer
      circuitJson={circuitJson}
      containerStyle={{ height: "100%" }}
    />
  )
}
