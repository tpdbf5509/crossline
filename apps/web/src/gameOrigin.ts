// Only the public game origin is embedded in the static frontend. Never accept a
// target from an invitation, query string, storage or postMessage.
export function gameOrigin(value: string | undefined, page: string) {
  const target = value || page
  const url = new URL(target)
  if (
    target !== url.origin ||
    url.hostname.includes('*') ||
    !(
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        page.startsWith('http:') &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    )
  )
    throw Error('게임 서버 주소 설정 오류')
  return url.origin
}
