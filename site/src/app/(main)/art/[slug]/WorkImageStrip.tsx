'use client'

import { Children, useEffect, useRef, useState, type ReactNode } from 'react'

export default function WorkImageStrip({
  className,
  counterClassName,
  children,
}: {
  className?: string
  counterClassName?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const count = Children.count(children)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const resetScroll = () => {
      el.scrollLeft = 0
    }

    resetScroll()

    const imgs = Array.from(el.querySelectorAll('img'))
    imgs.forEach((img) => {
      if (!img.complete) img.addEventListener('load', resetScroll, { once: true })
    })

    // Which image is in view, for the phone counter. On desktop the strip
    // stacks vertically and never scrolls sideways, so this stays at 0.
    const onScroll = () => {
      if (el.clientWidth) setIndex(Math.round(el.scrollLeft / el.clientWidth))
    }
    el.addEventListener('scroll', onScroll, { passive: true })

    return () => {
      imgs.forEach((img) => img.removeEventListener('load', resetScroll))
      el.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <>
      <div ref={ref} className={className}>
        {children}
      </div>
      {count > 1 && (
        <p className={counterClassName} aria-hidden="true">
          {index + 1} / {count}
        </p>
      )}
    </>
  )
}
