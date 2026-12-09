import { useEffect, useId, useRef, useState } from "react"
import { applyToPoint, compose, scale, translate } from "transformation-matrix"
import { formatMeasurement } from "../data/format"
import { SectionProperties } from "./SectionProperties"
import type { SignalIntegritySection } from "./types"

/** Draw supplied physical geometry without running or approximating extraction. */
export function SignalIntegrityCrossSection({
  section,
}: {
  section: SignalIntegritySection
}): React.JSX.Element {
  const markerId = `section-dimension-${useId().replaceAll(":", "")}`
  const selected = section.conductors.find(
    (conductor) => conductor.pcbTraceId === section.pcbTraceId,
  )
  const svgRef = useRef<SVGSVGElement>(null)
  const [svgWidth, setSvgWidth] = useState(800)
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const observer = new ResizeObserver(() => {
      const width = svg.getBoundingClientRect().width
      if (width > 0) setSvgWidth(width)
    })
    observer.observe(svg)
    return () => observer.disconnect()
  }, [selected])
  if (!selected)
    return <p role="status">No conductor geometry for the selected section.</p>
  const minX =
    Math.min(
      ...section.conductors.map(
        (conductor) => conductor.xMm - conductor.widthMm / 2,
      ),
    ) - 0.3
  const maxX =
    Math.max(
      ...section.conductors.map(
        (conductor) => conductor.xMm + conductor.widthMm / 2,
      ),
    ) + 0.3
  const zCoordinates = [
    ...section.conductors.flatMap((conductor) => [
      conductor.zMm,
      conductor.zMm + conductor.thicknessMm,
    ]),
    ...section.referencePlanes.map((plane) => plane.zMm),
    ...section.dielectricLayers.flatMap((layer) => [
      layer.zMm,
      layer.zMm + layer.thicknessMm,
    ]),
  ]
  const minZ = Math.min(...zCoordinates)
  const maxZ = Math.max(...zCoordinates)
  const narrow = svgWidth < 480
  const svgHeight = narrow ? 180 : 280
  const horizontalSpace = Math.max(1, svgWidth - (narrow ? 32 : 120))
  const factor = Math.min(
    horizontalSpace / (maxX - minX),
    (narrow ? 70 : 150) / (maxZ - minZ || 1),
  )
  const realToSvgTransform = compose(
    translate((svgWidth - (maxX - minX) * factor) / 2, narrow ? 135 : 230),
    scale(factor, -factor),
    translate(-minX, -minZ),
  )
  const left = applyToPoint(realToSvgTransform, { x: minX, y: minZ }).x
  const right = applyToPoint(realToSvgTransform, { x: maxX, y: minZ }).x
  const selectedLeft = applyToPoint(realToSvgTransform, {
    x: selected.xMm - selected.widthMm / 2,
    y: selected.zMm + selected.thicknessMm,
  })
  const selectedRight = applyToPoint(realToSvgTransform, {
    x: selected.xMm + selected.widthMm / 2,
    y: selected.zMm + selected.thicknessMm,
  })
  return (
    <div className="simv-si-section">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label="Extracted cross-section"
      >
        <title>Physical cross-section of the selected route section</title>
        <defs>
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="5"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748b" />
          </marker>
        </defs>
        {section.dielectricLayers.map((layer, index) => {
          const top = applyToPoint(realToSvgTransform, {
            x: minX,
            y: layer.zMm + layer.thicknessMm,
          }).y
          return (
            <g key={index}>
              <rect
                x={left}
                y={top}
                width={right - left}
                height={layer.thicknessMm * factor}
                fill="#eff4f8"
                stroke="#dce4eb"
              />
              {layer.thicknessMm * factor > 28 && (
                <text
                  x={(left + right) / 2}
                  y={top + (layer.thicknessMm * factor) / 2 + 4}
                  textAnchor="middle"
                >
                  {layer.material ?? "Dielectric"} · εr{" "}
                  {layer.relativePermittivity}
                </text>
              )}
            </g>
          )
        })}
        {section.referencePlanes.map((plane, index) => {
          const y = applyToPoint(realToSvgTransform, {
            x: minX,
            y: plane.zMm,
          }).y
          return (
            <g key={index}>
              <line
                x1={left}
                x2={right}
                y1={y}
                y2={y}
                stroke="#bf8751"
                strokeWidth="3"
              />
              <text x={right} y={y + 20} textAnchor="end">
                Reference · {plane.layer}
              </text>
            </g>
          )
        })}
        {section.conductors.map((conductor, index) => {
          const point = applyToPoint(realToSvgTransform, {
            x: conductor.xMm - conductor.widthMm / 2,
            y: conductor.zMm + conductor.thicknessMm,
          })
          const isSelected = conductor === selected
          return (
            <g key={index}>
              <rect
                x={point.x}
                y={point.y}
                width={conductor.widthMm * factor}
                height={conductor.thicknessMm * factor}
                fill="#eac199"
                stroke={isSelected ? "#2563eb" : "#a87a4d"}
                strokeWidth={isSelected ? 2 : 1}
              />
              <text
                x={point.x + (conductor.widthMm * factor) / 2}
                y={point.y - 12}
                textAnchor="middle"
              >
                {isSelected ? "Selected" : "Neighbor"}
              </text>
            </g>
          )
        })}
        <g stroke="#64748b" strokeWidth="1">
          <line
            x1={selectedLeft.x}
            x2={selectedLeft.x}
            y1={selectedLeft.y - 22}
            y2="40"
          />
          <line
            x1={selectedRight.x}
            x2={selectedRight.x}
            y1={selectedRight.y - 22}
            y2="40"
          />
          <line
            x1={selectedLeft.x}
            x2={selectedRight.x}
            y1="47"
            y2="47"
            markerStart={`url(#${markerId})`}
            markerEnd={`url(#${markerId})`}
          />
        </g>
        <text
          x={(selectedLeft.x + selectedRight.x) / 2}
          y="30"
          textAnchor="middle"
        >
          Width {formatMeasurement(selected.widthMm / 1000, "m")}
        </text>
      </svg>
      <SectionProperties section={section} />
    </div>
  )
}
