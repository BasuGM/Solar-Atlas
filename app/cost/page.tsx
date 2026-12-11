import type { Metadata } from 'next'
import { CostExplorer } from '@/components/cost-explorer'
import { Action, PageIntro } from '@/components/editorial'
import { WORLD, getSeries, type CostData, type GrowthData } from '@/lib/data'
import costs from '@/public/data/costs.json'
import growth from '@/public/data/growth.json'

export const metadata: Metadata = { title: 'Cost Explorer' }

export default function CostPage() {
  return <>
    <PageIntro eyebrow="Cost explorer" title="How solar got cheaper"
      summary="Follow the price of a panel, the cost to build a system, and the lifetime cost of the electricity it produces." />
    <div className="shell page-content">
      <CostExplorer data={costs as unknown as CostData} worldCapacity={getSeries(growth as unknown as GrowthData, WORLD, 'capacity')} />
      <aside className="next-panel"><div><h2>Try a learning rate of your own</h2><p>See how the assumed price changes as capacity doubles.</p></div>
        <Action href="/studio/#learning-curve" tone="dark">Open Solar Studio</Action></aside>
    </div>
  </>
}
