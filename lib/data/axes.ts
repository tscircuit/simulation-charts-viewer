import {
  type Matrix,
  applyToPoint,
  compose,
  inverse,
  scale,
  translate,
} from "transformation-matrix"
import { getDisplayY } from "./get-simulation-result"
import type { Sample, SimulationSeries } from "./types"

export function* getAxisCoordinates(
  series: readonly SimulationSeries[],
  coordinate: "x" | "y",
): Generator<number> {
  for (const entry of series)
    for (const path of entry.windows ?? [entry.points])
      for (const point of path)
        yield coordinate === "x" ? point.x : getDisplayY(point, entry)
}

export interface Axis {
  min: number
  max: number
  ticks: number[]
  scale: "linear" | "log"
}

export function buildAxis(
  coordinates: Iterable<number>,
  {
    scale = "linear",
    disablePadding = false,
  }: { scale?: "linear" | "log"; disablePadding?: boolean } = {},
): Axis {
  let min = Infinity
  let max = -Infinity
  for (const coordinate of coordinates) {
    if (!Number.isFinite(coordinate) || (scale === "log" && coordinate <= 0))
      throw new Error(
        "Axis values must be finite and positive on logarithmic axes",
      )
    min = Math.min(min, coordinate)
    max = Math.max(max, coordinate)
  }
  if (min === Infinity)
    return { min: 0, max: 1, ticks: [0, 0.25, 0.5, 0.75, 1], scale: "linear" }
  if (scale === "log") {
    if (min === max) {
      min /= 10
      max *= 10
    }
    const low = Math.log10(min)
    const high = Math.log10(max)
    const stride = Math.max(1, Math.ceil((high - low) / 6))
    const ticks: number[] = []
    for (
      let exponent = Math.ceil(low);
      exponent <= Math.floor(high);
      exponent += stride
    )
      ticks.push(10 ** exponent)
    if (ticks.length < 2) ticks.splice(0, ticks.length, min, max)
    return { min, max, ticks, scale }
  }
  const span = max - min
  const extra =
    span === 0 ? Math.abs(min) * 0.05 || 1 : disablePadding ? 0 : span * 0.06
  min -= extra
  max += extra
  const rawStep = (max - min) / 5
  const power = 10 ** Math.floor(Math.log10(rawStep))
  const step =
    ([1, 2, 2.5, 5, 10].find((candidate) => candidate * power >= rawStep) ??
      10) * power
  const ticks: number[] = []
  for (
    let index = Math.ceil(min / step);
    index * step <= max && ticks.length < 20;
    index++
  )
    ticks.push(index * step)
  return { min, max, ticks, scale }
}

export interface AxisProjection {
  axis: Axis
  axisToSvg: Matrix
  svgToAxis: Matrix
}

export function createAxisProjection({
  axis,
  startPx,
  endPx,
}: {
  axis: Axis
  startPx: number
  endPx: number
}): AxisProjection {
  const min = axis.scale === "log" ? Math.log10(axis.min) : axis.min
  const max = axis.scale === "log" ? Math.log10(axis.max) : axis.max
  const axisToSvg = compose(
    translate(startPx, 0),
    scale(endPx - startPx, 1),
    inverse(compose(translate(min, 0), scale(max - min, 1))),
  )
  return { axis, axisToSvg, svgToAxis: inverse(axisToSvg) }
}

export function project({
  coordinate,
  projection,
}: {
  coordinate: number
  projection: AxisProjection
}): number {
  return applyToPoint(projection.axisToSvg, {
    x: projection.axis.scale === "log" ? Math.log10(coordinate) : coordinate,
    y: 0,
  }).x
}

export function unproject({
  pixel,
  projection,
}: {
  pixel: number
  projection: AxisProjection
}): number {
  const coordinate = applyToPoint(projection.svgToAxis, { x: pixel, y: 0 }).x
  return projection.axis.scale === "log" ? 10 ** coordinate : coordinate
}

/** Reduce display geometry only; keep each column's extrema in sample order. */
export function reduceSamples(
  points: readonly Sample[],
  budget: number,
  xAxis: Axis,
): readonly Sample[] {
  const buckets = Math.max(1, Math.floor(budget))
  if (points.length <= buckets * 4) return points
  // Adaptive time steps can put most of a recording in a single pixel.
  // Use the shared axis, including its log scale, and clamp the right edge.
  const projection = createAxisProjection({
    axis: xAxis,
    startPx: 0,
    endPx: buckets,
  })
  const column = (coordinate: number) =>
    Math.max(
      0,
      Math.min(buckets - 1, Math.floor(project({ coordinate, projection }))),
    )
  const result: Sample[] = []
  // Each path is monotonic, so a column is contiguous in either direction.
  let start = 0
  while (start < points.length) {
    const bucket = column(points[start]!.x)
    let minIndex = start
    let maxIndex = start
    let end = start + 1
    while (end < points.length && column(points[end]!.x) === bucket) {
      if (points[end]!.y < points[minIndex]!.y) minIndex = end
      if (points[end]!.y > points[maxIndex]!.y) maxIndex = end
      end++
    }
    for (const index of [...new Set([start, minIndex, maxIndex, end - 1])].sort(
      (a, b) => a - b,
    ))
      result.push(points[index]!)
    start = end
  }
  return result
}
