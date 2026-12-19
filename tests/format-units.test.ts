import { describe, expect, test } from "bun:test"
import type { SimulationCircuitJson } from "../lib/data/types"
import { formatMeasurement, getDisplayUnit } from "../lib/data/format"
import { getSimulationResult } from "../lib/data/get-simulation-result"
import { formatSampleReading } from "../lib/utils/measurements"

describe("SI-prefixed and non-SI display unit formatting", () => {
  test("rescales already-prefixed SI units without double-prefixing", () => {
    expect(formatMeasurement(1000, "mV")).toBe("1 V")
    expect(formatMeasurement(0.001, "mV")).toBe("1 µV")
    expect(formatMeasurement(1000, "kΩ")).toBe("1 MΩ")
    expect(formatMeasurement(0.5, "kΩ")).toBe("500 Ω")
    expect(formatMeasurement(1000, "ns")).toBe("1 µs")
    expect(formatMeasurement(1000, "uF")).toBe("1 mF")
    expect(formatMeasurement(1000, "µA")).toBe("1 mA")
    expect(formatMeasurement(1000, "kHz")).toBe("1 MHz")
    expect(formatSampleReading(1000, "mV")).toBe("1 V")
    expect(formatSampleReading(999.9999, "mV")).toBe("1 V")
  })

  test("does not attach SI prefixes to non-SI units like dB and %", () => {
    expect(formatMeasurement(0.5, "%")).toBe("0.5 %")
    expect(formatMeasurement(0.01, "dB")).toBe("0.01 dB")
    expect(formatMeasurement(1200, "dB")).toBe("1200 dB")
    expect(formatSampleReading(0.5, "%")).toBe("0.5 %")
    expect(formatSampleReading(0.01, "dB")).toBe("0.01 dB")
  })

  test("handles non-finite magnitudes in getDisplayUnit without throwing", () => {
    expect(getDisplayUnit(Number.NaN, "V")).toEqual({ factor: 1, unit: "V" })
    expect(getDisplayUnit(Number.POSITIVE_INFINITY, "V")).toEqual({
      factor: 1,
      unit: "V",
    })
  })

  test("formats parameter-sweep labels with prefixed parameter_unit cleanly", () => {
    const circuitJson = [
      {
        type: "simulation_experiment",
        simulation_experiment_id: "exp1",
        name: "R Sweep",
        experiment_type: "spice_dc_operating_point",
      },
      {
        type: "simulation_dc_operating_point_voltage",
        simulation_dc_operating_point_voltage_id: "op1",
        simulation_experiment_id: "exp1",
        name: "V(out)",
        voltage: 2.5,
        simulation_parameter_sweep_coordinate: {
          parameter_name: "R1",
          parameter_value: 1000,
          parameter_unit: "kΩ",
        },
      },
    ] as unknown as SimulationCircuitJson

    const result = getSimulationResult({
      circuitJson,
      simulationExperimentId: "exp1",
    })
    expect(result.operatingPoints[0]?.label).toBe("V(out) (1 MΩ)")
  })
})
