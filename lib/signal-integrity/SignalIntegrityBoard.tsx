import { lazy, Suspense, useMemo, useRef } from "react"
import type { SimulationCircuitJson } from "../data/types"
import { useContainerHeight } from "../utils/use-container-height"
import type { SignalIntegritySection } from "./types"

const PCBViewer = lazy(async () => {
  const module = await import("@tscircuit/pcb-viewer")
  return { default: module.PCBViewer }
})

/** Reuse the PCB viewer's geometry, navigation and layer handling. */
export function SignalIntegrityBoard({
  circuitJson,
  selectedSection,
}: {
  circuitJson: SimulationCircuitJson
  selectedSection?: SignalIntegritySection
}): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const height = useContainerHeight({ containerRef, initialHeight: 320 })
  const boardCircuit = useMemo(() => [...circuitJson], [circuitJson])
  return (
    <div ref={containerRef} style={{ height: "100%" }}>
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
    </div>
  )
}
