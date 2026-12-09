import { useEffect, useState } from "react"
import { SignalIntegrityViewer } from "../../lib/signal-integrity"
import {
  loadSignalIntegrityFixture,
  type SignalIntegrityFixture,
} from "../data/signal-integrity-fixture"

function ParallelBusFixture({
  geometryView = "board",
  resultView = "waveform",
  narrow = false,
  hostControlled = false,
}: {
  geometryView?: "board" | "cross_section"
  resultView?: "waveform" | "eye"
  narrow?: boolean
  hostControlled?: boolean
}) {
  const [fixture, setFixture] = useState<SignalIntegrityFixture>()
  const [error, setError] = useState<string>()
  useEffect(() => {
    let cancelled = false
    loadSignalIntegrityFixture().then(
      (loaded) => {
        if (!cancelled) setFixture(loaded)
      },
      (cause) => {
        if (!cancelled) setError(String(cause))
      },
    )
    return () => {
      cancelled = true
    }
  }, [])
  if (error) return <p role="alert">{error}</p>
  if (!fixture)
    return <p role="status">Rendering the TSX board through core…</p>
  if (hostControlled) return <HostControlledFixture fixture={fixture} />
  return (
    <div
      style={{ width: narrow ? 390 : "100%", maxWidth: "100%", height: "100%" }}
    >
      <SignalIntegrityViewer
        circuitJson={fixture.circuitJson}
        sections={fixture.sections}
        initialGeometryView={geometryView}
        initialResultView={resultView}
        geometryHeight={narrow ? 540 : 360}
        height={narrow ? 900 : 760}
      />
      <p
        style={{ font: "11px system-ui", color: "#64748b", margin: "8px 12px" }}
      >
        Core-rendered board and stackup. Waveforms and RLGC values are synthetic
        display fixtures.
      </p>
    </div>
  )
}

function HostControlledFixture({
  fixture,
}: { fixture: SignalIntegrityFixture }) {
  const [channelId, setChannelId] = useState(fixture.sections[0]!.channelId)
  const [sectionId, setSectionId] = useState(fixture.sections[0]!.id)
  const [height, setHeight] = useState(420)
  const channelSections = fixture.sections.filter(
    (section) => section.channelId === channelId,
  )
  const secondChannel = fixture.sections.find(
    (section) => section.channelId !== fixture.sections[0]!.channelId,
  )!
  return (
    <>
      <div style={{ display: "flex", gap: 8, padding: 8 }}>
        <button
          type="button"
          onClick={() => {
            setChannelId(secondChannel.channelId)
            setSectionId(secondChannel.id)
          }}
        >
          Select DQ1
        </button>
        <button
          type="button"
          onClick={() => setSectionId(channelSections[1]!.id)}
        >
          Select second section
        </button>
        <button
          type="button"
          onClick={() => setHeight(height === 420 ? 640 : 420)}
        >
          Resize host
        </button>
      </div>
      <div style={{ height }}>
        <SignalIntegrityViewer
          circuitJson={fixture.circuitJson}
          sections={fixture.sections}
          channelId={channelId}
          sectionId={sectionId}
          onChannelChange={(channelId) => {
            setChannelId(channelId)
            setSectionId(
              fixture.sections.find(
                (section) => section.channelId === channelId,
              )!.id,
            )
          }}
          onSectionChange={setSectionId}
          initialGeometryView="cross_section"
          containerStyle={{ height: "100%" }}
        />
      </div>
      <p
        style={{ font: "11px system-ui", color: "#64748b", margin: "8px 12px" }}
      >
        Core-rendered board and stackup. Waveforms and RLGC values are synthetic
        display fixtures. Buttons above the viewer belong to the host.
      </p>
    </>
  )
}

export default {
  "Board and waveforms": <ParallelBusFixture />,
  "Cross-section": <ParallelBusFixture geometryView="cross_section" />,
  "Receiver eye": <ParallelBusFixture resultView="eye" />,
  "Narrow cross-section": (
    <ParallelBusFixture geometryView="cross_section" narrow />
  ),
  "Host-controlled selection": <ParallelBusFixture hostControlled />,
}
