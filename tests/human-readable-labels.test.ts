import { expect, test } from "bun:test"
import type { CircuitJson } from "circuit-json"
import { channelCircuit } from "../examples/data/channel-eye"
import { getChannelSimulationResult, getSimulationResult } from "../lib/data"

test("unnamed traces and channel endpoints use readable labels instead of internal IDs", () => {
  const circuitJson: CircuitJson = [
    {
      type: "simulation_experiment",
      simulation_experiment_id: "internal-experiment",
      name: "Saved readings",
      experiment_type: "spice_transient_analysis",
    },
    {
      type: "simulation_transient_voltage_graph",
      simulation_transient_voltage_graph_id: "internal-voltage-id",
      simulation_experiment_id: "internal-experiment",
      start_time_ms: 0,
      end_time_ms: 1,
      time_per_step: 1,
      voltage_levels: [0, 3.3],
    },
    {
      type: "simulation_transient_current_graph",
      simulation_transient_current_graph_id: "internal-current-id",
      simulation_experiment_id: "internal-experiment",
      start_time_ms: 0,
      end_time_ms: 1,
      time_per_step: 1,
      current_levels: [0, 0.01],
    },
  ]
  const simulationResult = getSimulationResult({
    circuitJson,
    simulationExperimentId: "internal-experiment",
  })
  expect(simulationResult.series.map((series) => series.label)).toEqual([
    "Voltage 1",
    "Current 2",
  ])
  const channelResult = getChannelSimulationResult({
    circuitJson: channelCircuit,
    simulationId: "channel-sim",
  })
  expect(channelResult.series[0]!.label).toBe("DQ0 · receiver 1")
})
