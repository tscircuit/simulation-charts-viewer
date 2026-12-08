import { useMemo, useReducer, useState } from "react"
import { buildAxis, getAxisCoordinates } from "../data/axes"
import { formatMeasurement, formatNumber, getDisplayUnit } from "../data/format"
import type {
  ChartPaneKind,
  SimulationResult,
  SimulationSeries,
} from "../data/types"
import {
  INITIAL_SAMPLE_CURSOR,
  sampleCursorReducer,
} from "../utils/sample-cursor"
import { type ChartPane, SimulationChart } from "./SimulationChart"

export function SimulationResults({
  simulationResults,
  plotHeight,
  showGrid,
}: {
  simulationResults: SimulationResult[]
  plotHeight?: number
  showGrid: boolean
}): React.JSX.Element {
  const simulationResult = simulationResults[0]!
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set())
  const [cursor, dispatchCursor] = useReducer(
    sampleCursorReducer,
    INITIAL_SAMPLE_CURSOR,
  )
  const cursorX = cursor.pinnedX ?? cursor.hoverX
  const visible = useMemo(
    () =>
      new Set(
        simulationResult.series
          .filter((entry) => !hidden.has(entry.id))
          .map((entry) => entry.id),
      ),
    [simulationResult.series, hidden],
  )
  const panes = useMemo(
    () =>
      simulationResults.flatMap((model, index) => {
        const groups = new Map<ChartPaneKind, SimulationSeries[]>()
        for (const series of model.series) {
          const key = series.scope ? "scope" : series.quantity
          groups.set(key, [...(groups.get(key) ?? []), series])
        }
        return [...groups].map(
          ([key, series]): ChartPane => ({
            id: `${index}:${key}`,
            simulationResult: model,
            series,
            yAxis: buildAxis(getAxisCoordinates(series, "y")),
            title:
              key === "scope"
                ? "Oscilloscope"
                : key === "current"
                  ? "Current"
                  : key === "phase"
                    ? "Phase"
                    : "Voltage",
            unit: key === "scope" ? "div" : series[0]!.unit,
          }),
        )
      }),
    [simulationResults],
  )
  const xAxis = useMemo(
    () =>
      buildAxis(getAxisCoordinates(simulationResult.series, "x"), {
        scale: simulationResult.xAxis.scale,
        disablePadding: true,
      }),
    [simulationResult.series, simulationResult.xAxis.scale],
  )
  const axisLeft = useMemo(
    () =>
      Math.max(
        52,
        ...panes.flatMap((pane) => {
          const axis = pane.yAxis
          const unit = getDisplayUnit(
            Math.max(Math.abs(axis.min), Math.abs(axis.max)),
            pane.unit,
          )
          return axis.ticks.map(
            (tick) => formatNumber(tick * unit.factor).length * 6.7 + 20,
          )
        }),
      ),
    [panes],
  )

  return (
    <div
      className="simv-results"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented)
          dispatchCursor({ type: "release" })
      }}
    >
      <div className="simv-sr-only" aria-live="polite" aria-atomic="true">
        {cursor.announcement}
      </div>
      {[...new Set(simulationResults.flatMap((model) => model.warnings))].map(
        (warning) => (
          <p className="simv-notice" role="alert" key={warning}>
            {warning}
          </p>
        ),
      )}
      {panes.map((pane, index) => (
        <SimulationChart
          key={pane.id}
          pane={pane}
          visible={visible}
          xAxis={xAxis}
          axisLeft={axisLeft}
          cursorX={cursorX}
          grid={showGrid}
          plotHeight={plotHeight}
          onToggle={(id) =>
            setHidden((previous) => {
              const next = new Set(previous)
              if (next.has(id)) next.delete(id)
              else next.add(id)
              return next
            })
          }
          onRelease={
            cursor.pinnedX !== null && index === 0
              ? () => dispatchCursor({ type: "release" })
              : undefined
          }
          onHover={(coordinate, referenceSeriesId) =>
            dispatchCursor({
              type: "hover",
              coordinate,
              referenceSeries: pane.series.find(
                (entry) => entry.id === referenceSeriesId,
              ),
            })
          }
          onPlace={(coordinate, referenceSeriesId) =>
            dispatchCursor({
              type: "pin",
              coordinate,
              referenceSeries: pane.series.find(
                (entry) => entry.id === referenceSeriesId,
              ),
            })
          }
          onStep={(key, referenceSeriesId) =>
            dispatchCursor(
              key === "Escape"
                ? { type: "release" }
                : {
                    type: "step",
                    key,
                    xAxisUnit: pane.simulationResult.xAxis.unit,
                    referenceSeries: pane.series.find(
                      (entry) => entry.id === referenceSeriesId,
                    ),
                  },
            )
          }
        />
      ))}
      {simulationResult.operatingPoints.length > 0 && (
        <table className="simv-table" aria-label="DC operating points">
          <thead>
            <tr>
              <th scope="col">Signal</th>
              <th scope="col">Value</th>
            </tr>
          </thead>
          <tbody>
            {simulationResult.operatingPoints.map((point) => (
              <tr key={point.id}>
                <td>
                  <span
                    className="simv-trace-line"
                    style={{ background: point.color }}
                  />
                  {point.label}
                </td>
                <td>{formatMeasurement(point.reading, point.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
