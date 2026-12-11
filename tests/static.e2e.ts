import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { sitePath } from '../lib/paths'

const paths = [
  { path: '/', title: 'More power.Less cost.' },
  { path: '/growth/', title: 'Where solar took hold' },
  { path: '/cost/', title: 'How solar got cheaper' },
  { path: '/studio/', title: 'Put sunlight to work' },
  { path: '/data/', title: 'Every number has a source' },
  { path: '/technology/', title: 'Inside a solar module' },
  { path: '/india/', title: 'India’s solar buildout' },
]

async function localOnly(page: Page) {
  const problems: string[] = []
  page.on('pageerror', error => problems.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' || /hydration|unique "key"/i.test(message.text())) problems.push(message.text())
  })
  await page.route(url => url.hostname !== '127.0.0.1', route => {
    problems.push(`External request: ${new URL(route.request().url()).origin}`)
    return route.abort()
  })
  return problems
}

async function waitForContent(page: Page, path: string) {
  const response = await page.goto(sitePath(path))
  expect(response?.status()).toBe(200)
  if (path === '/') {
    const hero = page.locator('.hero-media')
    await expect(hero).toHaveAttribute('src', sitePath('/assets/solar-field.svg'))
    await expect.poll(() => hero.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  }
  if (['/', '/cost/', '/growth/', '/studio/', '/india/'].includes(path)) {
    await expect(page.locator('canvas').first()).toBeVisible()
  }
}

for (const viewport of [{ width: 1280, height: 850 }, { width: 390, height: 844 }, { width: 1280, height: 630 }]) {
  test(`direct static routes have no external requests or overflow at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport)
    const problems = await localOnly(page)
    for (const { path, title } of paths) {
      await waitForContent(page, path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
    }
    expect(problems).toEqual([])
  })
}

test('home navigation, keyboard access and rooftop preview work in a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const problems = await localOnly(page)
  await waitForContent(page, '/')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeFocused()
  await expect(page.getByRole('navigation', { name: 'Primary' })).toBeHidden()
  const slider = page.getByRole('slider', { name: /rooftop system capacity/i })
  await expect(page.getByTestId('preview-kwh')).toHaveText('7,300')
  await slider.press('ArrowRight')
  await expect(page.getByTestId('preview-kwh')).toHaveText('8,030')
  await expect(page.getByRole('heading', { name: 'Country ranking' })).toBeVisible()
  await page.getByRole('link', { name: 'Open rooftop calculator' }).click()
  await expect(page).toHaveURL(/\/studio\/#rooftop/)
  await expect(page.getByRole('heading', { name: 'Rooftop solar economics' })).toBeVisible()
  expect(problems).toEqual([])
})

test('growth synchronizes year, map and table and preserves comparison filters on reload', async ({ page }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/growth/?metric=capacity&year=2018&countries=IND')
  const year = page.getByRole('slider', { name: /year/i })
  await expect(year).toHaveValue('2018')
  await year.press('ArrowRight')
  await expect(page.getByTestId('map-inspector')).toContainText('2019')
  await expect(page.getByRole('heading', { name: '2019 data', exact: true })).toBeVisible()
  const map = page.locator('.world-map')
  await map.getByRole('button', { name: /^India:/ }).press('ArrowDown')
  await expect(page.locator('.world-map path:focus')).not.toHaveAttribute('aria-label', /^India:/)
  await page.getByRole('button', { name: 'China', exact: true }).click()
  await page.getByRole('button', { name: 'United States', exact: true }).click()
  await page.getByRole('button', { name: 'Germany', exact: true }).click()
  await page.getByRole('textbox', { name: 'Search countries' }).fill('Japan')
  await page.getByRole('button', { name: /Japan JPN/ }).click()
  await expect(page.getByRole('status').filter({ hasText: /four countries/i })).toBeVisible()
  await page.getByRole('textbox', { name: 'Search countries' }).press('Escape')
  await page.getByRole('radio', { name: 'Indexed', exact: true }).check()
  await page.reload()
  await expect(year).toHaveValue('2019')
  await expect(page.getByRole('radio', { name: 'Indexed', exact: true })).toBeChecked()
  await expect(page.getByRole('button', { name: 'Remove Germany' })).toBeVisible()
  await page.getByRole('button', { name: 'Latest year' }).click()
  await expect(year).toHaveValue('2025')
  await page.getByLabel('Metric', { exact: true }).selectOption('generation')
  await expect(year).toHaveValue('2024')
  await page.getByText('View all 2024 observations', { exact: true }).click()
  await expect(page.getByRole('table', { name: /solar electricity generation/i }).getByRole('row').first()).toContainText('TWh')
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download CSV' }).click()
  expect((await downloadEvent).suggestedFilename()).toBe('solaratlas-generation-2024.csv')
  await page.getByRole('button', { name: 'Play year timeline' }).click()
  await expect(year).toHaveValue('2001')
  await page.getByRole('button', { name: 'Pause year playback' }).click()
  await page.getByRole('button', { name: 'Reset filters' }).click()
  await expect(year).toHaveValue('2025')
  expect(problems).toEqual([])
})

test('cost range, normalized view, wind comparison and downloads work', async ({ page }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/cost/')
  await page.getByRole('button', { name: '2020s', exact: true }).click()
  await expect(page.getByRole('slider', { name: /first price year/i })).toHaveValue('2020')
  await expect(page.getByTestId('module-change')).not.toContainText('99.91')
  await page.getByRole('radio', { name: 'Indexed', exact: true }).check()
  await expect(page.getByText('Index · 2020 = 100')).toBeVisible()
  await page.getByRole('checkbox', { name: 'Compare wind' }).check()
  await expect(page.getByLabel('Chart series').filter({ hasText: 'Offshore wind' })).toBeVisible()
  const downloadEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download CSV', exact: true }).click()
  expect((await downloadEvent).suggestedFilename()).toBe('solaratlas-module-2020-2025.csv')
  await page.getByRole('button', { name: 'Reset price view' }).click()
  await expect(page.getByRole('slider', { name: /first price year/i })).toHaveValue('1975')
  expect(problems).toEqual([])
})

test('studio saves working edits and distinguishes no payback from full subsidy', async ({ page }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/studio/')
  await expect(page.getByTestId('roof-generation')).toHaveText('7,300')
  await expect(page.getByTestId('roof-savings')).toHaveText('₹47,450')
  await expect(page.getByTestId('roof-payback')).toHaveText('5.27')
  await page.getByRole('spinbutton', { name: /one-time subsidy/i }).fill('250000')
  await expect(page.getByTestId('roof-net')).toHaveText('₹0')
  await expect(page.getByTestId('roof-payback')).toHaveText('0')
  await page.getByRole('spinbutton', { name: /retail electricity tariff/i }).fill('0')
  await page.getByRole('spinbutton', { name: /export tariff/i }).fill('0')
  await expect(page.getByTestId('roof-payback')).toHaveText('No payback')
  await page.getByRole('button', { name: '30% rate' }).click()
  const price = await page.getByTestId('learning-price').textContent()
  await page.reload()
  await expect(page.getByTestId('roof-payback')).toHaveText('No payback')
  await expect(page.getByTestId('learning-price')).toHaveText(price ?? '')
  await page.getByRole('button', { name: 'Reset rooftop' }).click()
  await expect(page.getByTestId('roof-payback')).toHaveText('5.27')
  await page.getByRole('button', { name: 'Reset learning curve' }).click()
  await expect(page.getByRole('button', { name: '20% rate' })).toHaveAttribute('aria-pressed', 'true')
  expect(problems).toEqual([])
})

test('data page delivers snapshots and provenance over the local export', async ({ page, request }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/data/')
  await expect(page.getByRole('heading', { name: 'Source directory' })).toBeVisible()
  const response = await request.get(sitePath('/data/solar-growth.csv'))
  expect(response.status()).toBe(200)
  expect(await response.text()).toContain('capacity,2025,IND,India,GW,130.985')
  const event = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Source manifest JSON' }).click()
  expect((await event).suggestedFilename()).toBe('manifest.json')
  expect(problems).toEqual([])
})

test('daily solar and scale experiments respond to physical inputs', async ({ page }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/studio/')
  await expect(page.getByTestId('daily-output')).toHaveText('1')
  await page.getByRole('slider', { name: 'Cloud cover' }).press('End')
  await expect(page.getByTestId('daily-output')).toHaveText('0.25')
  await page.getByRole('slider', { name: 'Time of day' }).press('Home')
  await expect(page.getByTestId('daily-output')).toHaveText('0')
  await page.getByRole('button', { name: 'Play day', exact: true }).click()
  await expect.poll(async () => Number(await page.getByRole('slider', { name: 'Time of day' }).inputValue())).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Pause day playback' }).click()
  await page.getByRole('spinbutton', { name: 'Target annual generation' }).fill('1')
  await expect(page.getByTestId('scale-panels')).toHaveText('1,246')
  expect(problems).toEqual([])
})

test('technology layer inspector supports keyboard selection', async ({ page }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/technology/')
  await page.getByRole('radio', { name: 'PV cells', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Rear protection' })).toBeChecked()
  await expect(page.getByRole('heading', { name: 'Rear protection' })).toBeVisible()
  expect(problems).toEqual([])
})

test('India switches annual metrics and uses the verified monthly state snapshot', async ({ page }) => {
  const problems = await localOnly(page)
  await waitForContent(page, '/india/')
  await expect(page.getByTestId('india-trend-value')).toHaveText('130.99 GW')
  await page.getByRole('radio', { name: 'Generation', exact: true }).check()
  await expect(page.getByRole('slider', { name: 'India calendar year' })).toHaveValue('2024')
  await page.getByLabel('Inspect a state or union territory', { exact: true }).selectOption('gujarat')
  await expect(page.getByTestId('state-capacity')).toHaveText('36,791.84 MW')
  await page.getByRole('radio', { name: 'Rooftop', exact: true }).check()
  await expect(page.getByTestId('state-capacity')).toHaveText('8,735.39 MW')
  const download = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download state CSV' }).click()
  expect((await download).suggestedFilename()).toBe('india-state-solar.csv')
  expect(problems).toEqual([])
})
