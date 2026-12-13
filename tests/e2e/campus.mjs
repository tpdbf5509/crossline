// Local-only camera survey. The released binary has no test hooks or console commands.
// Move the render camera at the final render call without sending arbitrary game positions.
import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
const root = process.env.BUILD_DIR || 'apps/web/dist-practice'
const output = process.env.SHOTS || 'test-results/campus'
const width = Number(process.env.WIDTH || 1280)
const shots = [
  ['arrival', 0, 0, 1.56, 24, 0, 2, 6],
  ['court', 0, 5.8, 1.63, 10.7, -1, 3, -10],
  ['class', 0, 17.11, 1.59, 9.28, 18.49, 1.43, 19.55],
  ['hall', 0, 12.54, 1.6, 18.95, 13.56, 1.52, 7.8],
  ['library', 0, -16.4, 1.63, -9.45, -18.8, 1.6, -17],
  ['cafe', 0, -16.3, 1.65, 18.15, -18.8, 1.42, 8],
  ['lounge', 0, 16.4, 1.62, -9.3, 19, 1.46, -17],
  ['stairs', 0, 17.6, 1.58, -6.45, 19, 2.4, 0],
  ['bridge', 0, 13.75, 4.87, 6.45, 0, 2, 0],
  ['atrium', 0, -8, 1.57, 21.14, -15.65, 1.64, 27.72],
  ['window', 0, 18.6, 1.6, 14.5, 23, 2, 13],
  ['clouds', 0, 20.45, 1.85, 14.4, 24, 3.85, 14],
  ['shadow', 0, -5.65, 1.64, 10, 3, 1.47, 3.4],
  ['arcade', 0, 2.53, 1.7, 10.83, -8, 4.6, 14.6],
  ['sky', 0, 2, 1.65, -16, 30, 19, -31],
  ['sunset', 1, 18.6, 1.6, 14.5, 23, 2, 13],
  ['evening', 1, 5.8, 1.63, 10.7, -1, 3, -10],
  ['night', 2, 5.8, 1.63, 10.7, -1, 3, -10],
  ['rain', 3, 18.6, 1.6, 14.5, 23, 2, 13],
]
const chosen = process.argv.slice(2)
const pick = (n) => chosen.length === 0 || chosen.includes(n)
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const errors = []
try {
  for (let weather = 0; weather < 4; weather++) {
    const list = shots.filter(([name, w]) => w === weather && pick(name))
    if (!list.length && (weather || !pick('lobby'))) continue
    const page = await browser.newPage({ viewport: { width, height: Math.round((width * 9) / 16) } })
    page.setDefaultTimeout(120000)
    if (process.env.DEBUG_SURVEY) {
      page.on('response', (r) => {
        if (!r.url().includes('woff')) console.log(r.status(), new URL(r.url()).pathname.slice(-50))
      })
      page.on('worker', (w) => console.log('Worker started'))
      page.on('console', (m) => console.log(m.text().slice(0, 200)))
    }
    page.on('pageerror', (e) => {
      console.log(e.message.slice(0, 240))
      errors.push(e.message.slice(0, 120))
    })
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('THREE.')) {
        console.log(m.text().slice(0, 650))
        if (m.type() === 'error') errors.push(m.text().slice(0, 100))
      }
    })
    await page.route('**/*', async (r) => {
      const u = new URL(r.request().url())
      if (u.origin !== 'https://practice.test' || !/^\/(assets\/)?[\w.-]*$/.test(u.pathname)) return r.abort()
      const path = resolve(root, u.pathname.slice(1) || 'index.html')
      if (/index-[^/]*\.js$/.test(path)) {
        const src = await readFile(path, 'utf8')
        const body = src.replace(
          /(\w+)\.render\(this\.scene,(\w+)\)/,
          '(window.survey(this,$2),$1.render(this.scene,$2),window.metrics($1,this))',
        )
        if (body === src) throw Error('Unrecognized production renderer')
        return r.fulfill({ contentType: 'application/javascript', body })
      }
      return r.fulfill({ path })
    })
    await page.addInitScript(
      ({ weather, shadow }) => {
        localStorage.setItem(
          'cross-prefs',
          JSON.stringify({ weather, shadow, auto: false, net: false, scale: 100, name: 'Sky' }),
        )
        window.survey = (view, cam) => {
          if (!window.pose) return
          const [x, y, z, a, b, c] = window.pose
          cam.position.set(x, y, z)
          cam.lookAt(a, b, c)
          cam.updateMatrixWorld()
          view.court.locate?.(cam)
        }
        window.metrics = (renderer, view) =>
          (window.frameStats = { ...renderer.info.render, ...renderer.info.memory, extras: view.court.stats })
        const raf = requestAnimationFrame.bind(window),
          st = setTimeout.bind(window)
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
      },
      { weather, shadow: process.env.SHADOW !== 'off' },
    )
    await page.goto('https://practice.test/')
    await page.waitForFunction(() => window.draw && !!window.sample, null, { polling: 100 })
    const advance = (n, pose) =>
      page.evaluate(
        async ({ n, pose }) => {
          window.pose = pose
          for (let i = 0; i < n; i++) {
            window.time += 15.625
            window.sample()
            await Promise.resolve()
          }
          window.draw(window.time)
          await document.fonts.ready
          return window.frameStats
        },
        { n, pose },
      )
    await advance(2)
    const snap = async (name) =>
      page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' })
    if (weather === 0 && pick('lobby')) await snap('lobby')
    if (list.length) {
      await page.click('#quick')
      if (process.env.DEBUG_SURVEY) {
        await page.waitForTimeout(4500)
        console.log(await page.evaluate(() => document.body.innerText.slice(-310)))
      }
      await page.click('#lock')
      await page.waitForFunction(() => document.pointerLockElement !== null, null, { polling: 100 })
      await advance(114)
      if (!weather && pick('spawn')) await snap('spawn')
      for (const [name, , ...pose] of list) {
        const stats = await advance(5, pose)
        await snap(name)
        console.log(name, JSON.stringify(stats))
        assert(stats.triangles > 1000)
      }
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
