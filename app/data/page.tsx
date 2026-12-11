import { sitePath } from '@/lib/paths'
import type { Metadata } from 'next'
import { Download, ExternalLink } from 'lucide-react'
import { PageIntro, SectionHead } from '@/components/editorial'
import type { Manifest } from '@/lib/data'
import snapshot from '@/public/data/manifest.json'

export const metadata: Metadata = { title: 'Data & Methodology' }

export default function DataPage() {
  const manifest = snapshot as Manifest
  return <>
    <PageIntro eyebrow="Data & methodology" title="Every number has a source"
      summary="See where the data came from, which years are covered, and how SolarAtlas turns source records into the series on each chart." />
    <div className="shell page-content data-page">
      <section aria-labelledby="downloads-title" className="download-grid">
        <div><h2 id="downloads-title">Download the snapshots</h2><p>Retrieved {manifest.retrieved}. These files contain the normalized values used in this edition.</p></div>
        <div className="download-links">
          <a className="download-link" href={sitePath('/data/solar-growth.csv')} download><span>Solar growth <small>CSV</small></span><Download size={18} aria-hidden /></a>
          <a className="download-link" href={sitePath('/data/solar-costs.csv')} download><span>Solar costs <small>CSV</small></span><Download size={18} aria-hidden /></a>
          <a className="download-link" href={sitePath('/data/india-state-solar.csv')} download><span>India state capacity <small>CSV</small></span><Download size={18} aria-hidden /></a>
          <a className="download-link" href={sitePath('/data/manifest.json')} download><span>Source manifest <small>JSON</small></span><Download size={18} aria-hidden /></a>
        </div>
      </section>
      <section className="source-directory" aria-label="Source directory">
        <SectionHead title="Source directory" />
        {manifest.sources.map(source => (
          <article className="source-entry" key={source.id}>
            <div className="source-title"><p className="eyebrow"><i />{source.coverage}</p>
              <h3>{source.name}</h3><p>{source.publisher}</p>
              <a href={source.url} target="_blank" rel="noreferrer" className="text-link">Source page <ExternalLink size={14} aria-hidden /></a>
            </div>
            <div className="source-detail">
              <p>{source.transformation}</p>
              <dl>
                <div><dt>Release</dt><dd>{source.released}</dd></div>
                <div><dt>Original units</dt><dd>{source.originalUnits}</dd></div>
                {source.currencyBasis && <div><dt>Currency basis</dt><dd>{source.currencyBasis}</dd></div>}
                <div><dt>Reuse</dt><dd><a href={source.licenseUrl} target="_blank" rel="noreferrer">{source.license}</a></dd></div>
              </dl>
              <details><summary>Snapshot checksum and download URL</summary>
                <p className="hash mono">SHA-256 · {source.sha256}</p>
                {source.metadata && <p className="hash mono">Metadata SHA-256 · {source.metadata.sha256}</p>}
                <a href={source.downloadUrl} target="_blank" rel="noreferrer" className="text-link">Download from the source <ExternalLink size={14} aria-hidden /></a>
              </details>
            </div>
          </article>
        ))}
      </section>
      <section className="method-grid" aria-labelledby="methods-title">
        <div className="section-head"><h2 id="methods-title">How the calculations work</h2></div>
        <article><h3>Coverage and comparisons</h3><p>Each snapshot has its own latest year. Maps and rankings use one selected year for all countries. A gap means the source has no observation. World figures use the publisher’s World row.</p></article>
        <article><h3>Capacity, generation and share</h3><p>Capacity in GW measures how much a system can produce at a point in time. Generation in TWh measures electricity produced over a year. Share compares that generation with all electricity generation in the same source.</p></article>
        <article><h3>Historical fit</h3><p>The learning-rate fit uses ordinary least squares on log price and log capacity for years when both are positive. The implied price decline per doubling is one minus two raised to the fitted slope.</p></article>
        <article><h3>Illustrative models</h3><p>Studio curves follow the inputs on the page. Rooftop payback divides net upfront cost by annual savings when savings are positive. Tariffs and subsidies are editable assumptions.</p></article>
      </section>
    </div>
  </>
}
