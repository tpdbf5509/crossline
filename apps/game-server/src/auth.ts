import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose'
export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
export function authConfig() {
  if (process.env.AUTH_ENABLED !== '1') return null
  const url = process.env.SUPABASE_URL ?? '',
    key = process.env.SUPABASE_PUBLISHABLE_KEY ?? ''
  const database = process.env.DATABASE_URL ?? ''
  if (
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !/^sb_publishable_[\w-]+$/.test(key) ||
    !/^postgres(?:ql)?:\/\/[^?]+$/.test(database)
  )
    throw Error('개발용 Supabase 환경변수 형식 오류')
  return { url, key, database }
}
export class Identity {
  readonly issuer: string
  readonly getKey: JWTVerifyGetKey
  constructor(url: string, keys?: JWTVerifyGetKey) {
    this.issuer = url + '/auth/v1'
    this.getKey =
      keys ?? createRemoteJWKSet(new URL(this.issuer + '/.well-known/jwks.json'), { timeoutDuration: 3500 })
  }
  async verify(token: string) {
    if (typeof token !== 'string' || token.length > 6500) throw Error('token format')
    const { payload: p } = await jwtVerify(token, this.getKey, {
      issuer: this.issuer,
      audience: 'authenticated',
      algorithms: ['ES256', 'RS256'],
      requiredClaims: ['exp', 'iat', 'sub', 'session_id', 'role'],
    })
    if (
      !p.sub ||
      !uuid.test(p.sub) ||
      p.role !== 'authenticated' ||
      typeof p.session_id !== 'string' ||
      !uuid.test(p.session_id) ||
      !Number.isSafeInteger(p.iat) ||
      !Number.isSafeInteger(p.exp) ||
      p.exp! <= p.iat! ||
      p.iat! > Date.now() / 1000 + 30
    )
      throw Error('claims')
    return { uid: p.sub, session: p.session_id, issued: p.iat! * 1000, expires: p.exp! * 1000 }
  }
}
