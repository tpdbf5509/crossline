import { chromium } from 'playwright'
import { Key } from '../../packages/game-config/index.ts'
import { serve } from '../../apps/game-server/src/server.ts'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
const s = await serve(3001, ['http://127.0.0.1:3001'])
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await b.newPage({ viewport: { width: 1152, height: 720 } })
const errors: string[] = []
let sockets = 0
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.log(e.message.slice(0, 140))
})
page.on('console', (e) => {
  if (e.type() === 'error') errors.push(e.text().slice(0, 120))
})
page.setDefaultTimeout(Number(process.env.BROWSER_WAIT_MS ?? 30000))
// Optional CPU-only diagnostic. Keep the real input timer, HUD, WebSocket,
// room and rendering code. Submit one 3D frame per requested in-game
// screenshot so queued SwiftShader work cannot starve the network loop.
const singleFrame = process.env.BROWSER_SINGLE_FRAME === '1'
declare global {
  interface Window {
    captureScene?: boolean
  }
}
const capture = async (name: string) => {
  if (singleFrame && name !== 'lobby' && name !== 'failure') {
    await page.evaluate(() => {
      window.captureScene = true
    })
    await page.waitForFunction(() => window.captureScene === false)
  }
  return page.screenshot({
    path: 'test-results/' + name + '.png',
    timeout: Number(process.env.BROWSER_WAIT_MS ?? 50000),
  })
}
// Inspect the final composited pixels, not just the existence of a HUD element.
// At the fixed training spawn, the central target has a light face. The old cap
// left only a few bright crosshair pixels here even though the camera had zoomed.
async function checkLens(type: 'standard' | 'precision') {
  const scope = page.locator('#scope[data-type="' + type + '"]')
  await scope.waitFor({ state: 'visible' })
  const area = await scope.boundingBox()
  assert(area && Math.abs(area.x + area.width / 2 - 576) < 1 && Math.abs(area.y + area.height / 2 - 360) < 1)
  const screenshot = await capture('aim-' + type)
  const lightFraction = await page.evaluate(async (png) => {
    const data = Uint8Array.from(atob(png), (c) => c.charCodeAt(0))
    const bitmap = await createImageBitmap(new Blob([data], { type: 'image/png' }))
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.drawImage(bitmap, bitmap.width / 2 - 14, bitmap.height / 2 - 14, 28, 28, 0, 0, 28, 28)
    bitmap.close()
    const pixels = ctx.getImageData(0, 0, 28, 28).data
    let light = 0
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 115 && pixels[i + 1] > 95) light++
    return light / (28 * 28)
  }, screenshot.toString('base64'))
  console.log(type, '렌즈 중앙 밝은 픽셀 비율', lightFraction.toFixed(3))
  assert(lightFraction > 0.25, '사격장 표적이 조준 화면 중앙에서 보이지 않음')
  return area.width
}
try {
  if (process.env.BROWSER_SOFTWARE === '1')
    await page.addInitScript(() => {
      localStorage.setItem('cross-prefs', JSON.stringify({ scale: 60, shadow: false, auto: false }))
    })
  if (singleFrame) {
    console.log('CPU diagnostic: 3D match presentation only at screenshot requests')
    await page.route('http://127.0.0.1:3001/assets/index-*.js', async (route) => {
      const response = await route.fetch()
      const js = await response.text()
      const draw = /[\w$]+\.render\(this\.scene,[\w$]+\)/g
      if (js.match(draw)?.length !== 1) {
        errors.push('Match renderer hook mismatch')
        return route.fulfill({ response })
      }
      const body = js.replace(draw, '(window.captureScene&&($&,window.captureScene=false))')
      await route.fulfill({ response, body })
    })
  }
  page.on('websocket', (ws) => {
    sockets++
    ws.on('close', () => console.log('Socket closed', sockets))
  })
  await page.goto('http://127.0.0.1:3001/')
  await page.waitForSelector('#status .ok')
  await capture('lobby')
  await page.click('#loadout')
  await page.click('#weapon-grid button:nth-child(8)')
  assert.equal(await page.textContent('#weapon-name'), '바나나 발사기')
  await page.click('#play')
  await page.click('#practice')
  await page.waitForSelector('#lock')
  await page.click('#lock')
  await page.waitForFunction(() => document.pointerLockElement !== null)
  await page.waitForSelector('#ammo strong:not(:empty)')
  await capture('practice')
  console.log('사격장 렌더링')
  const room = [...s.rooms.values()][0],
    p = room.players.get(1)!
  const right = { button: 'right' } as const
  await page.mouse.down(right)
  // Read the input on the server before the (potentially slow) GPU readback.
  // The server intentionally clears inputs after 16 silent ticks.
  const deadline = Date.now() + 5000
  while (!(p.flags & Key.Ads) && Date.now() < deadline) await page.waitForTimeout(10)
  assert(p.flags & Key.Ads)
  const standard = await checkLens('standard')
  console.log('캡처 후 최근 입력으로부터 경과한 서버 틱', room.state.tick - room.seats.get(1)!.last)
  await page.mouse.up(right)
  await page.waitForSelector('#scope', { state: 'hidden' })
  await page.keyboard.press('Digit3')
  await page.waitForFunction(() => document.querySelector('#ammo span')?.textContent === '저격총')
  await page.mouse.down(right)
  const precision = await checkLens('precision')
  assert(precision > 1.7 * standard)
  await page.keyboard.press('Digit5')
  await page.waitForFunction(() => document.querySelector('#ammo span')?.textContent === '권총')
  await page.waitForSelector('#scope', { state: 'hidden' })
  await page.keyboard.press('Digit1')
  await page.waitForSelector('#scope[data-type="standard"]')
  await page.mouse.up(right)
  await page.waitForSelector('#scope', { state: 'hidden' })
  await page.keyboard.down('w')
  await page.waitForTimeout(500)
  await page.keyboard.up('w')
  assert(p.z < 24)
  await page.mouse.down(right)
  await page.waitForSelector('#scope[data-type="standard"]')
  await page.mouse.down()
  await page.waitForTimeout(500)
  await page.mouse.up()
  await page.waitForFunction(() => Number(document.querySelector('#ammo strong')?.textContent) < 30)
  assert(p.ammo < 30)
  await page.keyboard.down('r')
  await page.waitForTimeout(200)
  await page.keyboard.up('r')
  await page.waitForSelector('#scope', { state: 'hidden' })
  await page.waitForFunction(() => document.querySelector('#ammo strong')?.textContent === '30')
  assert(p.reserve < 120)
  await page.waitForSelector('#scope[data-type="standard"]')
  await page.mouse.up(right)
  await page.waitForSelector('#scope', { state: 'hidden' })
  await page.keyboard.press('Digit8')
  await page.waitForFunction(() => document.querySelector('#ammo span')?.textContent === '바나나 발사기')
  await page.keyboard.press('Escape')
  await page.click('#leave')
  await page.waitForSelector('#playlist')
  assert.deepEqual(errors, [])
  console.log('로비→무기고→사격장→일반·저격 조준→이동→조준 발사→장전→교체→로비 통과')
} catch (e) {
  console.log({
    errors,
    rooms: s.rooms.size,
    sockets,
    state: await page.evaluate(() => ({
      locked: !!document.pointerLockElement,
      hud: document.querySelector('#ammo')?.textContent,
    })),
  })
  await capture('failure')
  throw e
} finally {
  await b.close()
  await s.close()
}
