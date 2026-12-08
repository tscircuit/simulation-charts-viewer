import type { SimulationSeries } from "../data/types"
import { findNearestSample, formatSampleReading } from "./measurements"

export interface SampleCursorState {
  hoverX: number | null
  pinnedX: number | null
  announcement: string
}

export const INITIAL_SAMPLE_CURSOR: SampleCursorState = {
  hoverX: null,
  pinnedX: null,
  announcement: "",
}

type SampleCursorAction =
  | { type: "release" }
  | {
      type: "hover"
      coordinate: number | null
      referenceSeries?: SimulationSeries
    }
  | { type: "pin"; coordinate: number; referenceSeries?: SimulationSeries }
  | {
      type: "step"
      key: string
      referenceSeries?: SimulationSeries
      xAxisUnit: string
    }

export function sampleCursorReducer(
  cursor: SampleCursorState,
  action: SampleCursorAction,
): SampleCursorState {
  if (action.type === "release")
    return { ...INITIAL_SAMPLE_CURSOR, announcement: "Sample released." }
  if (action.type === "hover" || action.type === "pin") {
    if (action.type === "hover" && cursor.pinnedX !== null) return cursor
    const coordinate =
      action.coordinate === null
        ? null
        : (findNearestSample(
            action.referenceSeries?.points ?? [],
            action.coordinate,
          )?.x ?? action.coordinate)
    return action.type === "pin"
      ? { ...cursor, pinnedX: coordinate }
      : { ...cursor, hoverX: coordinate }
  }
  const referenceSeries = action.referenceSeries
  if (!referenceSeries?.points.length) return cursor
  const points = referenceSeries.points
  const descending = points[0]!.x > points.at(-1)!.x
  const leftmostIndex = descending ? points.length - 1 : 0
  const rightmostIndex = descending ? 0 : points.length - 1
  const nearest = findNearestSample(
    points,
    cursor.pinnedX ?? cursor.hoverX ?? points[leftmostIndex]!.x,
  )
  const index = nearest ? points.indexOf(nearest) : leftmostIndex
  const stepDelta =
    action.key === "ArrowRight" ? (descending ? -1 : 1) : descending ? 1 : -1
  const nextIndex =
    action.key === "Home"
      ? leftmostIndex
      : action.key === "End"
        ? rightmostIndex
        : action.key === "Enter"
          ? index
          : Math.max(0, Math.min(points.length - 1, index + stepDelta))
  const sample = points[nextIndex]!
  return {
    ...cursor,
    pinnedX: sample.x,
    announcement: `${referenceSeries.label}: ${formatSampleReading(sample.y, referenceSeries.unit)} at ${formatSampleReading(sample.x, action.xAxisUnit)}.`,
  }
}
