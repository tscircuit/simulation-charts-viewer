import type {
  LayerRef,
  PcbTrace,
  Point,
  SimulationPcbDriverReceiverChannel,
} from "circuit-json"

/** Geometry and line parameters supplied by the host's extraction pipeline. */
export interface SignalIntegritySection {
  id: string
  channelId: SimulationPcbDriverReceiverChannel["simulation_pcb_driver_receiver_channel_id"]
  pcbTraceId: PcbTrace["pcb_trace_id"]
  layer: LayerRef
  /** Board coordinates in millimetres. One section is one straight route span. */
  start: Point
  end: Point
  /** Millimetres, in the extractor's cross-section coordinate system. */
  conductors: readonly {
    pcbTraceId: PcbTrace["pcb_trace_id"]
    xMm: number
    zMm: number
    widthMm: number
    thicknessMm: number
  }[]
  referencePlanes: readonly { layer: LayerRef; zMm: number }[]
  dielectricLayers: readonly {
    zMm: number
    thicknessMm: number
    relativePermittivity: number
    material?: string
  }[]
  /** Per-unit-length values, not the whole-section totals in Circuit JSON. */
  rlgc?: {
    frequencyHz: number
    resistanceOhmsPerMeter: number
    inductanceHenriesPerMeter: number
    conductanceSiemensPerMeter: number
    capacitanceFaradsPerMeter: number
  }
}
