// Deterministic regression input for the published channel/eye schema.
// circuit-to-svg has no corresponding fixture at the pinned revision.
import type { CircuitJson } from "circuit-json"

const uiMs = 0.001
const eyeTimes = Array.from({ length: 2001 }, (_, index) => (index * uiMs) / 40)
// Deterministic synthetic recording for channel-schema regression tests.
const bits = Array.from({ length: 60 }, (_, index) =>
  (index * 17 + (index >> 1) * 3) % 7 < 3 ? 1 : 0,
)
export const channelCircuit: CircuitJson = [
  {
    type: "simulation_pcb_transient_channel_simulation",
    simulation_pcb_transient_channel_simulation_id: "channel-sim",
    name: "Recorded receiver signal",
    bit_rate_bps: 1_000_000,
    allow_unrouted_traces: false,
  },
  {
    type: "simulation_pcb_driver_receiver_channel",
    simulation_pcb_driver_receiver_channel_id: "dq0",
    simulation_pcb_transient_channel_simulation_id: "channel-sim",
    name: "DQ0",
    driver: { source_port_id: "tx" },
    receivers: [{ source_port_id: "rx" }],
    bit_rate_bps: 1_000_000,
    pattern: "prbs7",
    offset_ms: 0,
  },
  {
    type: "simulation_signal_waveform_result",
    simulation_signal_waveform_result_id: "receiver-recording",
    simulation_pcb_driver_receiver_channel_id: "dq0",
    source_port_id: "rx",
    timestamps_ms: eyeTimes,
    voltage_levels: eyeTimes.map((t, index) => {
      const phase = t / uiMs
      const bit = Math.floor(phase)
      const previous = bits[Math.max(0, bit - 1)] ?? 0
      const next = bits[bit] ?? 0
      return (
        1.8 *
          (previous + (next - previous) * (1 - Math.exp(-(phase - bit) * 12))) +
        0.025 * Math.sin(index * 1.7)
      )
    }),
  },
  {
    type: "simulation_eye_diagram",
    simulation_eye_diagram_id: "receiver-eye",
    name: "Receiver eye",
    simulation_pcb_transient_channel_simulation_id: "channel-sim",
    start_time_ms: 0.005,
    end_time_ms: 0.048,
  },
]
