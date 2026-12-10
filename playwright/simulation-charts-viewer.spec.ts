import { readFile } from "node:fs/promises"
import AxeBuilder from "@axe-core/playwright"
import { type Page, expect, test } from "@playwright/test"
import {
  dcOperatingPointCircuitJson,
  mixedTransientCircuit,
} from "../examples/data/circuit-to-svg"
import { upstreamCases } from "../tests/fixtures/upstream-circuits"

const transient = "examples/transient/voltage-and-current.fixture.tsx"

async function openFixture(page: Page, path = transient) {
  const query = new URLSearchParams({ fixture: JSON.stringify({ path }) })
  await page.goto(`/?${query}`)
  const fixture = page.frameLocator("iframe")
  // A fresh checkout can still be compiling Vite modules after Cosmos serves HTML.
  await expect(fixture.locator(".simv").first()).toBeVisible({
    timeout: 15_000,
  })
  return fixture
}

// Use Cosmos's renderer URL for viewport and accessibility checks.
async function openRenderer(page: Page, path = transient) {
  await openFixture(page, path)
  const url = new URL(
    (await page.locator("iframe").getAttribute("src"))!,
    page.url(),
  )
  url.searchParams.set("fixtureId", JSON.stringify({ path }))
  url.searchParams.set("locked", "true")
  await page.goto(url.toString())
  await expect(page.locator(".simv")).toBeVisible({ timeout: 15_000 })
}

test("Cosmos discovers and renders every upstream example", async ({
  page,
}) => {
  test.setTimeout(90_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  for (const fixture of upstreamCases) {
    const renderer = await openFixture(page, fixture.path)
    await expect(renderer.locator(".simv [role=alert]")).toHaveCount(0)
    if (["bias", "parameter-bias"].includes(fixture.id))
      await expect(
        renderer.getByRole("table", { name: "DC operating points" }),
      ).toBeVisible()
    else await expect(renderer.locator(".simv-plot").first()).toBeVisible()
  }
  expect(errors).toEqual([])
})

test("the component contains only plots and trace labels", async ({ page }) => {
  const fixture = await openFixture(page)
  const viewer = fixture.locator(".simv")
  await expect(viewer.getByRole("img")).toHaveCount(2)
  await expect(viewer.locator("svg")).toHaveCount(2)
  await expect(
    viewer.locator("header, footer, aside, nav, img, select"),
  ).toHaveCount(0)
  await expect(viewer.getByRole("button")).toHaveCount(2)
  expect(
    await viewer.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        border: style.borderWidth,
        radius: style.borderRadius,
        background: style.backgroundColor,
      }
    }),
  ).toEqual({ border: "0px", radius: "0px", background: "rgb(255, 255, 255)" })
  expect(
    await viewer
      .locator(".simv-plot svg > rect")
      .first()
      .evaluate((element) => getComputedStyle(element).fill),
  ).toBe("rgb(255, 255, 255)")
})

test("sample inspection is linked, exact, keyboard accessible and releasable", async ({
  page,
}) => {
  const fixture = await openFixture(page)
  await fixture
    .getByRole("group", { name: /^Voltage sample inspector/ })
    .focus()
  await page.keyboard.press("Home")
  await expect(
    fixture.getByRole("button", { name: "Toggle V(VOUT)", exact: true }),
  ).toContainText("0 V")
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
  await page.keyboard.press("End")
  await expect(
    fixture.getByLabel("Voltage sample coordinate", { exact: true }),
  ).toContainText("4 ms")
  await page.keyboard.press("ArrowLeft")
  await expect(
    fixture.getByLabel("Voltage sample coordinate", { exact: true }),
  ).toContainText("3 ms")
  await page.keyboard.press("Escape")
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(0)
  await expect(
    fixture.getByRole("button", { name: "Unpin", exact: true }),
  ).toHaveCount(0)
  await page.keyboard.press("Home")
  await fixture
    .getByRole("button", { name: "Unpin", exact: true })
    .press("Enter")
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(0)
  await expect(
    fixture.getByRole("group", { name: /^Voltage sample inspector/ }),
  ).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(
    fixture.getByLabel("Voltage sample coordinate", { exact: true }),
  ).toHaveText("1 ms")
})

