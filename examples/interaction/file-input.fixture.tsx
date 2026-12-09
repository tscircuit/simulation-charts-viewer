import { mixedTransientCircuit } from "examples/data/circuit-to-svg"
import { type SimulationCircuitJson, SimulationChartsViewer } from "lib"
import { useState } from "react"

export default function FileInputFixture() {
  const [circuitJson, setCircuitJson] = useState<SimulationCircuitJson>(
    mixedTransientCircuit,
  )
  const [error, setError] = useState<string>()
  return (
    <>
      <label
        style={{
          display: "block",
          padding: 8,
          height: 40,
          boxSizing: "border-box",
        }}
      >
        Open Circuit JSON{" "}
        <input
          type="file"
          accept=".json,application/json"
          aria-label="Open Circuit JSON"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            if (!file) return
            try {
              const simulationResult: unknown = JSON.parse(await file.text())
              if (
                !Array.isArray(simulationResult) ||
                simulationResult.some(
                  (record) =>
                    !record ||
                    typeof record !== "object" ||
                    typeof record.type !== "string",
                )
              )
                throw new Error("Expected a Circuit JSON array.")
              setCircuitJson(simulationResult)
              setError(undefined)
            } catch (cause) {
              setError(cause instanceof Error ? cause.message : String(cause))
            }
          }}
        />
      </label>
      <SimulationChartsViewer
        circuitJson={circuitJson}
        error={error}
        containerStyle={{ height: "calc(100% - 40px)" }}
      />
    </>
  )
}
