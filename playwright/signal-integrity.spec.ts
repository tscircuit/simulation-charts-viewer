import AxeBuilder from "@axe-core/playwright"
import { type Page, expect, test } from "@playwright/test"

const path = "examples/signal-integrity/parallel-bus.fixture.tsx"

async function openInspector(page: Page, name = "Board and waveforms") {
  const fixture = JSON.stringify({ path, name })
  await page.goto(`/?fixture=${encodeURIComponent(fixture)}`)
  await expect(page.frameLocator("iframe").locator(".simv-si")).toBeVisible({
    timeout: 45_000,
  })
  const renderer = new URL(
    (await page.locator("iframe").getAttribute("src"))!,
    page.url(),
  )
  renderer.searchParams.set("fixtureId", fixture)
  renderer.searchParams.set("locked", "true")
  await page.goto(renderer.toString())
  await expect(page.locator(".simv-si")).toBeVisible({ timeout: 30_000 })
}

test("real board, section and plots follow the selected channel", async ({
  page,
}) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await openInspector(page)
  await expect(page.locator("canvas").first()).toBeVisible()
  await expect(page.getByText("WebGPU rendering failed")).toHaveCount(0)
  await expect(
    page.getByRole("button", { name: "Toggle DQ0 · driver", exact: true }),
  ).toBeVisible()
  await page.getByRole("tab", { name: "Cross-section", exact: true }).click()
  const properties = page.getByRole("table", {
    name: "Selected section properties",
  })
  await expect(properties).toContainText("4.8 mm")
  await expect(properties).toContainText("53.09 Ω")
  await page.getByRole("combobox", { name: "Route section" }).selectOption({
    label: "2 · top",
  })
  await expect(properties).toContainText("7.2 mm")
  await page.getByRole("button", { name: /^DQ1 TX.DQ1/ }).click()
  await expect(properties).toContainText("4.8 mm")
  await expect(
    page.getByRole("button", { name: "Toggle DQ1 · driver" }),
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Toggle DQ0 · driver" }),
  ).toHaveCount(0)
  await page.getByRole("tab", { name: "Eye", exact: true }).click()
  const eyeSelector = page.getByRole("combobox", { name: "Eye diagram" })
  const earlyWindows = await page.locator("path[data-series-id]").count()
  await eyeSelector.selectOption({ label: "Late receiver eye" })
  expect(await page.locator("path[data-series-id]").count()).toBeLessThan(
    earlyWindows,
  )
  await eyeSelector.selectOption({ label: "Receiver eye" })
  await expect(
    page.getByRole("button", { name: "Toggle DQ1 · driver" }),
  ).toHaveCount(0)
  await expect(
    page.getByRole("img", {
      name: "Voltage versus Time within two unit intervals",
    }),
  ).toBeVisible()
  expect(await page.locator("path[data-series-id]").count()).toBeGreaterThan(4)
  await page.getByRole("tab", { name: "Waveform", exact: true }).click()
  await expect(
    page.getByRole("button", { name: "Toggle DQ1 · driver" }),
  ).toBeVisible()
  expect(errors).toEqual([])
})

