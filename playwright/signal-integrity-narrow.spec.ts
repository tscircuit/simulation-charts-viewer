import { expect, test } from "@playwright/test"
import { openSignalIntegrityViewer } from "./support/open-signal-integrity-viewer"

test("narrow cross-sections keep dimensions and parameters reachable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1050 })
  await openSignalIntegrityViewer({ page, fixtureName: "Narrow cross-section" })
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
