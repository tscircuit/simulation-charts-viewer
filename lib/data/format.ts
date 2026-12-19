const PREFIXES = [
  { power: -15, prefix: "f" },
  { power: -12, prefix: "p" },
  { power: -9, prefix: "n" },
  { power: -6, prefix: "µ" },
  { power: -3, prefix: "m" },
  { power: 0, prefix: "" },
  { power: 3, prefix: "k" },
  { power: 6, prefix: "M" },
  { power: 9, prefix: "G" },
  { power: 12, prefix: "T" },
] as const

const INPUT_PREFIX_POWERS: Record<string, number> = {
  f: -15,
  p: -12,
  n: -9,
  µ: -6,
  u: -6,
  m: -3,
  k: 3,
  M: 6,
  G: 9,
  T: 12,
}

const SI_BASE_UNITS = new Set([
  "s",
  "V",
  "A",
  "Hz",
  "Ω",
  "ohm",
  "F",
  "H",
  "W",
  "J",
  "C",
  "S",
])

const NON_SI_UNITS = new Set(["°", "div", "%", "dB"])

function normalizeSiUnit(unit: string): {
  baseFactor: number
  baseUnit: string
} {
  if (unit.length > 1) {
    const prefixPower = INPUT_PREFIX_POWERS[unit[0]!]
    const rest = unit.slice(1)
    if (prefixPower !== undefined && SI_BASE_UNITS.has(rest)) {
      return { baseFactor: 10 ** prefixPower, baseUnit: rest }
    }
  }
  return { baseFactor: 1, baseUnit: unit }
}

export function getDisplayUnit(
  magnitude: number,
  unit: string,
): { factor: number; unit: string } {
  if (!unit || NON_SI_UNITS.has(unit) || !Number.isFinite(magnitude))
    return { factor: 1, unit }
  const { baseFactor, baseUnit } = normalizeSiUnit(unit)
  const absolute = Math.abs(magnitude * baseFactor)
  const power =
    absolute === 0
      ? 0
      : Math.max(-15, Math.min(12, Math.floor(Math.log10(absolute) / 3) * 3))
  const prefix = PREFIXES.find((entry) => entry.power === power)!
  return {
    factor: baseFactor / 10 ** power,
    unit: `${prefix.prefix}${baseUnit}`,
  }
}

export function formatNumber(magnitude: number): string {
  if (Object.is(magnitude, -0) || Math.abs(magnitude) < Number.MIN_VALUE)
    return "0"
  return Number(magnitude.toPrecision(12)).toString()
}

export function formatMeasurement(magnitude: number, unit: string): string {
  const display = getDisplayUnit(magnitude, unit)
  return `${formatNumber(magnitude * display.factor)}${display.unit ? ` ${display.unit}` : ""}`
}
