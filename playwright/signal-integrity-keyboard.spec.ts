import AxeBuilder from "@axe-core/playwright"
import { expect, test } from "@playwright/test"
import { openSignalIntegrityViewer } from "./support/open-signal-integrity-viewer"

test("tabs and existing sample inspection remain keyboard accessible", async ({
  page,
}) => {
  await openSignalIntegrityViewer({ page, fixtureName: "Cross-section" })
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
