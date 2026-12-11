import type { Metadata } from 'next'
import { PageIntro } from '@/components/editorial'
import { GrowthExplorer } from '@/components/growth-explorer'

export const metadata: Metadata = { title: 'Growth Explorer' }

export default function GrowthPage() {
  return <>
    <PageIntro eyebrow="Growth explorer" title="Where solar took hold"
      summary="Trace the rise of grid-connected photovoltaics, compare countries and see how much electricity the sun supplies." />
    <div className="shell page-content"><GrowthExplorer /></div>
  </>
}
