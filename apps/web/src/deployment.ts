// Public metadata only. Never take a backend URL from an invitation or browser storage.
export type Deployment = { game: string; auth: string }
export function deployment(value: unknown, page: string): Deployment | null {
  if (!value || typeof value !== 'object') throw Error('배포 설정 형식 오류')
  const { game, auth } = value as Deployment
  if (game === null && auth === null) return null
  if (
    typeof game !== 'string' ||
    typeof auth !== 'string' ||
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(auth) ||
    game === page ||
    game === auth
  )
    throw Error('배포 출처 오류')
  const u = new URL(game)
  const loopback = u.hostname === '127.0.0.1' && new URL(page).hostname === u.hostname
  if (
    u.origin !== game ||
    u.protocol !== 'https:' ||
    (!loopback &&
      (u.port ||
        !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(u.hostname) ||
        /\.(?:local|localhost|internal|invalid|test)$/.test(u.hostname)))
  )
    throw Error('게임 서버 HTTPS 주소 오류')
  return { game, auth }
}
export function checkProvider(auth: string, url: unknown, key: unknown) {
  if (url !== auth || typeof key !== 'string' || !/^sb_publishable_[\w-]+$/.test(key))
    throw Error('인증 서비스 설정 오류')
}
