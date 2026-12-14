import { gameOrigin } from './gameOrigin.ts'
const base = gameOrigin(
  import.meta.env.MODE === 'practice' ? undefined : import.meta.env.VITE_GAME_SERVER_URL,
  location.origin,
)
export const endpoint = base.replace(/^http/, 'ws') + '/ws'
export const apiUrl = (path: '/api/config' | '/api/account' | '/health') => base + path
