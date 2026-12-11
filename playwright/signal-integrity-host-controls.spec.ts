import { expect, test } from "@playwright/test"
import { openSignalIntegrityViewer } from "./support/open-signal-integrity-viewer"

test("host selection, callbacks and percentage heights stay in sync", async ({
  page,
}) => {
  await openSignalIntegrityViewer({
    page,
    fixtureName: "Host-controlled selection",
  })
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
