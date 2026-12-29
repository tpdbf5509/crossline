import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
const pages = process.argv.includes('--pages')
const root = pages ? '/crossline/' : '/'
const cloud = pages || process.argv.includes('--cloud')
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  p.setDefaultTimeout(Number(process.env.BROWSER_WAIT_MS ?? 30000))
  const errors: string[] = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 80)))
  p.on('websocket', () => errors.push('unexpected socket'))
  await p.route('**/*', (r) => {
    const url = new URL(r.request().url())
    const origin = url.origin
    const pathname = url.pathname.slice(root.length - 1)
    if (
      !url.pathname.startsWith(root) ||
      origin !== 'https://practice.test' ||
      !/^\/(assets\/)?[\w.-]*$/.test(pathname)
    ) {
      errors.push('unexpected request')
      return r.abort()
    }
    return r.fulfill({
      path: resolve(
        pages ? 'apps/web/dist-pages' : cloud ? 'apps/web/dist-cloud' : 'apps/web/dist-practice',
        pathname.slice(1) || 'index.html',
      ),
    })
  })
  await p.goto('https://practice.test' + root)
  if (cloud) {
    await p.waitForSelector('#status:text("전용 서버 준비 중")')
    assert(!(await p.isVisible('#create')) && !(await p.isVisible('#join')))
  }
  await p.click('#options')
  await p.fill('[data-pref=lookSpeed]', '0.375')
  await p.fill('[data-pref=ads]', '65')
  await p.click('#close')
  await p.click('#map')
  assert.equal(await p.locator('[data-zone]').count(), 5)
  assert.equal(await p.locator('[data-sky]').count(), 4)
  await p.click('[data-zone="4"]')
  await p.click('[data-sky="1"]')
  await p.screenshot({ path: 'test-results/arena-picker.png' })
  await p.click('#apply-arena')
  await p.reload()
  await p.waitForFunction(() => document.querySelector('#place')?.textContent === '도심 번화가')
  assert.equal(await p.textContent('#weather'), '노을')
  await p.click('#options')
  assert.equal(await p.inputValue('[data-pref=lookSpeed]'), '0.375')
  assert.equal(await p.inputValue('[data-pref=ads]'), '65')
  await p.click('#close')
  await p.click('#quick')
  await p.waitForSelector('#lock')
  assert.equal(await p.textContent('#eyebrow'), '도심 번화가')
  await p.click('#lock')
  await p.waitForFunction(() => document.pointerLockElement !== null)
  await p.waitForSelector('#ammo strong:not(:empty)')
  assert.equal(await p.textContent('#hp strong'), '100')
  assert.equal(await p.textContent('#hp small'), '/ 100')
  assert.equal(await p.locator('#hp div').evaluate((el) => el.style.width), '100%')
  await p.screenshot({ path: 'test-results/arena-city.png' })
  await p.mouse.down({ button: 'right' })
  await p.waitForSelector('#scope')
  await p.mouse.down()
  await p.waitForFunction(() => Number(document.querySelector('#ammo strong')?.textContent) < 30)
  await p.mouse.up()
  await p.mouse.up({ button: 'right' })
  for (const [key, name, ammo] of [
    ['3', '저격총', 5],
    ['4', '산탄총', 6],
  ] as const) {
    await p.keyboard.press(key)
    await p.waitForFunction(
      ([label, n]) =>
        document.querySelector('#ammo span')?.textContent === label &&
        Number(document.querySelector('#ammo strong')?.textContent) === n,
      [name, ammo] as const,
    )
    await p.mouse.down()
    await p.waitForFunction((n) => Number(document.querySelector('#ammo strong')?.textContent) < n, ammo)
    await p.mouse.up()
    assert.equal(await p.textContent('#ammo strong'), String(ammo - 1))
  }
  await p.keyboard.press('Escape')
  await p.click('#leave')
  await p.waitForSelector('#playlist')
  assert.deepEqual(errors, [])
  console.log(
    cloud ? 'Cloud pending' : 'Static practice',
    '5 maps, 4 skies, downtown at sunset, lobby, pointer lock, ADS, 100 HP, rifle, sniper, shotgun ammo and exit passed',
  )
} finally {
  await b.close()
}
