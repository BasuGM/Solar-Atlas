'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

const links = [
  { path: '/growth/', label: 'Growth' },
  { path: '/cost/', label: 'Cost' },
  { path: '/studio/', label: 'Studio' },
  { path: '/technology/', label: 'Technology' },
  { path: '/india/', label: 'India' },
  { path: '/data/', label: 'Data' },
]

export function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/" className="brand" aria-label="SolarAtlas home" onClick={onNavigate} prefetch={false}>
      <svg aria-hidden viewBox="0 0 28 28" width="24" height="24">
        <circle cx="14" cy="14" r="12" fill="var(--accent)" />
        <circle cx="14" cy="14" r="8" fill="none" stroke="#040404" />
        <path d="M6 14h16m-14-4h12m-12 8h12m-6-12c-5 6-5 10 0 16 5-6 5-10 0-16z" fill="none" stroke="#040404" strokeWidth=".9" />
      </svg>
      <span>Solar<span className="brand-atlas">Atlas</span></span>
    </Link>
  )
}

export function Navigation() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    function onPointer(event: PointerEvent) {
      if (!header.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <header className="site-header" ref={header}>
      <Brand onNavigate={close} />
      <button ref={trigger} onClick={() => setOpen(!open)} className="menu-toggle" type="button" aria-expanded={open}
        aria-controls="primary-nav">
        {open ? <X size={17} aria-hidden /> : <Menu size={17} aria-hidden />}
        <span>{open ? 'Close' : 'Menu'}</span>
      </button>
      <nav id="primary-nav" className={open ? 'primary-nav nav-open' : 'primary-nav'} aria-label="Primary">
        {links.map(link => (
          <Link key={link.path} href={link.path} prefetch={false} onClick={close}
            aria-current={pathname.replace(/\/$/, '') === link.path.slice(0, -1) ? 'page' : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
