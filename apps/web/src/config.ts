import { gameOrigin } from './gameOrigin.ts'
import { deployment } from './deployment.ts'
async function cloudSettings() {
  try {
    const res = await fetch(import.meta.env.BASE_URL + 'deployment.json', {
      cache: 'no-store',
      mode: 'same-origin',
      credentials: 'omit',
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw Error()
    return deployment(await res.json(), location.origin)
  } catch {
    return undefined
  }
}
const cloud = import.meta.env.MODE === 'cloud'
const settings = cloud ? await cloudSettings() : null
export const expectedAuth = settings?.auth
export const pending = cloud && !settings
export const badSettings = cloud && settings === undefined
export const practiceOnly = import.meta.env.MODE === 'practice' || pending
const base = gameOrigin(
  cloud ? settings?.game : practiceOnly ? undefined : import.meta.env.VITE_GAME_SERVER_URL,
  location.origin,
)
export const endpoint = base.replace(/^http/, 'ws') + '/ws'
export const apiUrl = (path: '/api/config' | '/api/account' | '/health') => base + path
