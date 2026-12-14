import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { chromium } from 'playwright'

assert(process.argv[2], 'Expected a generated report path')
const path = resolve(process.argv[2])
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu'],
})
try {
  const page = await b.newPage({ viewport: { width: 1180, height: 920 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('console', (s) => {
    if (s.type() === 'error') errors.push(s.text().slice(0, 80))
  })
  await page.route('**/*', (r) => {
    if (r.request().url() === 'https://report.test/') return r.fulfill({ path, contentType: 'text/html' })
    errors.push('unexpected external request')
    return r.abort()
  })
  await page.goto('https://report.test/')
  assert.equal(await page.locator('svg rect').count(), 100)
  const scenes = page.locator('#scenes button')
  assert.equal(await scenes.count(), 5)
  for (let i = 0; i < 5; i++) {
    await scenes.nth(i).click()
    assert.equal(await scenes.nth(i).getAttribute('aria-pressed'), 'true')
    assert.deepEqual(
      await page.locator('.shot img').evaluateAll((imgs) =>
        Promise.all(
          imgs.map(async (img) => {
            await img.decode()
            return [img.naturalWidth, img.naturalHeight]
          }),
        ),
      ),
      [
        [1152, 648],
        [1152, 648],
      ],
    )
    assert.match(await page.innerText('#reduction'), /^\d+\.\d+%$/)
  }
  await scenes.first().click()
  const slider = page.locator('#divider')
  for (const [key, expected] of [
    ['Home', '0%'],
    ['End', '100%'],
    ['ArrowLeft', '99%'],
  ]) {
    await slider.press(key)
    assert.equal(await page.locator('#shot').evaluate((el) => el.style.getPropertyValue('--cut')), expected)
  }
  const tables = new Set()
  for (const tab of await page.locator('#loss button').all()) {
    await tab.click()
    assert.equal(await page.locator('#rows tr').count(), 3)
    tables.add(await page.innerText('#rows'))
  }
  assert.equal(tables.size, 3)
  await page.setViewportSize({ width: 375, height: 812 })
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.deepEqual(errors, [])
  console.log('Report OK: 10 PNGs, 5 scenes, comparison slider, 9 network conditions, 100 bars, 375px width')
} finally {
  await b.close()
}
