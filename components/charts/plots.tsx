'use client'

import dynamic from 'next/dynamic'
import type { ComponentProps } from 'react'
import type { LinePlot as LinePlotComponent, LearningPlot as LearningPlotComponent } from './chart'

function LoadingPlot() {
  return <div className="chart-loading" role="status">Preparing chart…</div>
}

const DynamicLine = dynamic(() => import('./chart').then(module => module.LinePlot), { ssr: false, loading: LoadingPlot })
const DynamicLearningPlot = dynamic(() => import('./chart').then(module => module.LearningPlot), { ssr: false, loading: LoadingPlot })

export function LinePlot(props: ComponentProps<typeof LinePlotComponent>) {
  return <div className="plot-slot" style={{ minHeight: (props.height ?? 300) + 8 }}><DynamicLine {...props} /></div>
}

export function LearningPlot(props: ComponentProps<typeof LearningPlotComponent>) {
  return <div className="plot-slot" style={{ minHeight: 308 }}><DynamicLearningPlot {...props} /></div>
}
