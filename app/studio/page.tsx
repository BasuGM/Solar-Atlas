import type { Metadata } from 'next'
import { Action, PageIntro } from '@/components/editorial'
import { StudioModels } from '@/components/studio/models'
import { DayStudio, ScaleStudio } from '@/components/studio/experiments'

export const metadata: Metadata = { title: 'Solar Studio' }

export default function StudioPage() {
  return (
    <div className="studio-page">
      <PageIntro eyebrow="Solar Studio" title="Put sunlight to work"
        summary="Change the assumptions and watch the numbers respond. Start with a rooftop or see what a few capacity doublings could do to module prices.">
        <div className="inline-actions">
          <Action href="#rooftop" tone="sun">Rooftop economics</Action>
          <Action href="#learning-curve" tone="inverse-outline">Learning curve</Action>
          <Action href="#daily-solar" tone="inverse-outline">24 hours of solar</Action>
          <Action href="#solar-at-scale" tone="inverse-outline">Solar at scale</Action>
        </div>
      </PageIntro>
      <div className="shell page-content"><StudioModels /><DayStudio /><ScaleStudio /></div>
    </div>
  )
}
