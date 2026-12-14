export function serverConfig(source: NodeJS.ProcessEnv) {
  const port = Number(source.SERVER_PORT || 3000)
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('SERVER_PORT 설정 오류')
  const production = source.NODE_ENV === 'production'
  const origins = (source.ALLOWED_ORIGINS || 'http://localhost:' + port + ',http://127.0.0.1:' + port)
    .split(',')
    .map((s) => s.trim())
  const serveWeb = source.SERVE_WEB !== '0' && !production
  const tlsProxy = source.TLS_PROXY === '1'
  const logSeconds = Number(source.LOG_INTERVAL_SECONDS || 30)
  if (!Number.isInteger(logSeconds) || logSeconds < 5 || logSeconds > 3600) throw Error('통계 주기 설정 오류')
  if (
    origins.some((s) => {
      try {
        const u = new URL(s)
        return (
          u.origin !== s ||
          !(
            u.protocol === 'https:' ||
            (!production &&
              u.protocol === 'http:' &&
              ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))
          ) ||
          u.hostname.includes('*')
        )
      } catch {
        return true
      }
    })
  )
    throw Error('허용할 웹 출처를 정확히 설정하세요.')
  if (production && (!tlsProxy || source.AUTH_ENABLED !== '1' || !source.ALLOWED_ORIGINS))
    throw Error('운영 환경은 TLS 프록시와 인증, HTTPS 출처가 필요합니다.')
  return { port, host: '127.0.0.1', origins, production, serveWeb, tlsProxy, logSeconds }
}
export const env = serverConfig(process.env)
