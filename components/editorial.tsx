import { sitePath } from '@/lib/paths'
import Link from 'next/link'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import { sourceConfig } from '@/lib/sources'
import type { SourceId } from '@/lib/data'

export function Action({ href, children, tone = 'dark' }: {
  href: string; children: React.ReactNode; tone?: 'dark' | 'sun' | 'light' | 'outline' | 'inverse-outline'
}) {
  const Icon = href.startsWith('#') ? ArrowDownRight : ArrowUpRight
  const classes = `action action-${tone}`
  if (href.startsWith('#') || href.startsWith('/data/') && href.endsWith('.csv')) {
    return <a className={classes} href={href.startsWith('#') ? href : sitePath(href)}>{children}<Icon size={16} aria-hidden /></a>
  }
  return <Link className={classes} href={href} prefetch={false}>{children}<Icon size={16} aria-hidden /></Link>
}

export function PageIntro({ eyebrow, title, summary, children }: {
  eyebrow: string; title: string; summary: string; children?: React.ReactNode
}) {
  return (
    <header className="page-intro shell">
      <p className="eyebrow"><i />{eyebrow}</p>
      <h1>{title}</h1>
      <p className="lede">{summary}</p>
      {children}
    </header>
  )
}

export function SectionHead({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="section-head">
      {eyebrow && <p className="eyebrow"><i />{eyebrow}</p>}
      <h2>{title}</h2>
      {children && <p className="lede">{children}</p>}
    </div>
  )
}

export function SourceNote({ sources, children }: { sources: readonly SourceId[]; children?: React.ReactNode }) {
  return (
    <p className="source-note">
      {children && <span>{children} </span>}
      <span>Source{sources.length > 1 ? 's' : ''} · {sources.map((id, index) => (
        <span key={id}>{index > 0 && ' / '}
          <a href={sourceConfig[id].url} target="_blank" rel="noreferrer">{sourceConfig[id].publisher.split(' · ')[0]}</a>
        </span>
      ))}</span>
      {' · '}<Link href="/data/" prefetch={false}>Methodology</Link>
    </p>
  )
}

export function MetricReadout({ label, children, detail }: { label: string; children: React.ReactNode; detail?: React.ReactNode }) {
  return (
    <div className="metric-readout">
      <span className="mono readout-label">{label}</span>
      <strong>{children}</strong>
      {detail && <span className="readout-detail">{detail}</span>}
    </div>
  )
}