test("trace toggles keep scales stable and stay reachable when hidden", async ({
  page,
}) => {
  const fixture = await openFixture(page)
  const path = fixture.locator('path[data-series-id="voltage-graph-vout"]')
  const original = await path.getAttribute("d")
  const current = fixture.getByRole("button", {
    name: "Toggle I(LOAD_CURRENT)",
    exact: true,
  })
  await current.click()
  await expect(path).toHaveAttribute("d", original!)
  await current.click()
  const voltage = fixture.getByRole("button", {
    name: "Toggle V(VOUT)",
    exact: true,
  })
  await voltage.click()
  await expect(fixture.getByRole("status")).toContainText("All traces hidden")
  await voltage.focus()
  await page.keyboard.press("Enter")
  await expect(path).toHaveAttribute("d", original!)
})

test("one click moves a pinned sample and Unpin releases all linked plots", async ({
  page,
}) => {
  const fixture = await openFixture(page)
  const chart = fixture.getByRole("img", { name: "Voltage versus Time" })
  const current = fixture.getByRole("img", { name: "Current versus Time" })
  const bounds = (await chart.boundingBox())!
  const coordinate = fixture.getByLabel("Voltage sample coordinate", {
    exact: true,
  })
  const unpin = fixture.getByRole("button", { name: "Unpin", exact: true })
  await chart.hover({ position: { x: 60, y: 75 } })
  await expect(coordinate).toHaveText("0 s")
  await expect(unpin).toHaveCount(0)
  await chart.click({ position: { x: 60, y: 75 } })
  await expect(coordinate).toHaveText("0 s")
  await current.click({ position: { x: bounds.width * 0.5, y: 75 } })
  await expect(coordinate).toHaveText("2 ms")
  await chart.click({ position: { x: bounds.width * 0.75, y: 75 } })
  await expect(coordinate).toHaveText("3 ms")
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
  await expect(fixture.locator(".simv").getByRole("button")).toHaveCount(3)
  await expect(unpin).toHaveCount(1)
  await page.mouse.move(1, 1)
  await expect(coordinate).toHaveText("3 ms")
  await current.click({ position: { x: bounds.width * 0.75, y: 75 } })
  await expect(coordinate).toHaveText("3 ms")
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
  await unpin.click()
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(0)
  await expect(unpin).toHaveCount(0)
  await expect(
    fixture.getByLabel("Voltage sample coordinate", { exact: true }),
  ).toHaveCount(0)
  await page.mouse.move(bounds.x + bounds.width * 0.75, bounds.y + 75)
  await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
  await chart.click({ position: { x: bounds.width * 0.75, y: 75 } })
  const repinnedValue = await fixture
    .getByLabel("Voltage sample coordinate", { exact: true })
    .textContent()
  await page.mouse.move(1, 1)
  await expect(
    fixture.getByLabel("Voltage sample coordinate", { exact: true }),
  ).toHaveText(repinnedValue!)
})

test.describe("touch sample inspection", () => {
  test.use({ hasTouch: true })

  test("one tap moves a pinned sample, including zero, and Unpin releases it", async ({
    page,
  }) => {
    const fixture = await openFixture(page)
    const voltage = fixture.getByRole("img", { name: "Voltage versus Time" })
    const current = fixture.getByRole("img", { name: "Current versus Time" })
    const bounds = (await voltage.boundingBox())!
    const coordinate = fixture.getByLabel("Voltage sample coordinate", {
      exact: true,
    })
    await voltage.tap({ position: { x: 60, y: 75 } })
    await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
    await expect(coordinate).toHaveText("0 s")
    await current.tap({ position: { x: bounds.width * 0.5, y: 75 } })
    await expect(coordinate).toHaveText("2 ms")
    await voltage.tap({ position: { x: bounds.width * 0.75, y: 75 } })
    await expect(coordinate).toHaveText("3 ms")
    await current.tap({ position: { x: 60, y: 75 } })
    await expect(coordinate).toHaveText("0 s")
    await voltage.tap({ position: { x: 60, y: 75 } })
    await expect(coordinate).toHaveText("0 s")
    await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
    const unpin = fixture.getByRole("button", { name: "Unpin", exact: true })
    await expect(unpin).toHaveCount(1)
    await unpin.tap()
    await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(0)
    await expect(
      fixture.getByLabel("Voltage sample coordinate", { exact: true }),
    ).toHaveCount(0)
    await voltage.tap({ position: { x: 60, y: 75 } })
    await expect(fixture.locator('[data-cursor="sample"]')).toHaveCount(2)
    await expect(fixture.locator(".simv").getByRole("button")).toHaveCount(3)
  })
})

