import { formatMeasurement } from "../data/format"
import type { SignalIntegritySection } from "./types"

function sectionMeasurement(magnitude: number, unit: string): string {
  return formatMeasurement(Number(magnitude.toPrecision(4)), unit)
}

/** Report supplied extraction values and explicitly identified low-loss estimates. */
export function SectionProperties({
  section,
}: {
  section: SignalIntegritySection
}): React.JSX.Element {
  const conductor = section.conductors.find(
    (entry) => entry.pcbTraceId === section.pcbTraceId,
  )
  const lengthMm = Math.hypot(
    section.end.x - section.start.x,
    section.end.y - section.start.y,
  )
  const rows: [string, string][] = [
    ["Layer", section.layer],
    ["Length", `${Number(lengthMm.toPrecision(4))} mm`],
  ]
  if (conductor)
    rows.push(
      ["Width", `${conductor.widthMm} mm`],
      ["Copper", formatMeasurement(conductor.thicknessMm / 1000, "m")],
    )
  section.dielectricLayers.forEach((layer, index) => {
    rows.push([
      section.dielectricLayers.length > 1
        ? `Dielectric ${index + 1}`
        : "Dielectric",
      `${formatMeasurement(layer.thicknessMm / 1000, "m")} · εr ${layer.relativePermittivity}`,
    ])
  })
  const rlgc = section.rlgc
  if (rlgc) {
    rows.push(
      ["Frequency", formatMeasurement(rlgc.frequencyHz, "Hz")],
      ["Resistance", formatMeasurement(rlgc.resistanceOhmsPerMeter, "Ω/m")],
      ["Inductance", formatMeasurement(rlgc.inductanceHenriesPerMeter, "H/m")],
      [
        "Conductance",
        formatMeasurement(rlgc.conductanceSiemensPerMeter, "S/m"),
      ],
      ["Capacitance", formatMeasurement(rlgc.capacitanceFaradsPerMeter, "F/m")],
    )
    const inductance = rlgc.inductanceHenriesPerMeter
    const capacitance = rlgc.capacitanceFaradsPerMeter
    if (inductance > 0 && capacitance > 0)
      rows.push(
        [
          "Low-loss impedance",
          sectionMeasurement(Math.sqrt(inductance / capacitance), "Ω"),
        ],
        [
          "Low-loss delay",
          sectionMeasurement(
            (lengthMm / 1000) * Math.sqrt(inductance * capacitance),
            "s",
          ),
        ],
      )
  }
  return (
    <table
      className="simv-si-properties"
      aria-label="Selected section properties"
    >
      <tbody>
        {rows.map(([label, reading]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{reading}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
