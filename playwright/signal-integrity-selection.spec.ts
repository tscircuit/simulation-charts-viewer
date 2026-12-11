import { expect, test } from "@playwright/test"
import { openSignalIntegrityViewer } from "./support/open-signal-integrity-viewer"

test("real board, section and plots follow the selected channel", async ({
  page,
}) => {
  test.setTimeout(60_000)
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await openSignalIntegrityViewer({ page })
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
