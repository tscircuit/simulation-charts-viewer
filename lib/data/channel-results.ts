import type {
  SignalEndpoint,
  SimulationEyeDiagram,
  SimulationPcbDriverReceiverChannel,
  SimulationSignalWaveformResult,
} from "circuit-json"
import { SERIES_COLORS, pairSamples } from "./get-simulation-result"
import type {
  Sample,
  SimulationChannelId,
  SimulationCircuitJson,
  SimulationResult,
  SimulationSeries,
} from "./types"

function getEndpointPort(endpoint: SignalEndpoint): string {
  return "source_port_id" in endpoint
    ? endpoint.source_port_id
    : endpoint.p_source_port_id
}

function getChannelWaveforms(
  circuitJson: SimulationCircuitJson,
  simulationId: string,
): {
  channel: SimulationPcbDriverReceiverChannel
  waveform: SimulationSignalWaveformResult
}[] {
  const channels = circuitJson.filter(
    (element): element is SimulationPcbDriverReceiverChannel =>
      element.type === "simulation_pcb_driver_receiver_channel" &&
      element.simulation_pcb_transient_channel_simulation_id === simulationId,
  )
  const channelMap = new Map<
    SimulationChannelId,
    SimulationPcbDriverReceiverChannel
  >(
    channels.map((channel) => [
      channel.simulation_pcb_driver_receiver_channel_id,
      channel,
    ]),
  )
  return circuitJson.flatMap((element) => {
    if (element.type !== "simulation_signal_waveform_result") return []
    const channel = channelMap.get(
      element.simulation_pcb_driver_receiver_channel_id,
    )
    if (!channel) return []
    const ports = [channel.driver, ...channel.receivers].map(getEndpointPort)
    if (!ports.includes(element.source_port_id))
      throw new Error(
        `Waveform "${element.simulation_signal_waveform_result_id}" references an unknown channel endpoint`,
      )
    return [{ channel, waveform: element }]
  })
}

export function getChannelSimulationResult({
  circuitJson,
  simulationId,
}: {
  circuitJson: SimulationCircuitJson
  simulationId: string
}): SimulationResult {
  const simulation = circuitJson.find(
    (element) =>
      element.type === "simulation_pcb_transient_channel_simulation" &&
      element.simulation_pcb_transient_channel_simulation_id === simulationId,
  )
  if (
    !simulation ||
    simulation.type !== "simulation_pcb_transient_channel_simulation"
  )
    throw new Error(`Channel simulation "${simulationId}" was not found`)
  const series = getChannelWaveforms(circuitJson, simulationId).map(
    ({ channel, waveform }, index): SimulationSeries => {
      const points = pairSamples({
        coordinates: waveform.timestamps_ms,
        measurements: waveform.voltage_levels,
        resultId: waveform.simulation_signal_waveform_result_id,
      })
      assertIncreasing(points, waveform.simulation_signal_waveform_result_id)
      return {
        id: waveform.simulation_signal_waveform_result_id,
        label: `${channel.name} · ${getEndpointPort(channel.driver) === waveform.source_port_id ? "driver" : `receiver ${channel.receivers.findIndex((receiver) => getEndpointPort(receiver) === waveform.source_port_id) + 1}`}`,
        points,
        quantity: "voltage",
        unit: "V",
        color: SERIES_COLORS[index % SERIES_COLORS.length]!,
      }
    },
  )
  return {
    id: simulationId,
    name: simulation.name ?? "Channel simulation",
    kind: "transient",
    xAxis: { label: "Time", unit: "ms", scale: "linear" },
    series,
    operatingPoints: [],
    warnings: [],
  }
}

export function assertIncreasing(points: readonly Sample[], id: string): void {
  if (
    points.some((point, index) => index > 0 && point.x <= points[index - 1]!.x)
  )
    throw new Error(`Waveform "${id}" timestamps must be strictly increasing`)
}

/** Fold recorded values only. Interpolate window boundaries, never synthesize a waveform. */
export function foldEyeWindows(
  points: readonly Sample[],
  {
    unitIntervalMs,
    originMs,
    startMs,
    endMs,
    maxWindows = 10_000,
  }: {
    unitIntervalMs: number
    originMs: number
    startMs: number
    endMs: number
    maxWindows?: number
  },
): Sample[][] {
  if (
    !Number.isFinite(unitIntervalMs) ||
    unitIntervalMs <= 0 ||
    !Number.isFinite(originMs) ||
    !Number.isFinite(startMs) ||
    !Number.isFinite(endMs) ||
    endMs <= startMs
  )
    throw new Error(
      "Eye timing must be finite with a positive interval and measurement window",
    )
  assertIncreasing(points, "eye")
  if (points.some(({ x, y }) => !Number.isFinite(x) || !Number.isFinite(y)))
    throw new Error("Eye samples must be finite")
  if (points.length < 2)
    throw new Error("An eye requires at least two recorded samples")
  const first = points[0]!
  const last = points.at(-1)!
  const low = Math.max(startMs, first.x, originMs)
  const high = Math.min(endMs, last.x)
  const firstIndex = Math.max(
    0,
    Math.ceil((low - originMs) / unitIntervalMs - 1e-9),
  )
  const lastIndex = Math.floor((high - originMs) / unitIntervalMs - 2 + 1e-9)
  const count = Math.max(0, lastIndex - firstIndex + 1)
  if (count === 0)
    throw new Error(
      "The recording and measurement gate do not contain a complete two-UI eye window",
    )
  if (count > maxWindows)
    throw new Error(`Eye contains ${count} windows; the limit is ${maxWindows}`)
  const windows: Sample[][] = []
  let cursor = 0
  for (let windowIndex = firstIndex; windowIndex <= lastIndex; windowIndex++) {
    const start = Math.max(first.x, originMs + windowIndex * unitIntervalMs)
    const end = Math.min(last.x, originMs + (windowIndex + 2) * unitIntervalMs)
    while (cursor + 1 < points.length && points[cursor + 1]!.x <= start)
      cursor++
    const window: Sample[] = [
      {
        x: 0,
        y: interpolateEyeBoundary({ points: points, index: cursor, x: start }),
      },
    ]
    let index = cursor + 1
    while (index < points.length && points[index]!.x < end) {
      window.push({ x: points[index]!.x - start, y: points[index]!.y })
      index++
    }
    window.push({
      x: 2 * unitIntervalMs,
      y: interpolateEyeBoundary({
        points: points,
        index: Math.max(0, index - 1),
        x: end,
      }),
    })
    windows.push(window)
  }
  return windows
}

