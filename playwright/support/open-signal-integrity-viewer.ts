import { type Page, expect } from "@playwright/test"

const path = "examples/signal-integrity/parallel-bus.fixture.tsx"

export async function openSignalIntegrityViewer({
  page,
  fixtureName = "Board and waveforms",
}: {
  page: Page
  fixtureName?: string
}): Promise<void> {
  const fixture = JSON.stringify({ path, name: fixtureName })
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
