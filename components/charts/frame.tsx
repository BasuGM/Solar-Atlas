import type { SourceId } from '@/lib/data'
import { SourceNote } from '@/components/editorial'

export function ChartFrame({ title, unit, description, sources, actions, children, note, className = '' }: {
  title: string; unit?: string; description?: string; sources?: readonly SourceId[];
  actions?: React.ReactNode; children: React.ReactNode; note?: React.ReactNode; className?: string
}) {
  return (
    <figure className={`chart-frame ${className}`}>
      <div className="chart-head">
        <div><h3>{title}</h3>{unit && <p className="mono chart-unit">{unit}</p>}</div>
        {actions && <div className="chart-actions">{actions}</div>}
      </div>
      {description && <p className="chart-description">{description}</p>}
      {children}
      {sources
        ? <figcaption><SourceNote sources={sources}>{note}</SourceNote></figcaption>
        : note && <figcaption className="source-note">{note}</figcaption>}
    </figure>
  )
}

export function DataTable({ title = 'View data table', columns, rows, caption }: {
  title?: string; columns: string[]; rows: React.ReactNode[][]; caption: string
}) {
  return (
    <details className="data-table">
      <summary>{title}</summary>
      <div className="table-window" role="region" aria-label={caption} tabIndex={0}>
        <table>
          <caption>{caption}</caption>
          <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
          <tbody>{rows.map((row, rowIndex) => (
            <tr key={rowIndex}>{row.map((cell, index) => index === 0
              ? <th key={index} scope="row">{cell}</th> : <td key={index}>{cell}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
    </details>
  )
}

export function Legend({ items }: { items: { name: string; color: string; dashed?: boolean }[] }) {
  return (
    <ul className="plot-legend" aria-label="Chart series">
      {items.map(item => (
        <li key={item.name}><i style={{ color: item.color, borderTopStyle: item.dashed ? 'dashed' : 'solid' }} />{item.name}</li>
      ))}
    </ul>
  )
}