function interpolateEyeBoundary({
  points,
  index,
  x,
}: {
  points: readonly Sample[]
  index: number
  x: number
}): number {
  const left = points[index]!
  const right = points[index + 1]
  if (!right || x === left.x) return left.y
  return left.y + (right.y - left.y) * ((x - left.x) / (right.x - left.x))
}

export function getEyeDiagramResult({
  circuitJson,
  eyeDiagramId,
}: {
  circuitJson: SimulationCircuitJson
  eyeDiagramId: string
}): SimulationResult {
  const eye = circuitJson.find(
    (element): element is SimulationEyeDiagram =>
      element.type === "simulation_eye_diagram" &&
      element.simulation_eye_diagram_id === eyeDiagramId,
  )
  if (!eye) throw new Error(`Eye diagram "${eyeDiagramId}" was not found`)
  const simulationId = eye.simulation_pcb_transient_channel_simulation_id
  const simulation = circuitJson.find(
    (element) =>
      element.type === "simulation_pcb_transient_channel_simulation" &&
      element.simulation_pcb_transient_channel_simulation_id === simulationId,
  )
  if (!simulation)
    throw new Error(
      `Eye "${eyeDiagramId}" references missing channel simulation "${simulationId}"`,
    )
  const selected = eye.simulation_pcb_driver_receiver_channel_ids
  if (
    selected?.some(
      (id) =>
        !circuitJson.some(
          (element) =>
            element.type === "simulation_pcb_driver_receiver_channel" &&
            element.simulation_pcb_driver_receiver_channel_id === id &&
            element.simulation_pcb_transient_channel_simulation_id ===
              simulationId,
        ),
    )
  )
    throw new Error(`Eye "${eyeDiagramId}" references a missing channel`)
  // Literal switching patterns are valid; only all-zero/all-one patterns are idle.
  const channels = circuitJson.filter(
    (element): element is SimulationPcbDriverReceiverChannel =>
      element.type === "simulation_pcb_driver_receiver_channel" &&
      element.simulation_pcb_transient_channel_simulation_id === simulationId &&
      (!selected ||
        selected.includes(element.simulation_pcb_driver_receiver_channel_id)) &&
      !element.driver_disabled &&
      !/^0+$|^1+$/.test(element.pattern.replaceAll(/\s/g, "")),
  )
  const channelIds = new Set(
    channels.map(
      (channel) => channel.simulation_pcb_driver_receiver_channel_id,
    ),
  )
  const recordings = getChannelWaveforms(circuitJson, simulationId).filter(
    ({ channel, waveform }) =>
      channelIds.has(channel.simulation_pcb_driver_receiver_channel_id) &&
      waveform.source_port_id !== getEndpointPort(channel.driver),
  )
  for (const channel of channels) {
    for (const receiver of channel.receivers) {
      if (
        !recordings.some(
          ({ channel: candidate, waveform }) =>
            candidate === channel &&
            waveform.source_port_id === getEndpointPort(receiver),
        )
      )
        throw new Error(
          `Eye "${eyeDiagramId}" is missing a receiver recording for "${channel.name}"`,
        )
    }
  }
  const series = recordings.map(
    ({ channel, waveform }, index): SimulationSeries => {
      const points = pairSamples({
        coordinates: waveform.timestamps_ms,
        measurements: waveform.voltage_levels,
        resultId: waveform.simulation_signal_waveform_result_id,
      })
      if (!Number.isFinite(channel.bit_rate_bps) || channel.bit_rate_bps <= 0)
        throw new Error(`Channel "${channel.name}" has an invalid bit rate`)
      const unitIntervalMs = 1000 / channel.bit_rate_bps
      const windows = foldEyeWindows(points, {
        unitIntervalMs,
        originMs: channel.offset_ms,
        startMs: eye.start_time_ms ?? channel.offset_ms + 2 * unitIntervalMs,
        endMs: eye.end_time_ms ?? points.at(-1)?.x ?? 0,
      })
      return {
        id: waveform.simulation_signal_waveform_result_id,
        label: `${channel.name} · receiver ${channel.receivers.findIndex((receiver) => getEndpointPort(receiver) === waveform.source_port_id) + 1}`,
        points,
        windows,
        quantity: "voltage",
        unit: "V",
        color: SERIES_COLORS[index % SERIES_COLORS.length]!,
      }
    },
  )
  return {
    id: eyeDiagramId,
    name: eye.name,
    kind: "eye",
    xAxis: {
      label: "Time within two unit intervals",
      unit: "ms",
      scale: "linear",
    },
    series,
    operatingPoints: [],
    warnings: [],
  }
}
