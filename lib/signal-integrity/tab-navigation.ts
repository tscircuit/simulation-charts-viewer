import type { KeyboardEvent } from "react"

/** Keep the selected tab reachable with the standard arrow, Home and End keys. */
export function navigateTabs(event: KeyboardEvent<HTMLDivElement>): void {
  const tabs = [
    ...event.currentTarget.querySelectorAll<HTMLButtonElement>(
      '[role="tab"]:not(:disabled)',
    ),
  ]
  const index = tabs.findIndex((tab) => tab === event.target)
  if (index < 0) return
  let next = index
  if (event.key === "ArrowRight") next = (index + 1) % tabs.length
  else if (event.key === "ArrowLeft")
    next = (index + tabs.length - 1) % tabs.length
  else if (event.key === "Home") next = 0
  else if (event.key === "End") next = tabs.length - 1
  else return
  event.preventDefault()
  tabs[next]!.click()
  tabs[next]!.focus()
}
