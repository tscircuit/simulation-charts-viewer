import { expect, test } from "bun:test"
import type { CircuitJson, SimulationTransientVoltageGraph } from "circuit-json"
import { channelCircuit } from "../examples/data/channel-eye"
import { createLargeCircuit } from "../examples/data/circuit-to-svg/large-recording"
import {
  acDecadeSweepCircuitJson,
  acLinearSweepCircuitJson,
  acOctaveSweepCircuitJson,
  dcCurrentSweepCircuitJson,
  dcOperatingPointCircuitJson,
  dcVoltageSweepCircuitJson,
  parameterAcSweepCircuitJson,
  parameterDcSweepCircuitJson,
  parameterOperatingPointCircuitJson,
  parameterTransientCircuitJson,
} from "../examples/data/circuit-to-svg/non-transient"
import {
  mixedScopeCircuit,
  mixedTransientCircuit,
} from "../examples/data/circuit-to-svg/transient"
import {
  getChannelSimulationResult,
  getEyeDiagramResult,
  getSimulationOptions,
  getSimulationResult,
} from "../lib/data"
import {
  buildAxis,
  createAxisProjection,
  project,
  reduceSamples,
} from "../lib/data/axes"
import { foldEyeWindows } from "../lib/data/channel-results"
import { formatMeasurement } from "../lib/data/format"
import { getDisplayY } from "../lib/data/get-simulation-result"
import { findNearestSample } from "../lib/utils/measurements"

const transientVoltageGraph = mixedTransientCircuit.find(
  (record): record is SimulationTransientVoltageGraph =>
    record.type === "simulation_transient_voltage_graph",
)!

function getChannelCircuitWithPattern(pattern: string): CircuitJson {
  return channelCircuit.map((entry) =>
    entry.type === "simulation_pcb_driver_receiver_channel"
      ? { ...entry, pattern }
      : entry,
  )
}

test("reads adaptive transient timestamps and keeps voltage/current in physical units", () => {
  const circuit: CircuitJson = [
    mixedTransientCircuit[0]!,
    {
      ...transientVoltageGraph,
      timestamps_ms: [0, 0.3, 2],
      voltage_levels: [0, 1, 3.3],
    },
  ]
  const result = getSimulationResult({
    circuitJson: circuit,
    simulationExperimentId: "exp-mixed-test",
  })
  expect(result.series[0]!.points).toEqual([
    { x: 0, y: 0 },
    { x: 0.3, y: 1 },
    { x: 2, y: 3.3 },
  ])
  expect(result.xAxis.unit).toBe("ms")
  expect(
    getSimulationResult({
      circuitJson: mixedTransientCircuit,
      simulationExperimentId: "exp-mixed-test",
    }).series.map((series) => series.unit),
  ).toEqual(["V", "A"])
})

for (const [name, circuit] of Object.entries({
  dcOperatingPointCircuitJson,
  dcVoltageSweepCircuitJson,
  dcCurrentSweepCircuitJson,
  acDecadeSweepCircuitJson,
  acLinearSweepCircuitJson,
  acOctaveSweepCircuitJson,
  parameterAcSweepCircuitJson,
  parameterDcSweepCircuitJson,
  parameterOperatingPointCircuitJson,
  parameterTransientCircuitJson,
})) {
  test(`accepts existing circuit-to-svg fixture: ${name}`, () => {
    const before = structuredClone(circuit)
    const option = getSimulationOptions(circuit)[0]!
    const simulationResult = getSimulationResult({
      circuitJson: circuit,
      simulationExperimentId: option.id,
    })
    expect(
      simulationResult.series.length + simulationResult.operatingPoints.length >
        0,
    ).toBeTruthy()
    expect(circuit, "preparing results must not mutate saved data").toEqual(
      before,
    )
    if (name.startsWith("parameter"))
      expect(
        [...simulationResult.series, ...simulationResult.operatingPoints].every(
          (entry) => entry.label.includes("Ω"),
        ),
      ).toBeTruthy()
  })
}

