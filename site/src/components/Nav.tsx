'use client'

import { useState, useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import styles from './Nav.module.css'
import LogoSolid from './icons/LogoSolid'
import { isOverDark } from '@/lib/nav-tone'

const navLinks = [
  { label: 'Studio',  href: '/studio'  },
  { label: 'Objects', href: '/objects' },
  { label: 'Art',     href: '/art'     },
  { label: 'Image',   href: '/image'   },
  // Store is out of the MVP (11/28). The route still exists; add it back
  // here when the shop is ready.
]


export default function Nav() {
  const [open, setOpen] = useState(false)
  // Light text per part of the nav, decided by what sits under that part.
  const [logoLight, setLogoLight] = useState(false)
  const [linksLight, setLinksLight] = useState(false)
  const [menuLight, setMenuLight] = useState(false)
  const logoRef = useRef<HTMLAnchorElement>(null)
  const linksRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLButtonElement>(null)
  const pathname = usePathname()

  // Prevent body scroll when overlay is open
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Close overlay on Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  // Close overlay when route changes
  useEffect(() => { setOpen(false) }, [pathname])

  // Each part of the nav (logo, links, menu button) is dark over a light
  // background and light over a dark photo, one verdict per photo
  // (lib/nav-tone.ts). Re-checked on scroll and resize, on every
  // page and breakpoint, with nothing for pages to mark up.
  useEffect(() => {
    let frame = 0
    const update = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const ignore = [logoRef.current?.closest('header'), document.querySelector('[role="dialog"]')]
          .filter((e): e is Element => !!e)
        setLogoLight(prev => isOverDark(logoRef.current, prev, ignore, update))
        setLinksLight(prev => isOverDark(linksRef.current, prev, ignore, update))
        setMenuLight(prev => isOverDark(menuRef.current, prev, ignore, update))
      })
    }
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    // Once more after the new page has laid out.
    const settle = setTimeout(update, 300)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(settle)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [pathname])

  const navClass = [
    styles.nav,
    logoLight  && !open ? styles.logoLight  : '',
    linksLight && !open ? styles.linksLight : '',
    menuLight  && !open ? styles.menuLight  : '',
    open                ? styles.navOpen    : '',
  ].filter(Boolean).join(' ')

  return (
    <>
      <header className={navClass}>
        <div className={styles.inner}>
          <Link href="/" ref={logoRef} className={styles.wordmark} aria-label="Andrew Whited">
            <LogoSolid className={styles.navLogo} />
          </Link>

          <div className={styles.navContent}>
            {/* Desktop */}
            <nav ref={linksRef} className={styles.links}>
              {navLinks.map(({ label, href }) => (
                <Link key={href} href={href}>{label}</Link>
              ))}
            </nav>

            {/* Mobile */}
            <button
              type="button"
              ref={menuRef}
              className={styles.menuBtn}
              onClick={() => setOpen(v => !v)}
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              aria-expanded={open}
            >
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-page overlay */}
      <div
        className={`${styles.overlay} ${open ? styles.overlayOpen : ''}`}
        aria-hidden={!open}
        role="dialog"
        aria-label="Site navigation"
      >
        <nav className={styles.overlayNav}>
          {navLinks.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              className={styles.overlayLink}
              tabIndex={open ? 0 : -1}
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </>
  )
}
