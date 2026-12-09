import type {
  CircuitJson,
  PcbTrace,
  SimulationPcbDriverReceiverChannel,
  SimulationSignalWaveformResult,
} from "circuit-json"
import type { SignalIntegritySection } from "../../lib/signal-integrity/types"
import { renderSignalIntegrityBoard } from "./signal-integrity-board"

export interface SignalIntegrityFixture {
  circuitJson: CircuitJson
  sections: SignalIntegritySection[]
}

/** Deterministic display-only capture; this is not ngspice or vendor evidence. */
function fixtureWaveform({
  channel,
  driver,
}: {
  channel: SimulationPcbDriverReceiverChannel
  driver: boolean
}): SimulationSignalWaveformResult {
  const endpoint = driver ? channel.driver : channel.receivers[0]!
  if (!("source_port_id" in endpoint))
    throw new Error("Expected a single-ended fixture channel")
  const unitIntervalMs = 1000 / channel.bit_rate_bps
  const timestamps = Array.from(
    { length: 1281 },
    (_, index) =>
      ((index + 0.12 * Math.sin(index * 0.47)) * 16 * unitIntervalMs) / 1280,
  )
  return {
    type: "simulation_signal_waveform_result",
    simulation_signal_waveform_result_id: `${channel.simulation_pcb_driver_receiver_channel_id}-${driver ? "driver" : "receiver"}`,
    simulation_pcb_driver_receiver_channel_id:
      channel.simulation_pcb_driver_receiver_channel_id,
    source_port_id: endpoint.source_port_id,
    timestamps_ms: timestamps,
    voltage_levels: timestamps.map((time, index) => {
      const phase = Math.max(0, time / unitIntervalMs - (driver ? 0 : 0.025))
      const bitIndex = Math.floor(phase)
      const previous =
        bitIndex === 0
          ? 0
          : Number(channel.pattern[(bitIndex - 1) % channel.pattern.length])
      const next = Number(channel.pattern[bitIndex % channel.pattern.length])
      const fraction = phase - bitIndex
      if (driver)
        return 3.3 * (previous + (next - previous) * Math.min(1, fraction * 18))
      const transition = next - previous
      return (
        3.26 * (previous + transition * (1 - Math.exp(-fraction * 15))) +
        transition * 0.22 * Math.exp(-fraction * 9) * Math.sin(fraction * 36) +
        0.005 * Math.sin(index * 1.3)
      )
    }),
  }
}

