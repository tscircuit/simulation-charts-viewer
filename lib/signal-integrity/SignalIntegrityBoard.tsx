import { lazy, Suspense, useMemo } from "react"
import type { SimulationCircuitJson } from "../data/types"
import type { SignalIntegritySection } from "./types"

const PCBViewer = lazy(async () => {
  const module = await import("@tscircuit/pcb-viewer")
  return { default: module.PCBViewer }
})

/** Reuse the PCB viewer's geometry, navigation and layer handling. */
export function SignalIntegrityBoard({
  circuitJson,
  selectedSection,
  height,
}: {
  circuitJson: SimulationCircuitJson
  selectedSection?: SignalIntegritySection
  height: number
}): React.JSX.Element {
  const boardCircuit = useMemo(() => [...circuitJson], [circuitJson])
  return (
    <Suspense fallback={<p role="status">Loading board…</p>}>
      <PCBViewer
        circuitJson={boardCircuit}
        renderer="canvas"
        debugGraphics={
          selectedSection
            ? {
                lines: [
                  {
                    points: [selectedSection.start, selectedSection.end],
                    strokeColor: "#2563eb",
                    strokeWidth: 0.24,
                    layer: selectedSection.layer,
                  },
                ],
              }
            : undefined
        }
        height={height}
        allowEditing={false}
        clickToInteractEnabled={false}
      />
    </Suspense>
  )
}
