import { expect, test } from "bun:test"
import {
  dcOperatingPointCircuitJson,
  mixedTransientCircuit,
} from "../examples/data/circuit-to-svg"
import { createLargeCircuit } from "../examples/data/circuit-to-svg/large-recording"
import { scopeCircuit } from "../examples/data/circuit-to-svg/transient"
import { getSimulationResult, toSimulationCsv } from "../lib/data"

test("CSV preserves every original sample and its full numeric precision", () => {
  const simulationResult = getSimulationResult({
    circuitJson: createLargeCircuit(),
    simulationExperimentId: "saved_waveform",
  })
  const csv = toSimulationCsv(simulationResult)
  const lines = csv.trimEnd().split("\r\n")
  expect(lines.length).toBe(200002)
  const point = simulationResult.series[0]!.points[175421]!
  expect(lines[175422]).toBe(
    `${simulationResult.series[0]!.label},${point.x},ms,${point.y},V`,
  )
})

test("CSV quotes labels and exports physical units instead of scope divisions", () => {
  const simulationResult = getSimulationResult({
    circuitJson: scopeCircuit,
    simulationExperimentId: "exp-probe-display-test",
  })
  simulationResult.series = [simulationResult.series[0]!]
  simulationResult.series[0]!.label = 'CH1, "output"'
  const csv = toSimulationCsv(simulationResult)
  expect(csv).toMatch(/"CH1, ""output""",0,ms,3.25,V/)
  expect(csv).not.toMatch(/,div/)
})

test("CSV exports waveform series instead of discarding them in a mixed experiment with operating points", () => {
  const bias = dcOperatingPointCircuitJson
    .filter((entry) => entry.type !== "simulation_experiment")
    .map((entry) => ({
      ...entry,
      simulation_experiment_id: "exp-mixed-test",
    }))
  const simulationResult = getSimulationResult({
    circuitJson: [...mixedTransientCircuit, ...bias],
    simulationExperimentId: "exp-mixed-test",
  })
  expect(simulationResult.series.length).toBe(2)
  expect(simulationResult.operatingPoints.length).toBe(2)

  const csv = toSimulationCsv(simulationResult)
  const lines = csv.trimEnd().split("\r\n")
  expect(lines[0]).toBe("signal,Time,x_unit,value,unit")
  const expectedRowCount = simulationResult.series.reduce(
    (sum, series) => sum + series.points.length,
    1,
  )
  expect(lines).toHaveLength(expectedRowCount)
  expect(csv).toContain(",ms,")
})

test("CSV exports operating-point readings when no waveform series are present", () => {
  const simulationResult = getSimulationResult({
    circuitJson: dcOperatingPointCircuitJson,
    simulationExperimentId: "simulation_experiment_dc_operating_point",
  })
  const csv = toSimulationCsv(simulationResult)
  const lines = csv.trimEnd().split("\r\n")
  expect(lines[0]).toBe("signal,value,unit")
  expect(lines).toHaveLength(simulationResult.operatingPoints.length + 1)
})