/** Read section dimensions from the real routed traces and fabrication stack. */
function fixtureSections(circuitJson: CircuitJson): SignalIntegritySection[] {
  const stackup = circuitJson.find((record) => record.type === "pcb_stackup")
  if (!stackup || stackup.type !== "pcb_stackup")
    throw new Error("Core did not produce a stackup")
  let depth = 0
  let topBottomDepth = 0
  let referenceDepth = 0
  const dielectrics: {
    depth: number
    thicknessMm: number
    relativePermittivity: number
    material?: string
  }[] = []
  for (const layer of stackup.layers) {
    if (layer.layer_type === "copper" && layer.layer === "inner1") {
      referenceDepth = depth
      break
    }
    if (layer.layer_type === "copper" && layer.layer === "top")
      topBottomDepth = depth + layer.thickness
    if (layer.layer_type === "dielectric") {
      if (layer.relative_permittivity === undefined)
        throw new Error("Fixture dielectric needs a known permittivity")
      dielectrics.push({
        depth,
        thicknessMm: layer.thickness,
        relativePermittivity: layer.relative_permittivity,
        material: layer.material_name,
      })
    }
    depth += layer.thickness ?? 0
  }
  const top = stackup.layers.find(
    (layer) => layer.layer_type === "copper" && layer.layer === "top",
  )
  if (!top || top.layer_type !== "copper" || referenceDepth <= topBottomDepth)
    throw new Error("Expected top copper over the inner1 reference")
  const traces = circuitJson.filter(
    (record): record is PcbTrace => record.type === "pcb_trace",
  )
  const channels = circuitJson.filter(
    (record): record is SimulationPcbDriverReceiverChannel =>
      record.type === "simulation_pcb_driver_receiver_channel",
  )
  return channels.flatMap((channel) => {
    if (!("source_port_id" in channel.driver))
      throw new Error("Expected a single-ended driver")
    const driverId = channel.driver.source_port_id
    const sourceTrace = circuitJson.find(
      (record) =>
        record.type === "source_trace" &&
        record.connected_source_port_ids.includes(driverId),
    )
    const trace = traces.find(
      (record) =>
        record.source_trace_id ===
        (sourceTrace?.type === "source_trace"
          ? sourceTrace.source_trace_id
          : undefined),
    )
    if (!trace) throw new Error("Core did not route the channel")
    const wires = trace.route.filter((point) => point.route_type === "wire")
    const start = wires[0]!
    const end = wires.at(-1)!
    const direction = Math.atan2(end.y - start.y, end.x - start.x)
    const conductors = traces.flatMap((neighbor) => {
      const point = neighbor.route.find((entry) => entry.route_type === "wire")
      if (!point || point.route_type !== "wire") return []
      return [
        {
          pcbTraceId: neighbor.pcb_trace_id,
          xMm:
            (point.y - start.y) * Math.cos(direction) -
            (point.x - start.x) * Math.sin(direction),
          zMm: referenceDepth - topBottomDepth,
          widthMm: point.width,
          thicknessMm: top.thickness,
        },
      ]
    })
    const section: SignalIntegritySection = {
      id: `${channel.simulation_pcb_driver_receiver_channel_id}-section`,
      channelId: channel.simulation_pcb_driver_receiver_channel_id,
      pcbTraceId: trace.pcb_trace_id,
      layer: start.layer,
      start: { x: start.x, y: start.y },
      end: { x: end.x, y: end.y },
      conductors,
      referencePlanes: [{ layer: "inner1", zMm: 0 }],
      dielectricLayers: dielectrics.map((layer) => ({
        zMm: referenceDepth - layer.depth - layer.thicknessMm,
        thicknessMm: layer.thicknessMm,
        relativePermittivity: layer.relativePermittivity,
        material: layer.material,
      })),
      // Explicit rendering-test values in SI units, not extraction results.
      rlgc: {
        frequencyHz: 1e9,
        resistanceOhmsPerMeter: 38.1,
        inductanceHenriesPerMeter: 310e-9,
        conductanceSiemensPerMeter: 2.8e-3,
        capacitanceFaradsPerMeter: 110e-12,
      },
    }
    // Two inspection ranges along each uniform trace exercise section selection.
    const cut = {
      x: start.x + (end.x - start.x) * 0.4,
      y: start.y + (end.y - start.y) * 0.4,
    }
    return [
      { ...section, id: `${section.id}-1`, end: cut },
      { ...section, id: `${section.id}-2`, start: cut },
    ]
  })
}

/** Combine a core-rendered board with clearly synthetic display-test results. */
export async function createSignalIntegrityFixture(): Promise<SignalIntegrityFixture> {
  const circuitJson = await renderSignalIntegrityBoard()
  const channels = circuitJson.filter(
    (record): record is SimulationPcbDriverReceiverChannel =>
      record.type === "simulation_pcb_driver_receiver_channel",
  )
  return {
    circuitJson: [
      ...circuitJson,
      ...channels.flatMap((channel) => [
        fixtureWaveform({ channel, driver: true }),
        fixtureWaveform({ channel, driver: false }),
      ]),
    ],
    sections: fixtureSections(circuitJson),
  }
}

let fixture: Promise<SignalIntegrityFixture> | undefined

/** Share one deterministic core render across the browser fixture variants. */
export function loadSignalIntegrityFixture(): Promise<SignalIntegrityFixture> {
  fixture ??= createSignalIntegrityFixture()
  return fixture
}
