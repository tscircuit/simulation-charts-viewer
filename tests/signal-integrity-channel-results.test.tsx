import { expect, test } from "bun:test"
import { loadSignalIntegrityFixture } from "../examples/data/signal-integrity-fixture"
import { getChannelSimulationResult, getEyeDiagramResult } from "../lib/data"
import { channelCircuit } from "../lib/signal-integrity/channel-circuit"

test("channel selection preserves exact captures and limits explicitly targeted eyes", async () => {
  const fixture = await loadSignalIntegrityFixture()
  const channels = fixture.circuitJson.filter(
    (record) => record.type === "simulation_pcb_driver_receiver_channel",
  )
  const channel = channels[1]!
  const original = JSON.stringify(fixture.circuitJson)
  const circuit = fixture.circuitJson.map((record) =>
    record.type === "simulation_eye_diagram"
      ? {
          ...record,
          simulation_pcb_driver_receiver_channel_ids: channels.map(
            (entry) => entry.simulation_pcb_driver_receiver_channel_id,
          ),
        }
      : record,
  )
  const selected = channelCircuit({ circuitJson: circuit, channel })
  const result = getChannelSimulationResult({
    circuitJson: selected,
    simulationId: channel.simulation_pcb_transient_channel_simulation_id,
  })
  expect(result.series).toHaveLength(2)
  expect(result.series.every((series) => series.label.startsWith("DQ1"))).toBe(
    true,
  )
  const recording = circuit.find(
    (record) =>
      record.type === "simulation_signal_waveform_result" &&
      record.simulation_pcb_driver_receiver_channel_id ===
        channel.simulation_pcb_driver_receiver_channel_id,
  )!
  expect(selected).toContain(recording)
  expect(
    recording.type === "simulation_signal_waveform_result" &&
      result.series[0]!.points.map((point) => point.x),
  ).toEqual(
    recording.type === "simulation_signal_waveform_result" &&
      recording.timestamps_ms,
  )
  const eye = selected.find(
    (record) => record.type === "simulation_eye_diagram",
  )!
  expect(
    eye.type === "simulation_eye_diagram" &&
      eye.simulation_pcb_driver_receiver_channel_ids,
  ).toEqual([channel.simulation_pcb_driver_receiver_channel_id])
  const eyeResult = getEyeDiagramResult({
    circuitJson: selected,
    eyeDiagramId:
      eye.type === "simulation_eye_diagram"
        ? eye.simulation_eye_diagram_id
        : "",
  })
  expect(eyeResult.series).toHaveLength(1)
  expect(eyeResult.series[0]!.windows!.length).toBeGreaterThan(4)
  expect(JSON.stringify(fixture.circuitJson)).toBe(original)
})
