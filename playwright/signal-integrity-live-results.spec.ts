import { expect, test } from "@playwright/test"
import { openSignalIntegrityViewer } from "./support/open-signal-integrity-viewer"

test("channels, sections and recordings update without replacing their arrays", async ({
  page,
}) => {
  await openSignalIntegrityViewer({ page, fixtureName: "Live results" })
  await expect(
    page.getByText("No PCB channel simulations found."),
  ).toBeVisible()
  await page.getByRole("button", { name: "Load channel", exact: true }).click()
  await expect(
    page.getByText("No recorded results", { exact: true }),
  ).toBeVisible()
  await expect(
    page.getByRole("combobox", { name: "Route section" }),
  ).toHaveCount(0)

  await page
    .getByRole("button", { name: "Load recordings", exact: true })
    .click()
  await expect(
    page.getByRole("combobox", { name: "Route section" }),
  ).toBeVisible()
  await expect(
    page.getByRole("combobox", { name: "Route section" }).getByRole("option"),
  ).toHaveCount(2)
  const inspector = page.getByRole("group", {
    name: /^Voltage sample inspector/,
  })
  await inspector.focus()
  await page.keyboard.press("End")
  await expect(page.getByText("3.3 V", { exact: true })).toBeVisible()

  await page
    .getByRole("button", { name: "Update recordings", exact: true })
    .click()
  await expect(page.getByText("1.65 V", { exact: true })).toBeVisible()
})