test("wheel and drag leave geometry and scales fixed", async ({ page }) => {
  const fixture = await openFixture(page)
  const chart = fixture.getByRole("img", { name: "Voltage versus Time" })
  const box = await chart.getAttribute("viewBox")
  const path = fixture.locator('path[data-series-id="voltage-graph-vout"]')
  const original = await path.getAttribute("d")
  const bounds = (await chart.boundingBox())!
  await page.mouse.move(bounds.x + 120, bounds.y + 80)
  await page.mouse.wheel(0, -200)
  await page.mouse.down()
  await page.mouse.move(bounds.x + 230, bounds.y + 90)
  await page.mouse.up()
  await expect(chart).toHaveAttribute("viewBox", box!)
  await expect(path).toHaveAttribute("d", original!)
})

test("selectors appear only for multiple simulations or results", async ({
  page,
}) => {
  const single = await openFixture(page, "examples/ac/decade.fixture.tsx")
  await expect(single.locator(".simv select")).toHaveCount(0)
  const fixture = await openFixture(
    page,
    "examples/interaction/multiple-simulations.fixture.tsx",
  )
  await fixture
    .getByLabel("Simulation", { exact: true })
    .selectOption("simulation_experiment_ac_decade_sweep")
  await expect(fixture.locator(".simv select")).toHaveCount(1)
  await expect(
    fixture.getByRole("img", { name: "Voltage versus Frequency" }),
  ).toBeVisible()
  await expect(
    fixture.getByRole("img", { name: "Phase versus Frequency" }),
  ).toHaveCount(0)
  await fixture
    .getByRole("group", { name: /^Voltage sample inspector/ })
    .focus()
  await page.keyboard.press("End")
  await expect(
    fixture.getByLabel("Voltage sample coordinate", { exact: true }),
  ).toContainText("1 MHz")
  await fixture
    .getByLabel("Simulation", { exact: true })
    .selectOption("simulation_experiment_dc_operating_point")
  await expect(
    fixture.getByRole("table", { name: "DC operating points" }),
  ).toContainText("1.2 A")
  await expect(fixture.locator(".simv svg")).toHaveCount(0)
})

test("scope labels retain metadata and readouts use physical units", async ({
  page,
}) => {
  const fixture = await openFixture(
    page,
    "examples/scope/probe-display.fixture.tsx",
  )
  await expect(
    fixture.getByRole("button", { name: "Toggle VO", exact: true }),
  ).toHaveAttribute("title", /50 mV\/div/)
  await fixture
    .getByRole("group", { name: /^Oscilloscope sample inspector/ })
    .focus()
  await page.keyboard.press("Home")
  await expect(
    fixture.getByRole("button", { name: "Toggle VO", exact: true }),
  ).toContainText("3.25 V")
})

test("eye results retain separate windows and original sample metadata", async ({
  page,
}) => {
  const fixture = await openFixture(
    page,
    "examples/channel/receiver-eye.fixture.tsx",
  )
  await expect(
    fixture.locator('path[data-series-id="receiver-recording"]'),
  ).toHaveCount(42)
  await expect(
    fixture.getByRole("button", { name: /Toggle DQ0/ }),
  ).toHaveAttribute("title", /2,001 samples · 42 eye windows/)
  await expect(fixture.locator(".simv [data-cursor]")).toHaveCount(0)
})

test("CSV stays a host action and exports all 200,001 raw samples", async ({
  page,
}) => {
  const fixture = await openFixture(
    page,
    "examples/interaction/csv-export.fixture.tsx",
  )
  await expect(
    fixture.locator(".simv").getByRole("button", { name: /Export/ }),
  ).toHaveCount(0)
  await expect(
    fixture.getByRole("button", { name: "Toggle VOUT", exact: true }),
  ).toHaveAttribute("title", /200,001 samples/)
  const d = await fixture
    .locator('path[data-series-id="vout"]')
    .getAttribute("d")
  expect(d).not.toMatch(/NaN|Infinity/)
  expect(d!.split("L").length).toBeLessThan(5000)
  const downloading = page.waitForEvent("download")
  await fixture
    .getByRole("button", { name: "Export raw samples", exact: true })
    .click()
  const csv = await readFile((await (await downloading).path())!, "utf8")
  expect(csv.trimEnd().split("\r\n")).toHaveLength(200002)
})

