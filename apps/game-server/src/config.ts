const port = Number(process.env.SERVER_PORT || 3000)
export const env = {
  port,
  host: '127.0.0.1',
  origins: (process.env.ALLOWED_ORIGINS || 'http://localhost:' + port + ',http://127.0.0.1:' + port)
    .split(',')
    .map((s) => s.trim()),
  production: process.env.NODE_ENV === 'production',
}
