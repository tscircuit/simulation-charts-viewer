import type {
  SignalEndpoint,
  SimulationPcbDriverReceiverChannel,
  SourcePort,
} from "circuit-json"
import type { SimulationCircuitJson } from "../data/types"

/** Keep physical records intact and limit plotted results to one channel. */
export function channelCircuit({
  circuitJson,
  channel,
}: {
  circuitJson: SimulationCircuitJson
  channel: SimulationPcbDriverReceiverChannel
}): SimulationCircuitJson {
  const channelId = channel.simulation_pcb_driver_receiver_channel_id
  const simulationId = channel.simulation_pcb_transient_channel_simulation_id
  return circuitJson.flatMap((record): SimulationCircuitJson => {
    if (record.type === "simulation_pcb_driver_receiver_channel")
      return record.simulation_pcb_driver_receiver_channel_id === channelId
        ? [record]
        : []
    if (record.type === "simulation_signal_waveform_result")
      return record.simulation_pcb_driver_receiver_channel_id === channelId
        ? [record]
        : []
    if (record.type === "simulation_eye_diagram") {
      if (
        record.simulation_pcb_transient_channel_simulation_id !== simulationId
      )
        return []
      const ids = record.simulation_pcb_driver_receiver_channel_ids
      if (!ids) return [record]
      if (!ids.includes(channelId)) return []
      return [
        { ...record, simulation_pcb_driver_receiver_channel_ids: [channelId] },
      ]
    }
    if (
      record.type === "simulation_pcb_transient_channel_simulation" ||
      record.type === "simulation_pcb_transient_channel_result"
    )
      return record.simulation_pcb_transient_channel_simulation_id ===
        simulationId
        ? [record]
        : []
    return [record]
  })
}

/** Use component and pin labels rather than generated source-port identifiers. */
export function endpointLabel({
  circuitJson,
  endpoint,
}: {
  circuitJson: SimulationCircuitJson
  endpoint: SignalEndpoint
}): string {
  const ids =
    "source_port_id" in endpoint
      ? [endpoint.source_port_id]
      : [endpoint.p_source_port_id, endpoint.n_source_port_id]
  return ids
    .map((id) => {
      const port = circuitJson.find(
        (record): record is SourcePort =>
          record.type === "source_port" && record.source_port_id === id,
      )
      if (!port) return "Unknown endpoint"
      const component = circuitJson.find(
        (record) =>
          record.type === "source_component" &&
          record.source_component_id === port.source_component_id,
      )
      const componentName =
        component?.type === "source_component" ? component.name : undefined
      return [componentName, port.name ?? port.pin_number]
        .filter(Boolean)
        .join(".")
    })
    .join(" / ")
}
