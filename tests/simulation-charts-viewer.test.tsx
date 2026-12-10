import { expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { channelCircuit } from "../examples/data/channel-eye"
import {
  acDecadeSweepCircuitJson,
  dcOperatingPointCircuitJson,
  mixedTransientCircuit,
  multipleSimulations,
} from "../examples/data/circuit-to-svg"
import { SimulationChartsViewer } from "../lib"
import { formatSampleReading } from "../lib/utils/measurements"

test("compact measurement labels normalize prefix boundaries and degree symbols", () => {
  expect(formatSampleReading(0.000999999999, "V")).toBe("1 mV")
  expect(formatSampleReading(-999.999999, "V")).toBe("-1 kV")
  expect(formatSampleReading(-45, "°")).toBe("-45°")
})

test("server rendering produces native charts and no image/transform navigation", () => {
  const html = renderToStaticMarkup(
    <SimulationChartsViewer circuitJson={mixedTransientCircuit} />,
  )
  expect(html).toMatch(/<svg/)
  expect(html).toMatch(/Voltage versus Time/)
  expect(html).toMatch(/Current versus Time/)
  expect(html).not.toMatch(/<img|blob:|cursor:grab|matrix\(/)
})

test("loading, absent experiments, pending results and render errors have distinct states", () => {
  expect(
    renderToStaticMarkup(<SimulationChartsViewer circuitJson={[]} isLoading />),
  ).toMatch(/Running simulation/)
  expect(
    renderToStaticMarkup(<SimulationChartsViewer circuitJson={[]} />),
  ).toMatch(/No simulation found/)
  expect(
    renderToStaticMarkup(
      <SimulationChartsViewer circuitJson={[mixedTransientCircuit[0]!]} />,
    ),
  ).toMatch(/No recorded results/)
  const error = renderToStaticMarkup(
    <SimulationChartsViewer
      circuitJson={mixedTransientCircuit}
      simulationExperimentId="missing"
    />,
  )
  expect(error).toMatch(/role="alert"/)
  expect(error).toMatch(/Unable to display simulation/)
  expect(error).not.toMatch(/No simulation found/)
})

test("DC operating points render as a measurement table", () => {
  const html = renderToStaticMarkup(
    <SimulationChartsViewer circuitJson={dcOperatingPointCircuitJson} />,
  )
  expect(html).toMatch(/DC operating points/)
  expect(html).toMatch(/3.3 V/)
  expect(html).toMatch(/1.2 A/)
  expect(html).not.toMatch(/class="simv-plot"/)
})

test("AC defaults to magnitude without controls, with phase available to hosts", () => {
  const magnitude = renderToStaticMarkup(
    <SimulationChartsViewer circuitJson={acDecadeSweepCircuitJson} />,
  )
  expect(magnitude).toMatch(/Voltage versus Frequency/)
  expect(magnitude).not.toMatch(/Phase versus Frequency|<select/)
  const both = renderToStaticMarkup(
    <SimulationChartsViewer
      circuitJson={acDecadeSweepCircuitJson}
      acSweepView="both"
    />,
  )
  expect(both).toMatch(/Voltage versus Frequency/)
  expect(both).toMatch(/Phase versus Frequency/)
  expect(both).not.toMatch(/<select/)
  const phase = renderToStaticMarkup(
    <SimulationChartsViewer
      circuitJson={acDecadeSweepCircuitJson}
      acSweepView="phase"
    />,
  )
  expect(phase).toMatch(/Phase versus Frequency/)
  expect(phase).not.toMatch(/Voltage versus Frequency/)
})

test("hosts can render controlled results without selectors or application chrome", () => {
  const html = renderToStaticMarkup(
    <SimulationChartsViewer
      circuitJson={multipleSimulations}
      simulationExperimentId="simulation_experiment_ac_decade_sweep"
      acSweepView="phase"
      hideControls
      hideGrid
      height={300}
    />,
  )
  expect(html).toMatch(/Phase versus Frequency/)
  expect(html).not.toMatch(
    /<select|<aside|<header|<footer|Export CSV|Display settings|Compare/,
  )
  expect([...html.matchAll(/<svg /g)].length).toBe(1)
  expect(html).toMatch(/height:300px/)
})

test("a host can select an eye without displaying result controls", () => {
  const html = renderToStaticMarkup(
    <SimulationChartsViewer
      circuitJson={channelCircuit}
      eyeDiagramId="receiver-eye"
      hideControls
    />,
  )
  expect(html).toMatch(/42 eye windows/)
  expect(html).not.toMatch(/<select/)
  expect(
    [...html.matchAll(/data-series-id="receiver-recording"/g)].length,
  ).toBe(42)
})

test("multiple server-rendered viewers have unique clipping identifiers", () => {
  const html = renderToStaticMarkup(
    <>
      <SimulationChartsViewer circuitJson={mixedTransientCircuit} />
      <SimulationChartsViewer circuitJson={mixedTransientCircuit} />
    </>,
  )
  const ids = [...html.matchAll(/<clipPath id="([^"]+)"/g)].map(
    (match) => match[1],
  )
  expect(ids.length).toBe(4)
  expect(new Set(ids).size).toBe(4)
})
