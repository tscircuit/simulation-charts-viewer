import { expect, test } from "bun:test"
import { loadSignalIntegrityFixture } from "../examples/data/signal-integrity-fixture"
import { endpointLabel } from "../lib/signal-integrity/channel-circuit"

test("core TSX produces real routed ports and fabrication dimensions", async () => {
  const fixture = await loadSignalIntegrityFixture()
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
