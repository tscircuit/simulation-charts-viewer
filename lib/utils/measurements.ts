import { getDisplayUnit } from "../data/format"
import type { Sample } from "../data/types"

export function formatSampleReading(magnitude: number, unit: string): string {
  let display = getDisplayUnit(magnitude, unit)
  let rounded = Number((magnitude * display.factor).toPrecision(6))
  if (
    Math.abs(rounded) >= 1000 &&
    unit &&
    unit !== "°" &&
    unit !== "div" &&
    unit !== "%" &&
    unit !== "dB"
  ) {
    display = getDisplayUnit(magnitude * (1 + 1e-6), unit)
    rounded = Number((magnitude * display.factor).toPrecision(6))
  }
  return `${rounded}${display.unit ? `${unit === "°" ? "" : " "}${display.unit}` : ""}`
}

export function findNearestSample(
  points: readonly Sample[],
  x: number,
): Sample | undefined {
  if (points.length === 0) return undefined
  const descending = points[0]!.x > points.at(-1)!.x
  let low = 0
  let high = points.length - 1
  while (low < high) {
    const middle = (low + high) >>> 1
    if (descending ? points[middle]!.x > x : points[middle]!.x < x)
      low = middle + 1
    else high = middle
  }
  const candidate = points[low]!
  const previous = points[Math.max(0, low - 1)]!
  return Math.abs(previous.x - x) < Math.abs(candidate.x - x)
    ? previous
    : candidate
}