test("AC magnitude, phase and logarithmic x retain the actual frequency values", () => {
  const magnitude = getSimulationResult({
    circuitJson: acDecadeSweepCircuitJson,
    simulationExperimentId: "simulation_experiment_ac_decade_sweep",
  })
  const phase = getSimulationResult({
    circuitJson: acDecadeSweepCircuitJson,
    simulationExperimentId: magnitude.id,
    acSweepView: "phase",
  })
  expect(magnitude.xAxis.scale).toBe("log")
  expect(magnitude.series[0]!.points[2]!.x).toBe(1000)
  expect(
    Math.abs(magnitude.series[0]!.points[2]!.y - Math.hypot(0.7, -0.35)) <
      1e-12,
  ).toBeTruthy()
  expect(
    Math.abs(phase.series[0]!.points[2]!.y + 26.565051177) < 1e-8,
  ).toBeTruthy()
  expect(phase.series[0]!.unit).toBe("°")
  const axis = buildAxis([10, 100, 1000], { scale: "log" })
  expect(
    project({
      coordinate: 100,
      projection: createAxisProjection({ axis, startPx: 0, endPx: 100 }),
    }),
  ).toBe(50)
})

test("zero-Hz log samples produce a visible warning without changing the recording", () => {
  const circuit = acDecadeSweepCircuitJson.map((entry) =>
    entry.type === "simulation_ac_sweep_voltage_graph"
      ? {
          ...entry,
          frequencies_hz: [0, 100, 1000],
          complex_voltages: [
            { re: 1, im: 0 },
            { re: 0.5, im: 0 },
            { re: 0.1, im: 0 },
          ],
        }
      : entry,
  )
  const result = getSimulationResult({
    circuitJson: circuit,
    simulationExperimentId: "simulation_experiment_ac_decade_sweep",
  })
  expect(result.series[0]!.points.length).toBe(2)
  expect(result.warnings[0]!).toMatch(/1 non-positive/)
  expect(
    circuit.find((entry) => entry.type === "simulation_ac_sweep_voltage_graph")!
      .frequencies_hz.length,
  ).toBe(3)
})

test("operating-point records do not suppress transient waveforms in a mixed experiment", () => {
  const bias = dcOperatingPointCircuitJson
    .filter((entry) => entry.type !== "simulation_experiment")
    .map((entry) => ({ ...entry, simulation_experiment_id: "exp-mixed-test" }))
  const result = getSimulationResult({
    circuitJson: [...mixedTransientCircuit, ...bias],
    simulationExperimentId: "exp-mixed-test",
  })
  expect(result.series.length).toBe(2)
  expect(result.operatingPoints.length).toBe(2)
  expect(result.kind).toBe("transient")
})

test("scope divisions transform display values while keeping raw measurements", () => {
  const simulationResult = getSimulationResult({
    circuitJson: mixedScopeCircuit,
    simulationExperimentId: "exp-mixed-display-test",
  })
  const output = simulationResult.series[0]!
  const load = simulationResult.series[1]!
  expect(output.label).toBe("Vo")
  expect(
    Math.abs(getDisplayY({ x: 0, y: 3.27 }, output) - 3) < 1e-10,
  ).toBeTruthy()
  expect(getDisplayY({ x: 0, y: 0.01 }, load)).toBe(-1)
  expect(output.points[0]!.y).toBe(3.23)
})

test("probe names and colors resolve without importing a renderer", () => {
  const circuit: CircuitJson = [
    mixedTransientCircuit[0]!,
    {
      ...transientVoltageGraph,
      simulation_voltage_probe_id: "probe",
      color: undefined,
    },
    {
      type: "simulation_voltage_probe",
      simulation_voltage_probe_id: "probe",
      signal_input_source_net_id: "output-net",
      name: "Output rail",
      color: "#123456",
    },
  ]
  const simulationResult = getSimulationResult({
    circuitJson: circuit,
    simulationExperimentId: "exp-mixed-test",
  })
  expect(simulationResult.series[0]!.label).toBe("V(Output rail)")
  expect(simulationResult.series[0]!.color).toBe("#123456")
})