test("host selection, callbacks and percentage heights stay in sync", async ({
  page,
}) => {
  await openInspector(page, "Host-controlled selection")
  const viewer = page.locator(".simv-si")
  const properties = page.getByRole("table", {
    name: "Selected section properties",
  })
  const channels = page.getByRole("group", { name: "Channels", exact: true })
  await expect(viewer).toHaveCSS("height", "640px")
  await page.getByRole("button", { name: "Resize host", exact: true }).click()
  await expect(viewer).toHaveCSS("height", "420px")
  const sectionPanel = page.locator(".simv-si-section")
  await expect(
    properties.getByRole("row", { name: "Layer top", exact: true }),
  ).toBeInViewport()
  await properties
    .getByRole("row", { name: /Low-loss delay/ })
    .scrollIntoViewIfNeeded()
  await expect(
    properties.getByRole("row", { name: /Low-loss delay/ }),
  ).toBeInViewport()
  await sectionPanel.evaluate((element) => {
    element.scrollTop = 0
  })
  await expect(
    properties.getByRole("row", { name: "Layer top", exact: true }),
  ).toBeInViewport()
  await expect
    .poll(() =>
      page
        .locator(".simv-si-chart")
        .evaluate((element) => element.clientHeight),
    )
    .toBeGreaterThanOrEqual(240)
  const initialGeometryHeight = (await page
    .locator(".simv-si-geometry")
    .boundingBox())!.height
  await page.getByRole("button", { name: "Select DQ1", exact: true }).click()
  await expect(channels.getByRole("button", { name: /^DQ1/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await expect(
    page.getByRole("button", { name: "Toggle DQ1 · driver", exact: true }),
  ).toBeVisible()
  await page
    .getByRole("button", { name: "Select second section", exact: true })
    .click()
  await expect(properties).toContainText("7.2 mm")
  await page
    .getByRole("combobox", { name: "Route section" })
    .selectOption({ label: "1 · top" })
  await expect(properties).toContainText("4.8 mm")
  await channels.getByRole("button", { name: /^DQ0/ }).click()
  await expect(
    page.getByRole("button", { name: "Toggle DQ0 · driver", exact: true }),
  ).toBeVisible()
  await page.getByRole("button", { name: "Resize host", exact: true }).click()
  await expect(viewer).toHaveCSS("height", "640px")
  await expect
    .poll(() =>
      page
        .locator(".simv-plot svg text")
        .last()
        .evaluate((element) => element.getBoundingClientRect().height),
    )
    .toBeGreaterThanOrEqual(10)
  await expect
    .poll(
      async () =>
        (await page.locator(".simv-si-geometry").boundingBox())!.height,
    )
    .toBeGreaterThan(initialGeometryHeight + 150)
  await expect
    .poll(() =>
      page
        .locator(".simv-si-chart")
        .evaluate((element) => element.clientHeight),
    )
    .toBeGreaterThanOrEqual(240)
  await page.getByRole("tab", { name: "Board", exact: true }).click()
  const board = page.locator(".simv-si-board")
  await expect(board.locator("canvas").first()).toBeVisible()
  await page.getByRole("button", { name: "Resize host", exact: true }).click()
  await expect
    .poll(
      async () =>
        (await page.locator(".simv-si-geometry").boundingBox())!.height,
    )
    .toBeLessThan(160)
  await expect
    .poll(
      async () =>
        (await board.locator("canvas").first().boundingBox())!.height -
        (await board.boundingBox())!.height,
    )
    .toBeLessThanOrEqual(0)
})

test("tabs and existing sample inspection remain keyboard accessible", async ({
  page,
}) => {
  await openInspector(page, "Cross-section")
  await page.getByRole("tab", { name: "Waveform", exact: true }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(
    page.getByRole("tab", { name: "Eye", exact: true }),
  ).toBeFocused()
  await expect(
    page.getByRole("tab", { name: "Eye", exact: true }),
  ).toHaveAttribute("aria-selected", "true")
  await page.keyboard.press("Home")
  await expect(
    page.getByRole("tab", { name: "Waveform", exact: true }),
  ).toBeFocused()
  const inspector = page.getByRole("group", {
    name: /^Voltage sample inspector/,
  })
  await inspector.focus()
  await page.keyboard.press("Home")
  await expect(page.locator('[data-cursor="sample"]')).toHaveCount(1)
  await expect(
    page.getByRole("button", { name: "Unpin", exact: true }),
  ).toBeVisible()
  await page.getByRole("button", { name: /^DQ1 TX.DQ1/ }).click()
  await expect(page.locator('[data-cursor="sample"]')).toHaveCount(0)
  expect(
    (await new AxeBuilder({ page }).include(".simv-si").analyze()).violations,
  ).toEqual([])
})

test("narrow cross-sections keep dimensions and parameters reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1050 })
  await openInspector(page, "Narrow cross-section")
  await expect(
    page.getByRole("img", { name: "Extracted cross-section" }),
  ).toBeVisible()
  expect(
    await page
      .locator("svg text")
      .filter({ hasText: "Width 150 µm" })
      .evaluate((element) => element.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(10)
  await page
    .getByRole("row", { name: /Low-loss delay/ })
    .scrollIntoViewIfNeeded()
  await expect(page.getByRole("row", { name: /Low-loss delay/ })).toBeVisible()
  expect(
    await page
      .locator(".simv-si")
      .evaluate((element) => element.scrollWidth <= element.clientWidth),
  ).toBe(true)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true)
  // An embedded viewer must respond to its container, even on a wide page.
  await page.setViewportSize({ width: 320, height: 1050 })
  expect(
    await page
      .locator(".simv-si-section")
      .evaluate((element) => element.scrollWidth <= element.clientWidth),
  ).toBe(true)
  await page.setViewportSize({ width: 1280, height: 1050 })
  await expect(page.locator(".simv-si-section")).toHaveCSS(
    "flex-direction",
    "column",
  )
  expect(
    await page
      .locator(".simv-si-section")
      .evaluate((element) => element.scrollWidth <= element.clientWidth),
  ).toBe(true)
})
