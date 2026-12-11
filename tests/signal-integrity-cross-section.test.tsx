import { expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { loadSignalIntegrityFixture } from "../examples/data/signal-integrity-fixture"
import { SignalIntegrityViewer } from "../lib/signal-integrity"

test("cross-section inspection renders supplied geometry and engineering units", async () => {
  const fixture = await loadSignalIntegrityFixture()
  const markup = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={fixture.circuitJson}
      sections={fixture.sections}
      initialGeometryView="cross_section"
    />,
  )
  expect(markup).toContain('aria-label="Extracted cross-section"')
  expect(markup).toContain("Width 150 µm")
  expect(markup).toContain("Reference · inner1")
  expect(markup).toContain("38.1 Ω/m")
  expect(markup).toContain("310 nH/m")
  expect(markup).toContain("110 pF/m")
  expect(markup).toContain("53.09 Ω")
  expect(markup).toContain("TX.DQ0")
  expect(markup).not.toContain("DQ1 · receiver")
  const withoutParameters = fixture.sections.map(
    ({ rlgc, ...section }) => section,
  )
  const geometryOnly = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={fixture.circuitJson}
      sections={withoutParameters}
      initialGeometryView="cross_section"
    />,
  )
  expect(geometryOnly).not.toContain("Low-loss impedance")
  expect(geometryOnly).not.toContain("Resistance")
})
