'use client'

import { useEffect, useRef } from 'react'
import { init, use as registerECharts } from 'echarts/core'
import type { EChartsType } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, ScatterChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, MarkLineComponent, MarkPointComponent } from 'echarts/components'
import type { EChartsOption } from 'echarts'
import type { Point } from '@/lib/data'
import { formatValue } from '@/lib/data'

registerECharts([CanvasRenderer, LineChart, ScatterChart, GridComponent, TooltipComponent, MarkLineComponent, MarkPointComponent])

export const plotColors = ['#244a73', '#9a6900', '#007f78', '#7653a6', '#58646b']
const lightGrid = '#e3e4e6'
const darkGrid = '#303437'

export function Chart({ options, label, height = 300 }: { options: EChartsOption; label: string; height?: number }) {
  const node = useRef<HTMLDivElement>(null)
  const chart = useRef<EChartsType | null>(null)
  useEffect(() => {
    const element = node.current
    if (!element) return
    const instance = init(element, undefined, { renderer: 'canvas', devicePixelRatio: Math.min(window.devicePixelRatio, 2) })
    chart.current = instance
    const observer = new ResizeObserver(() => instance.resize())
    observer.observe(element)
    return () => {
      observer.disconnect()
      instance.dispose()
      chart.current = null
    }
  }, [])
  useEffect(() => {
    const fontFamily = getComputedStyle(document.documentElement).getPropertyValue('--font-geist-mono').trim() || 'monospace'
    chart.current?.setOption({ ...options, textStyle: { ...options.textStyle, fontFamily } }, { notMerge: true })
  }, [options])
  return <div className="chart-canvas" ref={node} role="img" aria-label={label} style={{ height }} />
}

export type Line = { name: string; points: Point[]; color?: string; dashed?: boolean }

export function LinePlot({ lines, unit, scale = 'linear', selectedYear, inverse = false, height = 300,
  label, xLabel = 'Year', fill = false, zero = false, tick }: {
  lines: Line[]; unit: string; scale?: 'linear' | 'log'; selectedYear?: number;
  inverse?: boolean; height?: number; label: string; xLabel?: string; fill?: boolean; zero?: boolean;
  tick?: (year: number) => string
}) {
  const years = Array.from(new Set(lines.flatMap(line => line.points.map(([year]) => year)))).sort((a, b) => a - b)
  const foreground = inverse ? '#c9cdd2' : '#50575b'
  const series = lines.map((line, index) => {
    const color = line.color ?? (inverse && index === 0 ? '#ffc700' : plotColors[index % plotColors.length])
    const points = new Map(line.points)
    const data = years.map(year => {
      const value = points.get(year)
      return value == null || scale === 'log' && value <= 0 ? null : value
    })
    const selected = selectedYear === undefined ? null : points.get(selectedYear)
    return {
      type: 'line' as const,
      name: line.name,
      data,
      showSymbol: years.length < 3,
      symbol: ['circle', 'diamond', 'triangle', 'rect', 'pin'][index % 5],
      connectNulls: false,
      lineStyle: { color, width: index === 0 ? 2.7 : 2, type: line.dashed ? 'dashed' as const : 'solid' as const },
      itemStyle: { color },
      areaStyle: fill && index === 0 ? { color, opacity: inverse ? .14 : .08 } : undefined,
      markLine: index === 0 && selectedYear !== undefined && years.includes(selectedYear) ? {
        silent: true,
        symbol: 'none' as const,
        label: { show: false },
        lineStyle: { color: inverse ? '#fad403' : '#805f12', type: 'dashed' as const, width: 1.4 },
        data: [{ xAxis: String(selectedYear) }],
      } : undefined,
      markPoint: selected != null && selectedYear !== undefined && (scale === 'linear' || selected > 0) ? {
        symbol: 'circle',
        symbolSize: 10,
        itemStyle: { color: '#ffc700', borderColor: '#6d5000', borderWidth: 1.5 },
        label: { show: false },
        data: [{ name: String(selectedYear), coord: [String(selectedYear), selected] }],
      } : undefined,
    }
  })
  const options: EChartsOption = {
    animation: false,
    textStyle: { color: foreground },
    grid: { left: 8, right: 15, top: 18, bottom: 8, outerBoundsMode: 'same' },
    tooltip: {
      trigger: 'axis', confine: true, appendToBody: false, renderMode: 'richText',
      axisPointer: { type: 'line' },
      valueFormatter: value => typeof value === 'number' ? formatValue(value, unit) : 'No data',
      textStyle: { fontFamily: 'monospace', fontSize: 12 },
    },
    xAxis: {
      type: 'category', data: years.map(String), name: xLabel, nameTextStyle: { color: foreground },
      boundaryGap: years.length === 1, axisLine: { lineStyle: { color: foreground, opacity: .5 } },
      nameLocation: 'middle', nameGap: 30,
      axisLabel: { color: foreground, hideOverlap: true, fontSize: 11, formatter: year => tick ? tick(Number(year)) : year },
      axisTick: { show: false },
    },
    yAxis: {
      type: scale === 'log' ? 'log' : 'value', name: '', min: zero && scale === 'linear' ? 0 : undefined,
      scale: !zero, splitNumber: 5, axisLabel: { color: foreground, fontSize: 11 },
      splitLine: { lineStyle: { color: inverse ? darkGrid : lightGrid } },
      minorSplitLine: { show: false },
    },
    series,
  }
  return <Chart options={options} height={height} label={label} />
}

export function LearningPlot({ fit }: { fit: NonNullable<ReturnType<typeof import('@/lib/data').fitLearningCurve>> }) {
  const options: EChartsOption = {
    animation: false,
    grid: { left: 8, right: 17, top: 18, bottom: 8, outerBoundsMode: 'same' },
    tooltip: { trigger: 'item', confine: true, renderMode: 'richText' },
    xAxis: { type: 'log', name: 'Global installed PV capacity (GW)', nameLocation: 'middle', nameGap: 28,
      splitLine: { lineStyle: { color: lightGrid } }, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'log', axisLabel: { fontSize: 11 }, splitLine: { lineStyle: { color: lightGrid } } },
    series: [
      { type: 'line', name: 'Fitted relationship', data: fit.line, symbol: 'none', itemStyle: { color: '#926700' },
        lineStyle: { type: 'dashed', width: 2 } },
      { type: 'scatter', name: 'Observed year', symbolSize: 7, itemStyle: { color: '#244a73', opacity: 1 },
        data: fit.points.map(point => ({ name: String(point.year), value: [point.capacity, point.price] })) },
    ],
  }
  return <Chart options={options} label="Log-log scatter plot of module price in constant 2025 USD per watt versus global installed PV capacity in gigawatts" />
}