for (const width of [320, 390, 768]) {
  test(`fits a ${width}px host with readable, non-overlapping axes`, async ({
    page,
  }) => {
    await openRenderer(page, "examples/ac/decade.fixture.tsx")
    await page.setViewportSize({ width, height: 800 })
    const chart = page.getByRole("img", { name: "Voltage versus Frequency" })
    await expect
      .poll(async () =>
        Number((await chart.getAttribute("viewBox"))!.split(" ")[2]),
      )
      .toBeLessThan(width)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    expect(
      await chart
        .locator("text")
        .first()
        .evaluate((element) => parseFloat(getComputedStyle(element).fontSize)),
    ).toBeGreaterThanOrEqual(11)
    const ticks = await chart
      .locator('[data-axis="x"]')
      .evaluateAll((elements) =>
        elements.map((element) => {
          const box = element.getBoundingClientRect()
          return { left: box.left, right: box.right }
        }),
      )
    for (let i = 1; i < ticks.length; i++)
      expect(ticks[i]!.left).toBeGreaterThan(ticks[i - 1]!.right)
  })
}

test("embedded viewers keep independent state and sizing", async ({ page }) => {
  const fixture = await openFixture(
    page,
    "examples/interaction/embedded-viewers.fixture.tsx",
  )
  const viewers = fixture.locator(".simv")
  await expect(viewers).toHaveCount(2)
  await expect(viewers.nth(1).getByRole("combobox")).toHaveCount(0)
  await viewers
    .nth(0)
    .getByRole("button", { name: "Toggle V(VOUT)", exact: true })
    .click()
  await expect(
    viewers.nth(0).locator('path[data-series-id="voltage-graph-vout"]'),
  ).toHaveCount(0)
  await expect(viewers.nth(1).locator("path[data-series-id]")).toHaveCount(2)
  const chart = viewers.nth(1).locator(".simv-plot svg").first()
  const original = await chart.getAttribute("viewBox")
  await viewers.nth(1).evaluate((element) => {
    ;(element as HTMLElement).style.width = "220px"
  })
  await expect.poll(() => chart.getAttribute("viewBox")).not.toBe(original)
})

test("host-controlled selection updates without internal selectors", async ({
  page,
}) => {
  const fixture = await openFixture(
    page,
    "examples/interaction/controlled-selection.fixture.tsx",
  )
  await expect(fixture.locator(".simv select")).toHaveCount(0)
  await fixture
    .getByLabel("Host simulation", { exact: true })
    .selectOption("simulation_experiment_ac_decade_sweep")
  await fixture
    .getByLabel("Host AC view", { exact: true })
    .selectOption("phase")
  await expect(
    fixture.getByRole("img", { name: "Phase versus Frequency" }),
  ).toBeVisible()
  await expect(fixture.locator(".simv svg")).toHaveCount(1)
  await fixture
    .getByLabel("Host simulation", { exact: true })
    .selectOption("simulation_experiment_dc_operating_point")
  await expect(
    fixture.getByRole("table", { name: "DC operating points" }),
  ).toBeVisible()
})

test("empty and malformed states remain distinct", async ({ page }) => {
  let fixture = await openFixture(
    page,
    "examples/states/invalid-recording.fixture.tsx",
  )
  await expect(fixture.getByRole("alert")).toContainText("coordinates")
  fixture = await openFixture(page, "examples/states/empty.fixture.tsx")
  await expect(fixture.getByRole("status")).toContainText("No simulation found")
})

test("host file input replaces results and recovers from invalid documents", async ({
  page,
}) => {
  const fixture = await openFixture(
    page,
    "examples/interaction/file-input.fixture.tsx",
  )
  const upload = fixture.getByLabel("Open Circuit JSON", { exact: true })
  await upload.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  })
  await expect(fixture.getByRole("alert")).toContainText(
    "Expected a Circuit JSON array",
  )
  for (const [name, circuit] of [
    ["transient", mixedTransientCircuit],
    ["bias", dcOperatingPointCircuitJson],
  ] as const)
    await upload.setInputFiles({
      name: `${name}.json`,
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(circuit)),
    })
  await expect(
    fixture.getByRole("table", { name: "DC operating points" }),
  ).toBeVisible()
  await expect(fixture.getByRole("alert")).toHaveCount(0)
})

test("the component passes automated WCAG AA checks", async ({ page }) => {
  await openRenderer(page)
  await page.getByRole("group", { name: /^Voltage sample inspector/ }).focus()
  await page.keyboard.press("Home")
  const results = await new AxeBuilder({ page })
    .include(".simv")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze()
  expect(results.violations).toEqual([])
})
