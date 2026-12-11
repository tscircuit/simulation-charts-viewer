import { expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { loadSignalIntegrityFixture } from "../examples/data/signal-integrity-fixture"
import { SignalIntegrityViewer } from "../lib/signal-integrity"

test("controlled selection and missing sections do not display another channel's results", async () => {
  const fixture = await loadSignalIntegrityFixture()
  const section = fixture.sections[3]!
  const markup = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={fixture.circuitJson}
      sections={fixture.sections}
      channelId={section.channelId}
      sectionId={section.id}
      initialGeometryView="cross_section"
    />,
  )
  expect(markup).toContain("DQ1 · driver")
  expect(markup).not.toContain("DQ0 · driver")
  expect(markup).toContain("7.2 mm")
  expect(
    renderToStaticMarkup(
      <SignalIntegrityViewer
        circuitJson={fixture.circuitJson}
        sections={[]}
        initialGeometryView="cross_section"
      />,
    ),
  ).toContain("No extracted cross-sections")
  expect(
    renderToStaticMarkup(
      <SignalIntegrityViewer
        circuitJson={fixture.circuitJson}
        channelId="missing"
      />,
    ),
  ).toContain("Selected channel was not found")
  const empty = renderToStaticMarkup(
    <SignalIntegrityViewer
      circuitJson={[]}
      className="host-viewer"
      containerStyle={{ height: "100%" }}
    />,
  )
  expect(empty).toContain('class="simv-si host-viewer"')
  expect(empty).toContain("height:100%")
  expect(empty).toContain("color-scheme:light")
})