test("200,001 samples render without argument spreading and retain isolated extrema", () => {
  const result = getSimulationResult({
    circuitJson: createLargeCircuit(),
    simulationExperimentId: "saved_waveform",
  })
  const points = result.series[0]!.points
  expect(points.length).toBe(200_001)
  const xAxis = buildAxis([0, 10], { disablePadding: true })
  const reduced = reduceSamples(points, 500, xAxis)
  expect(reduced.length <= 2000).toBeTruthy()
  expect(reduced.some((point) => point.y === -2)).toBeTruthy()
  expect(reduced.some((point) => point.y === 7)).toBeTruthy()
  expect(reduced[0]).toBe(points[0])
  expect(reduced.at(-1)).toBe(points.at(-1))
  const axis = buildAxis(
    (function* () {
      for (const point of points) yield point.y
    })(),
  )
  expect(axis.min < -2 && axis.max > 7).toBeTruthy()
  expect(points.length).toBe(200_001)
})

test("descending log sweeps retain frequency columns and repeated-x extrema in order", () => {
  const dense = Array.from({ length: 30 }, (_, i) => ({
    x: 1e6,
    y: i === 2 ? 7 : i === 8 ? -4 : 0,
  }))
  const tail = [1e4, 1e3, 100, 10, 1].map((x) => ({ x, y: 0 }))
  const axis = buildAxis([1, 1e6], { scale: "log" })
  const points = [...dense, ...tail]
  expect(reduceSamples(points, 6, axis)).toEqual([
    dense[0]!,
    dense[2]!,
    dense[8]!,
    dense.at(-1)!,
    ...tail,
  ])
  expect(reduceSamples(tail, 6, axis)).toBe(tail)
})

test("nanoamp values and a narrow nonzero axis keep distinct labels", () => {
  expect(formatMeasurement(2e-9, "A")).toBe("2 nA")
  expect(formatMeasurement(0.000001, "ms")).toBe("1 ns")
  const axis = buildAxis([1, 1 + 1e-9])
  const labels = axis.ticks.map((tick) => formatMeasurement(tick, "V"))
  expect(new Set(labels).size).toBe(labels.length)
  expect(axis.ticks.length > 1).toBeTruthy()
})

test("descending DC sweeps retain order and cursor lookup finds nearest raw sample", () => {
  const circuit = dcVoltageSweepCircuitJson.map((entry) =>
    entry.type === "simulation_dc_sweep_voltage_graph"
      ? { ...entry, sweep_values: [5, 3, 0], voltage_levels: [3.3, 3, 0] }
      : entry,
  )
  const points = getSimulationResult({
    circuitJson: circuit,
    simulationExperimentId: "simulation_experiment_dc_voltage_sweep",
  }).series[0]!.points
  expect(points.map((point) => point.x)).toEqual([5, 3, 0])
  expect(findNearestSample(points, 2.9)?.y).toBe(3)
})

test("empty data, missing simulations and malformed samples remain distinguishable", () => {
  expect(getSimulationOptions([])).toEqual([])
  expect(
    getSimulationResult({
      circuitJson: [mixedTransientCircuit[0]!],
      simulationExperimentId: "exp-mixed-test",
    }).series.length,
  ).toBe(0)
  expect(() =>
    getSimulationResult({
      circuitJson: [],
      simulationExperimentId: "missing",
    }),
  ).toThrow(/not found/)
  for (const patch of [
    { timestamps_ms: [0] },
    { voltage_levels: [Number.NaN] },
    { time_per_step: 0 },
    { timestamps_ms: [2, 1], voltage_levels: [0, 1] },
  ]) {
    const circuit: CircuitJson = [
      mixedTransientCircuit[0]!,
      { ...transientVoltageGraph, ...patch },
    ]
    expect(() =>
      getSimulationResult({
        circuitJson: circuit,
        simulationExperimentId: "exp-mixed-test",
      }),
    ).toThrow()
  }
})

test("nonfinite complex inputs are rejected even when atan2 would produce a finite phase", () => {
  const circuit = acDecadeSweepCircuitJson.map((entry) =>
    entry.type === "simulation_ac_sweep_voltage_graph"
      ? {
          ...entry,
          frequencies_hz: [1],
          complex_voltages: [{ re: Infinity, im: 1 }],
        }
      : entry,
  )
  expect(() =>
    getSimulationResult({
      circuitJson: circuit,
      simulationExperimentId: "simulation_experiment_ac_decade_sweep",
      acSweepView: "phase",
    }),
  ).toThrow(/non-finite complex/)
})

