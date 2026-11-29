'use client'

import { useEffect, useRef, type ReactNode } from 'react'

/**
 * The works strip scrolls sideways inside a page that doesn't scroll at all,
 * so a mouse wheel (vertical only) had nothing to move and the works past
 * the edge were out of reach without a trackpad. Vertical wheel movement is
 * turned into horizontal scroll here. Trackpad side-swipes and touch are
 * untouched.
 */
export default function WorksStrip({
  className,
  children,
}: {
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return // already sideways
      const max = el.scrollWidth - el.clientWidth
      if (max <= 0) return // everything fits, nothing to scroll
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  return (
    <ul ref={ref} className={className}>
      {children}
    </ul>
  )
}
