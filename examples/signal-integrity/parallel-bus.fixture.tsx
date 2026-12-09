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
}: {
  geometryView?: "board" | "cross_section"
  resultView?: "waveform" | "eye"
  narrow?: boolean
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

export default {
  "Board and waveforms": <ParallelBusFixture />,
  "Cross-section": <ParallelBusFixture geometryView="cross_section" />,
  "Receiver eye": <ParallelBusFixture resultView="eye" />,
  "Narrow cross-section": (
    <ParallelBusFixture geometryView="cross_section" narrow />
  ),
}
