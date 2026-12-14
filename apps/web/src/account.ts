import { checkProvider } from './deployment.ts'
import { apiUrl, practiceOnly, expectedAuth } from './config.ts'
import type { SupabaseClient } from '@supabase/supabase-js'
import { paintKeys, paints } from '../../../packages/game-config/index.ts'
import { setPaint } from './render.ts'
import { $, dialog, toast, prefs, close } from './ui.ts'

let client: SupabaseClient | undefined
let required = false
export const configuration = (async () => {
  if (practiceOnly) return
  const res = await fetch(apiUrl('/api/config'), {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(7500),
  })
  if (!res.ok) throw Error()
  const { url, key } = await res.json()
  if (expectedAuth) checkProvider(expectedAuth, url, key)
  if (!url) return
  required = true
  if (location.protocol !== 'https:') throw Error()
  const { createClient } = await import('@supabase/supabase-js')
  // OAuth across redirects requires the nonce. Keep access/refresh tokens in memory.
  const memory = new Map<string, string>()
  client = createClient(url, key, {
    auth: {
      flowType: 'pkce',
      detectSessionInUrl: true,
      storage: {
        getItem: (k) => (k.endsWith('-code-verifier') ? sessionStorage.getItem(k) : (memory.get(k) ?? null)),
        setItem: (k, v) => {
          if (k.endsWith('-code-verifier')) sessionStorage.setItem(k, v)
          else memory.set(k, v)
        },
        removeItem: (k) => {
          sessionStorage.removeItem(k)
          memory.delete(k)
        },
      },
    },
  })
  $('#account').hidden = false
  const { data } = await client.auth.getSession()
  if (!data.session) login()
})().catch(() => {
  required = true
  toast('인증 설정을 불러올 수 없습니다.')
})
export async function access() {
  await configuration
  if (!required) return null
  const session = (await client?.auth.getSession())?.data.session
  if (!session) throw Error('auth')
  return session.access_token
}
// Supabase may have rotated the access token already. The refresh token
// stays inside the SDK and is never passed to the game service.
export async function renewAccess(previous: string) {
  if (!client) throw Error('auth')
  const auth = client.auth
  const current = (await auth.getSession()).data.session
  if (!current) throw Error('auth')
  // expires_at can be reconstructed from rounded client time plus expires_in.
  // Compare the in-memory credential itself, never estimates from two clocks.
  if (current.access_token !== previous) return current.access_token
  const { data, error } = await auth.refreshSession()
  if (error || !data.session) throw Error('auth')
  return data.session.access_token
}
function login() {
  dialog(
    'SUPABASE AUTH',
    '계정으로 시작',
    '<p>개발 빌드는 이 창에만 세션을 유지합니다. 게스트는 창을 닫기 전에 Google 계정을 연결하세요.</p><input type="email" id="email" placeholder="이메일" autocomplete="email"><input type="password" id="pass" placeholder="비밀번호" autocomplete="current-password"><button class="primary" id="signin">로그인</button><div class="split"><button id="signup">이메일 가입</button><button id="guest">게스트</button></div><button class="choice" id="social">Google 로그인</button>',
    null,
  )
  const run = async (kind: string) => {
    if (!client) return
    const credentials = {
      email: $<HTMLInputElement>('#email').value.trim(),
      password: $<HTMLInputElement>('#pass').value,
    }
    $<HTMLInputElement>('#pass').value = ''
    try {
      if (kind === 'social') {
        const { error } = await client.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin },
        })
        if (error) throw error
        return
      }
      const { error, data } =
        kind === 'guest'
          ? await client.auth.signInAnonymously()
          : kind === 'signup'
            ? await client.auth.signUp(credentials)
            : await client.auth.signInWithPassword(credentials)
      if (error) throw error
      if (!data.session) {
        toast('메일의 인증 절차를 완료한 뒤 로그인하세요.')
        return
      }
      close()
      window.dispatchEvent(new Event('crossline-login'))
    } catch {
      toast('인증 실패 · 입력값과 계정 설정을 확인하세요.')
    }
  }
  for (const k of ['signin', 'signup', 'guest', 'social']) $('#' + k).onclick = () => void run(k)
}
type Data = {
  prize?: string
  boxes: { box_id: string }[]
  achievements: { achievement_id: string }[]
  chances: { item_id: string }[]
  profile: { display_name: string; xp: number; coins: string; tokens: string; level: number }
  history: {
    mode: string
    match_id: string
    kills: number
    deaths: number
    assists: number
    won: boolean
    others: { id: string; name: string }[]
  }[]
  offers: { item_id: string; price: number; currency: string }[]
  inventory: { item_id: string; asset_id: string; slot: string }[]
  friends: { user_id: string; display_name: string; incoming: boolean; status: string }[]
}
async function api(body: object): Promise<Data> {
  const token = await access()
  if (!token) throw Error()
  const res = await fetch(apiUrl('/api/account'), {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw Error()
  return res.json()
}
function button(text: string, click: () => void) {
  const b = document.createElement('button')
  b.textContent = text
  b.className = 'choice'
  b.onclick = click
  $('#body').append(b)
}
function info(text: string) {
  const p = document.createElement('p')
  p.textContent = text
  $('#body').append(p)
}
async function panel(body: object = { action: 'account', name: prefs.name }) {
  if (!client) return
  try {
    const data = await api(body)
    const user = (await client.auth.getSession()).data.session?.user
    if (!user) return login()
    const p = data.profile
    setPaint(paints[paintKeys.indexOf(data.inventory.find((o) => o.slot === 'paint')?.asset_id ?? '')])
    if (data.prize) toast('획득 · ' + data.prize)
    dialog('ACCOUNT · LEVEL ' + p.level, p.display_name, '')
    info(p.xp + ' XP　·　' + p.coins + ' 코인　·　' + p.tokens + ' 토큰')
    const back = () => void panel()
    if (user.is_anonymous)
      button('게스트 계정에 Google 연결', async () => {
        const { error } = await client!.auth.linkIdentity({
          provider: 'google',
          options: { redirectTo: location.origin },
        })
        if (error) toast('연결 실패 · 현재 게스트 계정을 유지합니다.')
      })
    if (data.achievements.length) info('업적 · ' + data.achievements.map((a) => a.achievement_id).join(', '))
    if (data.boxes.length)
      button('무료 상자 · ' + data.boxes.length, () => {
        dialog('REWARD', '무료 상자', '', back)
        info(data.chances.map((c) => c.item_id).join(', '))
        info('각 아이템 확률 1 / ' + data.chances.length + ' · 중복 시 50 코인')
        button('상자 열기', () => void panel({ action: 'open', box: data.boxes[0].box_id }))
      })
    button('최근 경기 · 신고', () => {
      dialog('HISTORY', '최근 경기', '', back)
      if (!data.history.length) info('기록된 경기가 없습니다.')
      for (const m of data.history)
        button(
          m.mode +
            ' · ' +
            (m.won ? '승리' : '승리 없음') +
            ' · ' +
            [m.kills, m.deaths, m.assists].join(' / '),
          () => {
            dialog(
              'REPORT',
              '참가자 신고',
              '<input id="reason" maxlength="500" placeholder="신고 사유">',
              back,
            )
            for (const q of m.others ?? [])
              button(
                q.name + ' 신고',
                () =>
                  void panel({
                    action: 'report',
                    target: q.id,
                    match: m.match_id,
                    reason: $<HTMLInputElement>('#reason').value,
                  }),
              )
          },
        )
    })
    button('친구 · ' + data.friends.length, () => {
      dialog('FRIENDS', '친구 관리', '<input placeholder="친구 ID" id="target">', back)
      button('내 ID 복사', async () => {
        try {
          await navigator.clipboard.writeText(user.id)
          toast('복사했습니다.')
        } catch {
          toast('클립보드 접근 실패')
        }
      })
      button(
        '친구 요청 보내기',
        () => void panel({ action: 'friend', op: 'request', target: $<HTMLInputElement>('#target').value }),
      )
      for (const f of data.friends) {
        const accept = f.incoming && f.status === 'pending'
        button(
          f.display_name + ' · ' + (accept ? '수락' : f.status === 'pending' ? '요청 취소' : '삭제'),
          () => void panel({ action: 'friend', target: f.user_id, op: accept ? 'accept' : 'remove' }),
        )
      }
    })
    button('오늘의 상점 · 보관함', () => {
      dialog('SHOP', '오늘의 상점', '', back)
      if (!data.offers.length) info('등록된 상품이 없습니다.')
      for (const offer of data.offers) {
        if (data.inventory.some((o) => o.item_id === offer.item_id)) continue
        button(offer.item_id + ' · ' + offer.price + ' ' + offer.currency, () => {
          dialog('SHOP', '게임 재화로 구매할까요?', '', back)
          info(offer.item_id + ' · ' + offer.price + ' ' + offer.currency)
          button(
            '구매 확정',
            () => void panel({ action: 'purchase', item: offer.item_id, request: crypto.randomUUID() }),
          )
        })
      }
      info('보관함 · ' + data.inventory.length)
      for (const item of data.inventory)
        button(
          item.item_id + (item.slot ? ' · 장착 중' : ' · 장착'),
          () => void panel({ action: 'equip', item: item.item_id }),
        )
    })
    button('버그 신고', () => {
      dialog(
        'BUG REPORT',
        '버그 신고',
        '<input id="bug" maxlength="2000" placeholder="개인정보를 제외한 재현 방법">',
        back,
      )
      button('전송', () => void panel({ action: 'bug', description: $<HTMLInputElement>('#bug').value }))
    })
    if (!user.is_anonymous)
      button('로그아웃', async () => {
        const { error } = await client!.auth.signOut({ scope: 'local' })
        if (error) toast('로그아웃 실패')
        else {
          setPaint(undefined)
          login()
        }
      })
  } catch {
    toast('계정 요청에 실패했습니다. 연결과 권한을 확인하세요.')
  }
}
$('#account').onclick = () => void panel()
