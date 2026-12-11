import { sitePath } from '@/lib/paths'
import Image from 'next/image'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { Action, SectionHead, SourceNote } from '@/components/editorial'
import { Fall, HomeWorld, Rise, RooftopPreview } from '@/components/home-interactions'
import { decline, getSeries, number, WORLD, type CostData, type GrowthData } from '@/lib/data'
import data from '@/public/data/growth.json'
import costs from '@/public/data/costs.json'

export default function HomePage() {
  const series = getSeries(data as unknown as GrowthData, WORLD, 'capacity')
  const cost = costs as unknown as CostData
  const peak = series.findLast(([, value]) => value !== null)
  const beginning = cost.module[0]
  const end = cost.module[cost.module.length - 1]
  const lcoe = cost.lcoe['Solar PV'].findLast(([, value]) => value !== null)
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <Image className="hero-media" src={sitePath('/assets/solar-field.svg')} alt="" fill priority sizes="100vw" />
        <div className="hero-shade" />
        <div className="hero-copy">
          <p className="eyebrow"><i />The rise of solar energy</p>
          <h1 id="hero-title">More power.<br />Less cost.</h1>
          <p>Follow the rise of solar photovoltaics, explore the numbers behind it, and see what sunlight could do on your roof.</p>
          <div className="inline-actions">
            <Action href="/growth/" tone="sun">Explore the data</Action>
            <Action href="/studio/" tone="light">Open Solar Studio</Action>
          </div>
        </div>
        <a className="hero-next" href="#story" aria-label="Scroll to the story"><ArrowDown size={18} aria-hidden /></a>
      </section>

      <section className="shell editorial-section home-metrics" id="story">
        <SectionHead eyebrow="The story in numbers" title="Solar is bigger. The numbers are smaller." />
        <div className="headline-grid">
          <article>
            <p className="mono">Installed PV capacity</p>
            <strong>{number(peak?.[1], 0)}<small> GW</small></strong>
            <p>Global grid-connected capacity in {peak?.[0]}.</p>
            <SourceNote sources={['capacity']} />
          </article>
          <article>
            <p className="mono">Module price decline</p>
            <strong>{number(decline(beginning[1], end[1]), 1)}<small>%</small></strong>
            <p>{beginning[0]}–{end[0]} · ${number(beginning[1], 2)} to ${number(end[1], 2)} per watt, in 2025 US dollars.</p>
            <SourceNote sources={['module']} />
          </article>
          <article>
            <p className="mono">Utility-scale solar LCOE</p>
            <strong>${number(lcoe?.[1], 0)}<small>/MWh</small></strong>
            <p>{lcoe?.[0]} global weighted average for newly commissioned projects, in 2025 US dollars.</p>
            <SourceNote sources={['costs']} />
          </article>
        </div>
      </section>

      <section className="shell editorial-section rise-scene">
        <div className="editorial-split">
          <SectionHead eyebrow="The rise" title="From a few gigawatts to thousands">
            Scrub through the years to see how quickly grid-connected PV expanded.
          </SectionHead>
          <Rise capacity={series} />
        </div>
      </section>

      <section className="inverse-section editorial-section">
        <div className="shell">
          <SectionHead eyebrow="The fall" title="More panels. Lower prices.">
            Move through the same years on both charts to see how installed capacity and module prices changed.
          </SectionHead>
          <Fall capacity={series} prices={cost.module} />
          <div className="scene-link"><Action href="/cost/" tone="inverse-outline">Explore solar costs</Action></div>
        </div>
      </section>

      <section className="shell editorial-section world-scene">
        <SectionHead eyebrow="The world goes solar" title="A different map every year">
          Compare reporting countries at the same point in time. Select a country on the map or in the ranking to see its capacity.
        </SectionHead>
        <HomeWorld />
        <div className="scene-link"><Action href="/growth/" tone="dark">Open Growth Explorer</Action></div>
      </section>

      <section className="shell editorial-section roof-scene">
        <SectionHead eyebrow="On your roof" title="What could one roof generate?">
          Start with an illustrative Indian rooftop. Change the size and watch generation and bill savings respond.
        </SectionHead>
        <RooftopPreview />
        <div className="scene-link"><Action href="/studio/#rooftop" tone="sun">Open rooftop calculator</Action></div>
      </section>

      <section className="inverse-section editorial-section closing-scene">
        <div className="shell editorial-split">
          <SectionHead title="Follow the evidence">
            Inspect the datasets, then change the assumptions in the Studio to explore how a different scenario would behave.
          </SectionHead>
          <div className="closing-links">
            <Link href="/technology/" prefetch={false}>Inside a solar module <ArrowUpRight size={19} aria-hidden /></Link>
            <Link href="/data/" prefetch={false}>Sources and methods <ArrowUpRight size={19} aria-hidden /></Link>
            <Link href="/studio/#learning-curve" prefetch={false}>Learning curve model <ArrowUpRight size={19} aria-hidden /></Link>
          </div>
        </div>
      </section>
    </>
  )
}
