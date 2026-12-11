import type { Metadata } from 'next'
import { Action, PageIntro, SectionHead } from '@/components/editorial'
import { PanelAnatomy } from '@/components/panel-anatomy'

export const metadata: Metadata = { title: 'Solar Technology' }

export default function TechnologyPage() {
  return <>
    <PageIntro eyebrow="Solar technology" title="Inside a solar module"
      summary="The visible glass is the top of a layered, weatherproof device. Select a part of this exploded diagram to see how the module turns light into electricity." />
    <div className="shell page-content technology-page">
      <section aria-label="Interactive module anatomy">
        <PanelAnatomy />
        <p className="source-note">Original diagram of a framed crystalline silicon module. Layer arrangements vary by design. · <a
          href="https://www.energy.gov/cmei/systems/solar-photovoltaic-manufacturing-basics" target="_blank" rel="noreferrer">US Department of Energy</a></p>
      </section>

      <section className="technology-families" aria-label="Photovoltaic technology families">
        <SectionHead title="Different ways to absorb light">
          Module efficiency is the fraction of incoming sunlight converted to electricity under stated test conditions.
          Lab cell results describe a different device and test area from complete commercial modules.
        </SectionHead>
        <div className="technology-grid">
          <article><div className="family-art family-silicon" aria-hidden /><h3>Crystalline silicon</h3>
            <p>Wafers cut from crystalline silicon form individual cells. Cells are wired together and sealed into a module.</p></article>
          <article><div className="family-art family-film" aria-hidden /><h3>Thin film</h3>
            <p>Thin layers of semiconductor are deposited on a substrate. Cadmium telluride is one commercial example.</p></article>
          <article><div className="family-art family-tandem" aria-hidden /><h3>Tandem cells</h3>
            <p>Two absorbers stack materials that use different parts of the solar spectrum. A perovskite layer can sit above a silicon cell.</p></article>
        </div>
        <p className="source-note">Source · <a href="https://www.energy.gov/cmei/systems/solar-photovoltaic-cell-basics"
          target="_blank" rel="noreferrer">US Department of Energy</a></p>
      </section>

      <aside className="next-panel"><div><h2>Watch sunlight become output</h2><p>Change the time and cloud cover in an illustrative daily model.</p></div>
        <Action href="/studio/#daily-solar">Open the daily model</Action></aside>
    </div>
  </>
}
