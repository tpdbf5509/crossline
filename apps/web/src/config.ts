// Only the current page's public origin. No server environment is injected.
export const endpoint = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'