test("eye folding preserves interior adaptive samples and interpolates only boundaries", () => {
  const samples = [
    { x: 0, y: 0 },
    { x: 0.7, y: 7 },
    { x: 1.1, y: 11 },
    { x: 1.9, y: 19 },
    { x: 2.2, y: 22 },
    { x: 3.4, y: 34 },
    { x: 4, y: 40 },
  ]
  const windows = foldEyeWindows(samples, {
    unitIntervalMs: 1,
    originMs: 0.25,
    startMs: 0.25,
    endMs: 3.9,
  })
  expect(windows.length).toBe(2)
  expect(windows[0]![0]).toEqual({ x: 0, y: 2.5 })
  expect(windows[0]!.at(-1)).toEqual({ x: 2, y: 22.5 })
  expect(windows[0]!.some((point) => point.y === 19)).toBeTruthy()
  expect(windows[1]!.some((point) => point.y === 22)).toBeTruthy()
  expect(samples[3]!.x).toBe(1.9)
})

test("eye gates include only complete windows on the declared clock origin", () => {
  const points = Array.from({ length: 101 }, (_, index) => ({
    x: index / 10,
    y: index,
  }))
  const windows = foldEyeWindows(points, {
    unitIntervalMs: 1,
    originMs: 0.5,
    startMs: 2,
    endMs: 6,
  })
  expect(windows.length).toBe(2)
  expect(windows[0]![0]!.y).toBe(25)
  expect(windows.at(-1)!.at(-1)!.y).toBe(55)
  expect(() =>
    foldEyeWindows(points, {
      unitIntervalMs: 1,
      originMs: 0,
      startMs: 0,
      endMs: 1,
    }),
  ).toThrow(/complete two-UI/)
  expect(() =>
    foldEyeWindows(points, {
      unitIntervalMs: 0.001,
      originMs: 0,
      startMs: 0,
      endMs: 10,
      maxWindows: 10,
    }),
  ).toThrow(/limit/)
})

test("published channel and eye records resolve receivers and preserve the recording", () => {
  const before = structuredClone(channelCircuit)
  expect(getSimulationOptions(channelCircuit)[0]!.eyes[0]!.id).toBe(
    "receiver-eye",
  )
  const simulationResult = getChannelSimulationResult({
    circuitJson: channelCircuit,
    simulationId: "channel-sim",
  })
  expect(simulationResult.series[0]!.points.length).toBe(2001)
  const eye = getEyeDiagramResult({
    circuitJson: channelCircuit,
    eyeDiagramId: "receiver-eye",
  })
  expect(eye.series[0]!.windows!.length).toBe(42)
  expect(eye.series[0]!.points.length).toBe(2001)
  expect(channelCircuit).toEqual(before)
})

test("idle channels are skipped; switching literal patterns remain eligible for eyes", () => {
  expect(
    getEyeDiagramResult({
      circuitJson: getChannelCircuitWithPattern("0000"),
      eyeDiagramId: "receiver-eye",
    }).series.length,
  ).toBe(0)
  expect(
    getEyeDiagramResult({
      circuitJson: getChannelCircuitWithPattern("1010"),
      eyeDiagramId: "receiver-eye",
    }).series.length,
  ).toBe(1)
})

test("missing receiver recordings or invalid eye references fail explicitly", () => {
  expect(() =>
    getEyeDiagramResult({
      circuitJson: channelCircuit.filter(
        (entry) => entry.type !== "simulation_signal_waveform_result",
      ),
      eyeDiagramId: "receiver-eye",
    }),
  ).toThrow(/missing a receiver recording/)
  expect(() =>
    getEyeDiagramResult({
      circuitJson: channelCircuit.map((entry) =>
        entry.type === "simulation_eye_diagram"
          ? {
              ...entry,
              simulation_pcb_driver_receiver_channel_ids: ["missing"],
            }
          : entry,
      ),
      eyeDiagramId: "receiver-eye",
    }),
  ).toThrow(/missing channel/)
  expect(() =>
    getChannelSimulationResult({
      circuitJson: channelCircuit.map((entry) =>
        entry.type === "simulation_signal_waveform_result"
          ? { ...entry, source_port_id: "unknown" }
          : entry,
      ),
      simulationId: "channel-sim",
    }),
  ).toThrow(/unknown channel endpoint/)
})
