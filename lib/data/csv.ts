import type { SimulationResult } from "./types"

const cell = (column: string | number): string => {
  const text = String(column)
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

/** Export the original samples, never the reduced SVG geometry or scope divisions. */
export function toSimulationCsv(simulationResult: SimulationResult): string {
  const rows: (string | number)[][] = simulationResult.operatingPoints.length
    ? [
        ["signal", "value", "unit"],
        ...simulationResult.operatingPoints.map((point) => [
          point.label,
          point.reading,
          point.unit,
        ]),
      ]
    : [
        [
          "signal",
          simulationResult.kind === "eye"
            ? "Recorded time"
            : simulationResult.xAxis.label,
          "x_unit",
          "value",
          "unit",
        ],
        ...simulationResult.series.flatMap((series) =>
          series.points.map((point) => [
            series.label,
            point.x,
            simulationResult.kind === "eye"
              ? "ms"
              : simulationResult.xAxis.unit,
            point.y,
            series.unit,
          ]),
        ),
      ]
  return `${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`
}
