import { expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { createLargeCircuit } from "../examples/data/circuit-to-svg/large-recording"
import {
  nonzeroStartCircuit,
  scopeCircuit,
} from "../examples/data/circuit-to-svg/transient"
import {
  SimulationChartsViewer,
  getSimulationOptions,
  getSimulationResult,
} from "../lib"
import {
  getResultId,
  isAnalysisResult,
} from "../lib/data/get-simulation-result"
import { upstreamCases } from "./fixtures/upstream-circuits"

for (const fixture of upstreamCases) {
  test(`upstream example renders without dropping samples: ${fixture.id}`, () => {
    const circuitJson = fixture.load()
    const before = JSON.stringify(circuitJson)
    const option = getSimulationOptions(circuitJson)[0]!
    for (const view of ["magnitude", "phase"] as const) {
      const simulationResult = getSimulationResult({
        circuitJson,
        simulationExperimentId: option.id,
        acSweepView: view,
      })
      expect(
        simulationResult.series.length +
          simulationResult.operatingPoints.length >
          0,
      ).toBeTruthy()
      for (const series of simulationResult.series) {
        const raw = circuitJson.find(
          (record) =>
            isAnalysisResult(record) && getResultId(record) === series.id,
        )!
        const values =
          "voltage_levels" in raw
            ? raw.voltage_levels
            : "current_levels" in raw
              ? raw.current_levels
              : "complex_voltages" in raw
                ? raw.complex_voltages
                : "complex_currents" in raw
                  ? raw.complex_currents
                  : undefined
        expect(values).toBeTruthy()
        expect(series.points.length).toBe(values!.length)
        expect(
          series.points.every(
            (point) => Number.isFinite(point.x) && Number.isFinite(point.y),
          ),
        ).toBeTruthy()
      }
      if (simulationResult.kind !== "ac_sweep") break
    }
    const html = renderToStaticMarkup(
      <SimulationChartsViewer circuitJson={circuitJson} />,
    )
    expect(html).toMatch(/<svg|DC operating points/)
    expect(html).not.toMatch(/Unable to display simulation|No recorded results/)
    expect(JSON.stringify(circuitJson)).toBe(before)
  })
}

test("ported edge-case fixtures retain the upstream clock, spikes and scope transform", () => {
  const start = getSimulationResult({
    circuitJson: nonzeroStartCircuit,
    simulationExperimentId: "exp_start_time",
  })
  expect(start.series[0]!.points[0]!.x).toBe(0.69758)
  expect(start.series[0]!.points.at(-1)!.x).toBe(0.71556)
  const large = getSimulationResult({
    circuitJson: createLargeCircuit(),
    simulationExperimentId: "saved_waveform",
  })
  expect(large.series[0]!.points.length).toBe(200001)
  expect(large.series[0]!.points[90000]!.y).toBe(-2)
  expect(large.series[0]!.points[150000]!.y).toBe(7)
  const scope = getSimulationResult({
    circuitJson: scopeCircuit,
    simulationExperimentId: "exp-probe-display-test",
  })
  expect(scope.series[0]!.label).toBe("VO")
  expect(scope.series[0]!.scope).toEqual({
    center: 3.3,
    offsetDivs: 3,
    unitsPerDiv: 0.05,
  })
})
