import { useEffect, useId, useMemo, useRef, useState } from "react"
import {
  type Axis,
  createAxisProjection,
  project,
  reduceSamples,
} from "../data/axes"
import { formatNumber, getDisplayUnit } from "../data/format"
import { getDisplayY } from "../data/get-simulation-result"
import type { SimulationResult, SimulationSeries } from "../data/types"
import { findNearestSample, formatSampleReading } from "../utils/measurements"

import {
  formatAxisTick,
  getPointerCoordinate,
  measurePlotSize,
} from "../utils/plot-geometry"
import { SimulationCursor } from "./SimulationCursor"

export interface ChartPane {
  id: string
  title: string
  unit: string
  simulationResult: SimulationResult
  series: SimulationSeries[]
  yAxis: Axis
}

export function SimulationChart({
  pane,
  visible,
  xAxis,
  axisLeft,
  cursorX,
  onToggle,
  grid,
  plotHeight,
  onHover,
  onPlace,
  onRelease,
  onStep,
}: {
  pane: ChartPane
  visible: ReadonlySet<string>
  xAxis: Axis
  axisLeft: number
  cursorX: number | null
  onToggle: (id: string) => void
  grid: boolean
  plotHeight?: number
  onHover: (x: number | null, referenceId?: string) => void
  onPlace: (x: number, referenceId?: string) => void
  onRelease?: () => void
  onStep: (key: string, referenceId?: string) => void
}): React.JSX.Element {
  const frameRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 800, height: 260 })
  const id = useId().replaceAll(":", "")
  useEffect(() => {
    const element = frameRef.current
    if (!element) return
    setSize(measurePlotSize(element))
    const observer = new ResizeObserver(() => setSize(measurePlotSize(element)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const { width, height } = size
  const series = useMemo(
    () => pane.series.filter((entry) => visible.has(entry.id)),
    [pane.series, visible],
  )
  // Stable scales make visibility changes predictable; all panes share x.
  const yAxis = pane.yAxis
  const xUnit = getDisplayUnit(
    Math.max(Math.abs(xAxis.min), Math.abs(xAxis.max)),
    pane.simulationResult.xAxis.unit,
  )
  const yUnit = getDisplayUnit(
    Math.max(Math.abs(yAxis.min), Math.abs(yAxis.max)),
    pane.unit,
  )
  const left = axisLeft
  const right = width - 24
  const top = 12
  const bottom = height - 44
  const xProjection = useMemo(
    () => createAxisProjection({ axis: xAxis, startPx: left, endPx: right }),
    [xAxis, left, right],
  )
  const yProjection = useMemo(
    () => createAxisProjection({ axis: yAxis, startPx: bottom, endPx: top }),
    [yAxis, bottom],
  )
  const xTicks: { coordinate: number; label: string; x: number }[] = []
  let previousTickEnd = -Infinity
  const candidates = [...new Set([xAxis.min, ...xAxis.ticks, xAxis.max])].sort(
    (a, b) => a - b,
  )
  const endLabel = formatAxisTick({
    tick: xAxis.max,
    axis: xAxis,
    unit: pane.simulationResult.xAxis.unit,
  })
  const endStart = right - endLabel.length * 3.4
  for (const tick of candidates) {
    const label = formatAxisTick({
      tick,
      axis: xAxis,
      unit: pane.simulationResult.xAxis.unit,
    })
    const x = project({ coordinate: tick, projection: xProjection })
    const halfWidth = label.length * 3.4
    if (tick !== xAxis.max && x + halfWidth > endStart - 14) continue
    if (x - halfWidth <= previousTickEnd + 14 || x + halfWidth > width - 4)
      continue
    xTicks.push({ coordinate: tick, label, x })
    previousTickEnd = x + halfWidth
  }
  const paths = useMemo(
    () =>
      series.flatMap((entry) =>
        (entry.windows ?? [entry.points]).map((points, index) => ({
          id: `${entry.id}-${index}`,
          series: entry,
          d: reduceSamples(points, right - left, xProjection.axis)
            .map((point, index) => {
              const x = project({
                coordinate: point.x,
                projection: xProjection,
              })
              const y = project({
                coordinate: getDisplayY(point, entry),
                projection: yProjection,
              })
              return `${index === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`
            })
            .join(" "),
          single: points.length === 1 ? points[0] : undefined,
        })),
      ),
    [series, xProjection, yProjection, right, left],
  )
  const allowCursor = pane.simulationResult.kind !== "eye"

  return (
    <section
      className="simv-chart"
      aria-label={pane.title}
      style={plotHeight !== undefined ? { flex: "0 0 auto" } : undefined}
    >
      <div className="simv-chart-heading">
        <h3>{pane.title}</h3>
        {allowCursor && cursorX !== null && (
          <div className="simv-coordinate-actions">
            <output
              className="simv-coordinate"
              aria-label={`${pane.title} sample coordinate`}
            >
              {formatSampleReading(cursorX, pane.simulationResult.xAxis.unit)}
            </output>
            {onRelease && (
              <button
                type="button"
                className="simv-unpin"
                onClick={() => {
                  onRelease()
                  frameRef.current?.focus({ preventScroll: true })
                }}
              >
                Unpin
              </button>
            )}
          </div>
        )}
      </div>
      <div
        className="simv-legend"
        // biome-ignore lint/a11y/useSemanticElements: Chart trace controls form a named group, not a form fieldset.
        role="group"
        aria-label={`${pane.title} traces`}
      >
        {pane.series.map((entry) => {
          const point =
            cursorX !== null && allowCursor
              ? findNearestSample(entry.points, cursorX)
              : undefined
          const description = `${entry.label} · ${entry.points.length.toLocaleString("en-US")} samples${entry.windows ? ` · ${entry.windows.length.toLocaleString("en-US")} eye windows` : ""}${entry.scope ? ` · ${formatSampleReading(entry.scope.unitsPerDiv, entry.unit)}/div · center ${formatSampleReading(entry.scope.center, entry.unit)} · offset ${entry.scope.offsetDivs} div` : ""}`
          return (
            <button
              type="button"
              key={entry.id}
              className="simv-trace"
              aria-label={`Toggle ${entry.label}`}
              aria-pressed={visible.has(entry.id)}
              title={description}
              onClick={() => onToggle(entry.id)}
            >
              <span className="simv-trace-label">
                <span
                  className="simv-trace-line"
                  style={{ background: entry.color }}
                />
                {entry.label}
              </span>
              <span className="simv-trace-value" aria-hidden="true">
                {point && visible.has(entry.id)
                  ? formatSampleReading(point.y, entry.unit)
                  : "\u00a0"}
              </span>
            </button>
          )
        })}
      </div>
      <div
        ref={frameRef}
        className="simv-plot"
        style={
          plotHeight !== undefined
            ? { height: Math.max(180, plotHeight), flex: "0 0 auto" }
            : undefined
        }
        tabIndex={allowCursor ? 0 : undefined}
        role={allowCursor ? "group" : undefined}
        aria-label={
          allowCursor
            ? `${pane.title} sample inspector. Click or tap to pin or move to a sample. Use left and right arrow keys; Enter to pin; Escape or Unpin to release.`
            : undefined
        }
        onKeyDown={(event) => {
          if (
            !allowCursor ||
            ![
              "ArrowLeft",
              "ArrowRight",
              "Home",
              "End",
              "Escape",
              "Enter",
            ].includes(event.key)
          )
            return
          event.preventDefault()
          onStep(event.key, series[0]?.id)
        }}
      >
        <svg
          role="img"
          aria-label={`${pane.title} versus ${pane.simulationResult.xAxis.label}`}
          width="100%"
          height="100%"
          viewBox={`0 0 ${width} ${height}`}
          onPointerMove={(event) =>
            allowCursor &&
            onHover(
              getPointerCoordinate({
                event,
                plotWidth: width,
                projection: xProjection,
              }),
              series[0]?.id,
            )
          }
          onPointerLeave={() => onHover(null)}
          onClick={(event) =>
            allowCursor &&
            onPlace(
              getPointerCoordinate({
                event,
                plotWidth: width,
                projection: xProjection,
              }),
              series[0]?.id,
            )
          }
        >
          <title>{`${pane.title} versus ${pane.simulationResult.xAxis.label}`}</title>
          <defs>
            <clipPath id={`${id}-plot`}>
              <rect
                x={left}
                y={top}
                width={Math.max(1, right - left)}
                height={Math.max(1, bottom - top)}
              />
            </clipPath>
          </defs>
          <rect
            x={left}
            y={top}
            width={Math.max(1, right - left)}
            height={Math.max(1, bottom - top)}
            fill="var(--simv-bg)"
          />
          {yAxis.ticks.map((tick) => {
            const y = project({ coordinate: tick, projection: yProjection })
            const label = formatNumber(tick * yUnit.factor)
            return (
              <g key={tick}>
                {grid && (
                  <line
                    x1={left}
                    x2={right}
                    y1={y}
                    y2={y}
                    stroke={
                      tick === 0 ? "var(--simv-zero)" : "var(--simv-grid)"
                    }
                  />
                )}
                <text x={left - 12} y={y + 4} textAnchor="end" fontSize={11}>
                  {label}
                </text>
              </g>
            )
          })}
          {xTicks.map(({ coordinate, label, x }) => (
            <g key={coordinate}>
              {grid && (
                <line
                  x1={x}
                  x2={x}
                  y1={top}
                  y2={bottom}
                  stroke="var(--simv-grid)"
                />
              )}
              <line
                x1={x}
                x2={x}
                y1={bottom}
                y2={bottom + 4}
                stroke="var(--simv-border)"
              />
              <text
                data-axis="x"
                x={x}
                y={bottom + 19}
                textAnchor="middle"
                fontSize={11}
              >
                {label}
              </text>
            </g>
          ))}
          <line
            x1={left}
            x2={right}
            y1={bottom}
            y2={bottom}
            stroke="var(--simv-border)"
          />
          <text
            x={left - 12}
            y={top - 2}
            textAnchor="end"
            fontSize="11"
            className="simv-axis-unit"
          >
            {yUnit.unit}
          </text>
          <text
            x={(width + left - 24) / 2}
            y={height - 4}
            textAnchor="middle"
            fontSize="11"
          >
            {pane.simulationResult.xAxis.label}
            {xUnit.unit
              ? ` (${xAxis.scale === "log" ? pane.simulationResult.xAxis.unit : xUnit.unit})`
              : ""}
          </text>
          <g clipPath={`url(#${id}-plot)`}>
            {paths.map(({ id: pathId, series: entry, d, single }) =>
              single ? (
                <circle
                  key={pathId}
                  cx={project({
                    coordinate: single.x,
                    projection: xProjection,
                  })}
                  cy={project({
                    coordinate: getDisplayY(single, entry),
                    projection: yProjection,
                  })}
                  r="4"
                  fill={entry.color}
                />
              ) : (
                <path
                  key={pathId}
                  data-series-id={entry.id}
                  d={d}
                  fill="none"
                  stroke={entry.color}
                  strokeWidth={pane.simulationResult.kind === "eye" ? 1 : 1.6}
                  opacity={pane.simulationResult.kind === "eye" ? 0.22 : 1}
                  vectorEffect="non-scaling-stroke"
                />
              ),
            )}
            {allowCursor && cursorX !== null && (
              <SimulationCursor
                cursorX={cursorX}
                series={series}
                xProjection={xProjection}
                yProjection={yProjection}
                top={top}
                bottom={bottom}
              />
            )}
          </g>
        </svg>
        {series.length === 0 && (
          // biome-ignore lint/a11y/useSemanticElements: This live status describes trace visibility rather than a calculated form output.
          <div className="simv-pane-empty" role="status">
            All traces hidden
          </div>
        )}
      </div>
    </section>
  )
}
