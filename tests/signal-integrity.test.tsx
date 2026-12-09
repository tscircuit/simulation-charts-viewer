import { beforeAll, expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import {
  createSignalIntegrityFixture,
  type SignalIntegrityFixture,
} from "../examples/data/signal-integrity-fixture"
import { getChannelSimulationResult, getEyeDiagramResult } from "../lib/data"
import { SignalIntegrityViewer } from "../lib/signal-integrity"
import {
  channelCircuit,
  endpointLabel,
} from "../lib/signal-integrity/channel-circuit"

let fixture: SignalIntegrityFixture
beforeAll(async () => {
  fixture = await createSignalIntegrityFixture()
})

test("core TSX produces real routed ports and fabrication dimensions", () => {
  const board = fixture.circuitJson.find(
    (record) => record.type === "pcb_board",
  )!
  expect(board.type === "pcb_board" && board.num_layers).toBe(4)
  const channels = fixture.circuitJson.filter(
    (record) => record.type === "simulation_pcb_driver_receiver_channel",
  )
  expect(channels.map((channel) => channel.name)).toEqual(["DQ0", "DQ1"])
  expect(
    endpointLabel({
      circuitJson: fixture.circuitJson,
      endpoint: channels[0]!.driver,
    }),
  ).toBe("TX.DQ0")
  expect(fixture.sections).toHaveLength(4)
  for (const section of fixture.sections) {
    expect(
      fixture.circuitJson.some(
        (record) =>
          record.type === "pcb_trace" &&
          record.pcb_trace_id === section.pcbTraceId,
      ),
    ).toBe(true)
    expect(section.conductors).toHaveLength(2)
    expect(
      section.conductors.find(
        (conductor) => conductor.pcbTraceId === section.pcbTraceId,
      )?.widthMm,
    ).toBe(0.15)
    expect(section.referencePlanes[0]?.layer).toBe("inner1")
    expect(section.dielectricLayers[0]?.relativePermittivity).toBeGreaterThan(1)
  }
})

test("channel selection preserves exact captures and limits explicitly targeted eyes", () => {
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

test("cross-section inspection renders supplied geometry and engineering units", () => {
  const markup = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={fixture.circuitJson}
      sections={fixture.sections}
      initialGeometryView="cross_section"
    />,
  )
  expect(markup).toContain('aria-label="Extracted cross-section"')
  expect(markup).toContain("Width 150 µm")
  expect(markup).toContain("Reference · inner1")
  expect(markup).toContain("38.1 Ω/m")
  expect(markup).toContain("310 nH/m")
  expect(markup).toContain("110 pF/m")
  expect(markup).toContain("53.09 Ω")
  expect(markup).toContain("TX.DQ0")
  expect(markup).not.toContain("DQ1 · receiver")
  const withoutParameters = fixture.sections.map(
    ({ rlgc, ...section }) => section,
  )
  const geometryOnly = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={fixture.circuitJson}
      sections={withoutParameters}
      initialGeometryView="cross_section"
    />,
  )
  expect(geometryOnly).not.toContain("Low-loss impedance")
  expect(geometryOnly).not.toContain("Resistance")
})

test("controlled selection and missing sections do not display another channel's results", () => {
  const section = fixture.sections[3]!
  const markup = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={fixture.circuitJson}
      sections={fixture.sections}
      channelId={section.channelId}
      sectionId={section.id}
      initialGeometryView="cross_section"
    />,
  )
  expect(markup).toContain("DQ1 · driver")
  expect(markup).not.toContain("DQ0 · driver")
  expect(markup).toContain("7.2 mm")
  expect(
    renderToStaticMarkup(
      <SignalIntegrityViewer
        circuitJson={fixture.circuitJson}
        sections={[]}
        initialGeometryView="cross_section"
      />,
    ),
  ).toContain("No extracted cross-sections")
  expect(
    renderToStaticMarkup(
      <SignalIntegrityViewer
        circuitJson={fixture.circuitJson}
        channelId="missing"
      />,
    ),
  ).toContain("Selected channel was not found")
  const empty = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={[]}
      className="host-viewer"
      containerStyle={{ height: "100%" }}
    />,
  )
  expect(empty).toContain('class="simv-si host-viewer"')
  expect(empty).toContain("height:100%")
  expect(empty).toContain("color-scheme:light")
})
