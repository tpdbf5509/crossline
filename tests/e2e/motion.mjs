import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
import { resolve } from 'node:path'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } })
  p.setDefaultTimeout(Number(process.env.BROWSER_WAIT_MS ?? 30000))
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 110)))
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== 'https://practice.test' || !/^\/(assets\/)?[\w.-]*$/.test(u.pathname)) return r.abort()
    return r.fulfill({ path: resolve('apps/web/dist-practice', u.pathname.slice(1) || 'index.html') })
  })
  // Stop only the game's own sample and RAF callbacks. Each advance executes real
  // Practice ticks and renders a controlled pose independent of GPU readback time.
  await p.addInitScript(() => {
    localStorage.setItem('cross-prefs', JSON.stringify({ shadow: false, net: false, auto: false, scale: 90 }))
    const raf = window.requestAnimationFrame.bind(window),
      st = window.setTimeout.bind(window)
    window.time = 100
    performance.now = () => window.time
    window.requestAnimationFrame = (cb) => {
      if (cb.toString().includes('requestAnimationFrame(')) {
        window.draw = cb
        return 1
      }
      return raf(cb)
    }
    window.setTimeout = (cb, d, ...args) => {
      if (
        typeof cb === 'function' &&
        cb.toString().includes('setTimeout(') &&
        cb.toString().includes('performance.now()') &&
        d <= 100
      ) {
        window.sample = cb
        return 2
      }
      return st(cb, d, ...args)
    }
  })
  await p.goto('https://practice.test/')
  await p.waitForFunction(() => !!window.sample && !!window.draw, null, {
    timeout: Number(process.env.BROWSER_WAIT_MS ?? 7000),
    polling: 100,
  })
  const advance = async (n) =>
    p.evaluate(async (n) => {
      for (let j = 0; j < n; j++) {
        window.time += 15.625
        window.sample()
        await Promise.resolve()
      }
      window.draw(window.time)
      return ['prompt', 'compass', 'ammo'].map((id) => document.getElementById(id).innerText).join(' ')
    }, n)
  await advance(2)
  await p.click('#quick')
  await p.click('#lock')
  await p.waitForFunction(() => document.pointerLockElement !== null)
  const snap = async (name) => p.screenshot({ path: 'test-results/motion-' + name + '.png' })
  console.log(await advance(4))
  await p.keyboard.down('d')
  console.log(await advance(14))
  await p.keyboard.up('d')
  await p.keyboard.down('f')
  const seated = await advance(6)
  assert.match(seated, /하차/)
  await p.keyboard.up('f')
  assert(await p.isVisible('#drive'))
  assert(!(await p.isVisible('#ammo')))
  assert.equal(await p.textContent('#ride-name'), '사무용 의자')
  assert.equal(await p.textContent('#gear'), 'N')
  await snap('ride')
  await p.evaluate(() =>
    window.dispatchEvent(new MouseEvent('mousemove', { movementX: 750, movementY: 220 })),
  )
  const moved = await advance(10)
  console.log({ seated, moved })
  assert.match(moved, /26°/)
  await snap('turned')
  const heading = await p.locator('#heading').evaluate((el) => el.style.transform)
  assert(!heading.includes('(0rad)'))
  await p.keyboard.down('w')
  for (let k = 0; k < 8; k++) await advance(6)
  assert.equal(await p.textContent('#gear'), 'D')
  assert.equal(await p.textContent('#speed'), '32')
  assert(await p.isVisible('#speed-lines'))
  await snap('drive')
  await p.keyboard.up('w')
  await p.keyboard.down('s')
  for (let k = 0; k < 5; k++) await advance(6)
  assert.equal(await p.textContent('#gear'), 'R')
  await p.keyboard.up('s')
  await p.keyboard.down('f')
  const after = await advance(6)
  assert.match(after, /26°/)
  assert.doesNotMatch(after, /하차/)
  assert(!(await p.isVisible('#drive')))
  assert(await p.isVisible('#ammo'))
  await p.keyboard.up('f')
  {
    await p.evaluate(() =>
      window.dispatchEvent(new MouseEvent('mousemove', { movementX: -750, movementY: -220 })),
    )
    for (let w of [3, 4]) {
      await p.keyboard.press('Digit' + w)
      console.log(await advance(30))
      await snap(w)
      if (w === 3 || w === 4) {
        await p.mouse.down()
        await advance(3)
        await p.mouse.up()
        await advance(w === 3 ? 27 : 17)
        assert.equal(await p.textContent('#ammo strong'), w === 3 ? '4' : '5')
        await snap(w + 'cycle')
        await advance(60)
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('Practice ride, orbit, dismount, bolt & pump captures passed')
} finally {
  await browser.close()
}
