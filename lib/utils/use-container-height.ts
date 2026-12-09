import { type RefObject, useEffect, useState } from "react"

/** Follow the host's actual height, including percentage sizing and resizes. */
export function useContainerHeight({
  containerRef,
  initialHeight,
}: {
  containerRef: RefObject<HTMLDivElement | null>
  initialHeight: number
}): number {
  const [height, setHeight] = useState(initialHeight)
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    setHeight(container.clientHeight)
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setHeight(entry.contentRect.height)
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [containerRef])
  return height
}
