import { waitingRoom, countdownLabel, type RoomInfo } from './custom.ts'
import { ReceiveWatch } from './connection.ts'
import { LocalMotion, Playback, follow, turn, advanceClock, blendPose } from './motion.ts'
import { Highlights } from './replay.ts'
import { access, renewAccess } from './account.ts'
import {
  colliderHash,
  defaults,
  gear,
  idle,
  HZ,
  HP,
  Key as K,
  maps,
  propNames,
  vehicles,
  handling,
  chaos,
  type Objective,
  teamGame,
  itemSpots,
  station,
  controlPoints,
  VERSION,
  mapVersion,
  type Input,
} from '../../../packages/game-config/index.ts'
import { Arena, spawn, ready, type Player } from '../../../packages/simulation/index.ts'
import { message, pack, decode, type Frame } from '../../../packages/protocol/index.ts'
import { prefs, toast, dialog, $, close, settings } from './ui.ts'
import { View, type Member } from './view.ts'
import { loadSchool } from './campus/assets.ts'
import { renderer, canvas, switchTab, partyModels } from './render.ts'
import { tone, music, fanfare } from './audio.ts'
import { endpoint } from './config.ts'
type Rule = typeof defaults & { private: boolean; practice: boolean; teamSize?: 2 | 5 }
type Stats = Pick<Player, 'id' | 'team' | 'kills' | 'deaths' | 'assists'>
type Join = { name?: string; action?: string; weapon?: number; skin?: number; [key: string]: unknown }
type Session = RoomInfo & {
  active: boolean
  movement: LocalMotion
  playback: Playback
  clips: Highlights
  objective: Objective
  opts: Join
  socket: WebSocket | import('./practice.ts').Practice
  seq: number
  ack: number
  pending: Input[]
  token: string
  code: string
  id: number
  rules: Rule
  frames: Map<number, Frame>
  latest?: Frame
  at: number
  history: Frame[]
  arena: Arena
  view: View
  self?: Player
  members: Member[]
  host: number
  director: number
  paused: boolean
  ended: boolean
  reconnect: number
  attempts: number
  watch: ReceiveWatch
  pingAt: number
  ping: number
  cool: number
  retry: number
  yaw: number
  pitch: number
  keys: number
  weapon: number
  teamChat: boolean
  muted: Set<number>
  follow: number
  free: Player
  replay?: { id: number; start: number; frames: Frame[] }
  noticeUntil: number
}
let game: Session | undefined
const say = $<HTMLInputElement>('#say')
const post = (g: Session, type: string, content: object = {}) => {
  if (g.socket?.readyState === 1) g.socket.send(message(type, content))
}
function label(g: Session, id: number) {
  return g.members.find((s) => s.id === id)?.name ?? (g.rules.practice ? '표적 ' + (id - 1) : '참가자 ' + id)
}
function spectating(g: Session) {
  return !!g.members.find((s) => s.id === g.id)?.spec
}
function notice(g: Session, text: string) {
  $('#notice').textContent = text
  g.noticeUntil = performance.now() + 1650
}
function line(id: string, text: string, max: number) {
  const parent = $(id),
    node = document.createElement('div')
  node.textContent = text
  parent.append(node)
  if (parent.childElementCount > max) parent.firstElementChild?.remove()
  setTimeout(() => node.remove(), 6200)
}
function scoreboard(g: Session, el: HTMLElement, stats: Stats[]) {
  const table = document.createElement('table')
  table.innerHTML = '<tr><th>플레이어</th><th>처치</th><th>사망</th><th>도움</th></tr>'
  for (const p of stats.sort((a, b) => b.kills - a.kills)) {
    const tr = table.insertRow()
    for (const v of [label(g, p.id), p.kills, p.deaths, p.assists]) tr.insertCell().textContent = String(v)
    tr.style.color = teamGame(g.rules.mode)
      ? p.team
        ? '#ff8391'
        : '#79c2ff'
      : p.id === g.id
        ? '#ffdf24'
        : '#fff'
  }
  el.replaceChildren(table)
}
function reset(g: Session) {
  g.keys = 0
  $('#board').hidden = true
}
function exit() {
  const g = game
  if (!g) return
  game = undefined
  $('#modal').classList.remove('result')
  clearTimeout(g.retry)
  post(g, 'leave')
  g.socket?.close()
  g.arena.free()
  g.view.dispose()
  document.exitPointerLock()
  close()
  switchTab(false)
  $('#hud').hidden = true
  $('#stage').hidden = $('#lobby').hidden = false
  for (const id of ['#notice', '#prompt', '#messages', '#feed']) $(id).replaceChildren()
  say.hidden = true
  reset(g)
}
function result(g: Session, stats: Stats[], blue: number, red: number, winner: number) {
  g.ended = true
  reset(g)
  document.exitPointerLock()
  $('#hud').hidden = true
  $('#modal').classList.add('result')
  g.view.lineup(
    stats
      .filter((p) =>
        teamGame(g.rules.mode)
          ? blue === red || p.team === +(red > blue)
          : winner
            ? p.id === winner
            : p.kills === Math.max(...stats.map((q) => q.kills)),
      )
      .map((p) => p.id),
    g.members,
    g.latest?.players,
  )
  const best = Math.max(...stats.map((s) => s.kills)),
    player = stats.find((p) => p.id === g.id)
  const tied =
    g.rules.mode === 'royale'
      ? !winner
      : teamGame(g.rules.mode)
        ? blue === red
        : stats.filter((p) => p.kills === best).length > 1
  const won =
    g.rules.mode === 'royale'
      ? winner === g.id
      : teamGame(g.rules.mode)
        ? player?.team
          ? red > blue
          : blue > red
        : player?.kills === best
  const title = spectating(g) ? '경기 종료' : tied ? '무승부' : won ? '승리' : '패배'
  dialog(
    'MATCH RESULT',
    title,
    '<div id="stats"></div><button id="again" class="primary">다음 경기 빠른 매칭</button><button class="choice" id="return">로비로 돌아가기</button>',
    null,
  )
  scoreboard(g, $('#stats'), stats)
  $('#return').onclick = exit
  $('#again').onclick = () => {
    exit()
    void connect({
      ...defaults,
      mode: g.rules.mode,
      name: prefs.name,
      weapon: prefs.weapon,
      skin: prefs.skin,
      action: 'quick',
      hash: colliderHash,
      mapVersion,
    })
  }
  for (const clip of [g.clips.best, g.clips.funny])
    if (clip) {
      const button = document.createElement('button')
      button.className = 'choice'
      button.textContent = '▷  ' + clip.caption + '  ·  ' + label(g, clip.focus)
      button.onclick = () => {
        $('#modal').hidden = true
        g.clips.play(clip, () => {
          $('#modal').hidden = false
        })
      }
      $('#stats').after(button)
    }
  fanfare(won)
}
async function lock() {
  const g = game
  if (!g || g.ended) return
  close()
  say.hidden = true
  try {
    try {
      await canvas.requestPointerLock({ unadjustedMovement: true })
    } catch (error) {
      if (
        !(error instanceof DOMException && error.name === 'NotSupportedError') &&
        !(error instanceof TypeError)
      )
        throw error
      await canvas.requestPointerLock()
    }
  } catch {
    if (game === g && document.pointerLockElement !== canvas) {
      menu(g)
      toast('PC 브라우저에서 화면을 클릭해 마우스 잠금을 허용하세요.')
    }
  }
}
function menu(g: Session) {
  if (game !== g || g.ended || g.reconnect) return
  reset(g)
  if (g.rules.teamSize && !g.active) {
    waitingRoom(g, (type, data) => post(g, type, data), exit, lock)
    return
  }
  const spec = spectating(g),
    control = g.host === g.id || g.director === g.id
  const privateMatch = g.rules.private && !g.rules.practice
  let buttons = ''
  if (privateMatch) {
    if (control)
      buttons =
        g.active || g.latest?.phase
          ? '<button id="pause" class="choice">' + (g.paused ? '경기 재개' : '일시 정지') + '</button>'
          : '<button class="choice" id="start">경기 시작 · 2인 이상 준비 필요</button>'
    else if (!spec && !g.active && !g.latest?.phase)
      buttons = '<button class="choice" id="ready">준비 전환</button>'
  }
  dialog(
    maps[g.rules.map],
    g.rules.practice ? '개인 사격장' : spec ? '관전 모드' : '경기 메뉴',
    (g.rules.practice
      ? '<p>숫자 1 ~ 0으로 무기를 바꾸고 표적을 맞혀 보세요.</p>'
      : '<button class="choice" id="copy">방 코드 ' + g.code + '　 복사</button><div id="members"></div>') +
      buttons +
      '<button class="primary" id="lock">' +
      (spec ? '관전하기' : '플레이') +
      '</button><div class="split"><button id="cfg">설정</button><button id="leave">나가기</button></div>',
    null,
  )
  $('#lock').onclick = lock
  $('#cfg').onclick = () => settings(() => menu(g))
  $('#leave').onclick = exit
  if ($('#copy')) $('#copy').onclick = () => copy(g)
  for (const cmd of ['pause', 'ready', 'start']) if ($('#' + cmd)) $('#' + cmd).onclick = () => post(g, cmd)
  members(g)
}
function members(g: Session) {
  if (!$('#members')) return
  $('#members').replaceChildren(
    ...g.members.map((s) => {
      const b = document.createElement('button')
      b.textContent =
        (s.id === g.host ? '★ ' : s.id === g.director ? '감독 ' : s.spec ? '관전 ' : '') +
        s.name +
        (!s.online ? ' · 연결 끊김' : s.ready ? ' · 준비' : '')
      if (g.host === g.id && s.spec && g.rules.private) {
        b.textContent += ' · 감독 지정'
        b.onclick = () => post(g, 'director', { target: s.id })
      } else if (s.id !== g.id) {
        b.textContent += g.muted.has(s.id) ? ' · 차단 해제' : ' · 채팅 차단'
        b.onclick = () => {
          if (g.muted.has(s.id)) g.muted.delete(s.id)
          else g.muted.add(s.id)
          members(g)
        }
      }
      return b
    }),
  )
}
async function copy(g: Session) {
  try {
    await navigator.clipboard.writeText(g.code)
    toast('방 코드를 복사했습니다.')
  } catch {
    toast('방 코드  ' + g.code)
  }
}
function disconnect(g: Session) {
  if (game !== g || g.ended) return
  if (!g.token) {
    exit()
    toast('서버에 연결하지 못했습니다.')
    return
  }
  const now = performance.now()
  if (!g.reconnect) g.reconnect = now
  reset(g)
  document.exitPointerLock()
  const delay = Math.min(8000, 500 * 2 ** g.attempts++)
  if (now - g.reconnect + delay >= 60000) {
    exit()
    toast('재접속 시간이 만료되었습니다.')
    return
  }
  dialog('RECONNECT', '연결 복구 중', '<button class="choice">로비로 나가기</button>', null)
  $('#body button').onclick = exit
  g.retry = window.setTimeout(() => open(g), delay)
}
const socketAccess = new WeakMap<WebSocket, string>()
function authenticate(ws: WebSocket, token: string) {
  if (ws.readyState !== WebSocket.OPEN) return
  socketAccess.set(ws, token)
  ws.send(message('auth', { token, name: prefs.name }))
}
// Always reply on the requesting socket, even if a party launched while
// the SDK was refreshing. Never send credentials to a replacement socket.
async function renew(ws: WebSocket) {
  const previous = socketAccess.get(ws)
  if (!previous) return
  try {
    const token = await renewAccess(previous)
    if (ws.readyState !== WebSocket.OPEN) return
    socketAccess.set(ws, token)
    ws.send(message('renew', { token }))
  } catch {
    if (ws.readyState === WebSocket.OPEN)
      toast('로그인 갱신을 확인하지 못했습니다. 만료 시 연결을 복구합니다.')
  }
}
async function open(g: Session, partyWs?: WebSocket) {
  const practice =
    import.meta.env.MODE === 'practice' ? await import('./practice.ts').catch(() => null) : null
  if (game !== g) return
  if (import.meta.env.MODE === 'practice' && !practice) {
    game = undefined
    g.arena.free()
    g.view.dispose()
    close()
    toast('사격장 파일을 불러오지 못했습니다.')
    return
  }
  const ws = (g.socket = practice ? new practice.Practice() : (partyWs ?? new WebSocket(endpoint)))
  ws.binaryType = 'arraybuffer'
  g.watch.received(performance.now())
  const hello = () =>
    g.token ? post(g, 'resume', { token: g.token, code: g.code }) : post(g, 'join', g.opts)
  if (partyWs) hello()
  ws.onopen = async () => {
    try {
      const token = await access()
      if (game !== g || g.socket !== ws) return
      if (token && ws instanceof WebSocket) authenticate(ws, token)
      else hello()
    } catch {
      if (game === g) {
        exit()
        toast('계정 로그인이 필요합니다.')
      }
    }
  }
  ws.onclose = (e) => {
    if (game !== g || g.socket !== ws || g.ended) return
    if ([4000, 4001, 4003, 4008].includes(e.code)) {
      exit()
      toast('경기가 끝났거나 세션이 종료되었습니다.')
      return
    }
    disconnect(g)
  }
  ws.onmessage = (e) => {
    if (game !== g || g.socket !== ws || g.ended) return
    g.watch.received(performance.now())
    if (typeof e.data !== 'string') {
      const frame = decode(new Uint8Array(e.data), g.frames)
      if (!frame) {
        g.ack = 0
        return
      }
      if (g.countdown) countdownLabel(g.countdown, frame.tick)
      g.latest = frame
      g.ack = frame.tick
      g.at = performance.now()
      g.history.push(frame)
      if (g.history.length > 320) g.history.shift()
      // Practice already produced an exact pose. Never rewind it to an older quantised snapshot.
      if ('localPose' in ws) return
      const p = frame.players.get(g.id)
      const previous = g.self?.team === p?.team ? g.self : undefined
      if (!p) return
      if (!previous || (!previous.hp && p.hp)) g.replay = undefined
      g.pending = g.pending.filter((i) => i.seq > frame.ack)
      g.self = { ...p }
      if (!g.paused) for (const i of g.pending) g.arena.move(g.self, i, frame.players.values())
      follow(g, previous, g.self)
      if (previous) g.movement.correct(previous, g.self)
      return
    }
    const m = JSON.parse(e.data)
    if (m.v !== VERSION) return
    switch (m.type) {
      case 'renewSession':
        if (ws instanceof WebSocket) void renew(ws)
        break
      case 'authorized':
        hello()
        break
      case 'error':
        if (!g.token || g.reconnect) exit()
        toast(m.reason)
        break
      case 'welcome':
        if (m.rules.weather !== g.opts.weather || m.rules.map !== g.opts.map) {
          g.view.dispose()
          g.arena.free()
          g.arena = new Arena(m.rules.map)
          g.view = new View(m.rules.weather, m.rules.map)
          g.opts.weather = m.rules.weather
          g.opts.map = m.rules.map
        }
        Object.assign(g, {
          objective: m.objective,
          id: m.id,
          code: m.code,
          token: m.token,
          rules: m.rules,
          active: false,
          countdown: 0,
          prepared: false,
          selected: undefined,
          seq: m.seq,
          ack: 0,
          pending: [],
          self: undefined,
          movement: new LocalMotion(),
          playback: new Playback(),
          attempts: 0,
          reconnect: 0,
        })
        g.frames.clear()
        g.history = []
        g.replay = undefined
        for (const item of m.props) g.view.prop(item)
        for (const [i, b] of g.arena.blocks.entries())
          if (b.kind === 'door') {
            const open = m.doors.includes(i)
            g.arena.door(i, open)
            g.view.court.breakable.get(i)!.visible = !open
          }
        g.arena.parking(m.cars)
        for (const c of m.cars) g.view.car(c)
        for (const id of m.broken) {
          g.arena.break(id)
          g.view.break(id, false)
        }
        for (const o of m.puddles) g.view.puddle(o)
        $('#lobby').hidden = $('#stage').hidden = true
        $('#hud').hidden = false
        $('#code').textContent = g.rules.practice
          ? 'ESC  메뉴    ·    1 ~ 0  무기 변경'
          : '방 코드  ' + g.code + '　 ·　 ESC 메뉴'
        $('#code').onclick = () => copy(g)
        menu(g)
        break
      case 'roster': {
        const changed = g.director !== m.director || g.paused !== m.paused || g.host !== m.host
        g.members = m.seats
        g.host = m.host
        g.director = m.director
        g.paused = m.paused
        g.active = !!m.phase
        g.countdown = m.countdown
        g.prepared = m.prepared
        g.selected = undefined
        if (g.rules.teamSize && !g.active && !g.countdown && document.pointerLockElement)
          document.exitPointerLock()
        if ($('#teams') || (changed && $('#lock'))) menu(g)
        else members(g)
        break
      }
      case 'start':
        g.active = true
        g.countdown = 0
        if ($('#teams')) menu(g)
        notice(g, '경기 시작!')
        if ($('#lock'))
          setTimeout(() => {
            if ($('#lock') && game === g) menu(g)
          }, 180)
        break
      case 'pong':
        g.ping = Math.round(performance.now() - m.t)
        break
      case 'chat':
        if (!g.muted.has(m.id)) line('#messages', (m.team ? '[팀] ' : '') + label(g, m.id) + '  ' + m.text, 5)
        break
      case 'trail':
        g.view.shot(m.o, m.end, 0, true, -1)
        if (m.bounce) tone(1515, 0.19, 0.08, 'sine', m.o)
        break
      case 'shot':
        if ('localPose' in ws && m.from === g.id) g.view.localFire(m.weapon)
        if (m.from === g.id) g.view.cycling = m.weapon
        g.clips.shot(m)
        g.view.shot(m.o, m.end, m.weapon, m.from === g.id, m.wall)
        break
      case 'objective':
        g.objective = m.data
        break
      case 'door':
        g.arena.door(m.id, m.open)
        g.view.court.breakable.get(m.id)!.visible = !m.open
        tone(185)
        break
      case 'prop':
        g.view.prop(m.item)
        if (!m.item.owner && !m.item.air) tone(124)
        break
      case 'foam':
        g.view.foam(m.o, m.v)
        break
      case 'vehicle':
        g.arena.parking([m.car])
        g.view.car(m.car)
        tone(276)
        break
      case 'burst':
        g.view.burst(m.o, m.weapon)
        break
      case 'break':
        g.arena.break(m.id)
        g.view.break(m.id)
        break
      case 'hit':
        if (m.from === g.id) {
          g.view.mark = 1
          $('#hit').style.color = m.head ? '#ff3759' : '#ffffff'
          tone(m.head ? 1240 : 770, 0.098, 0.24)
        }
        if (m.to === g.id) g.view.hurt = 1
        break
      case 'kill':
        g.clips.record(g.history, m)
        line('#feed', label(g, m.from) + '　›　' + label(g, m.to), 4)
        if (m.from === g.id)
          notice(g, m.kind === 'sneak' ? '기습 성공!' : m.streak > 1 ? m.streak + ' 연속 처치!' : '처치!')
        if (m.to === g.id) g.replay = { id: m.from, start: performance.now(), frames: g.history.slice(-88) }
        break
      case 'result':
        result(g, m.stats, m.blue, m.red, m.winner)
    }
  }
}
let partySocket: WebSocket | undefined
let myIndex = -1,
  partyCode = ''
let groupNames: string[] = []
function clearParty() {
  partySocket = undefined
  myIndex = -1
  partyCode = ''
  groupNames = []
  partyModels([])
  $('#party span').textContent = '파티'
}
function partyMenu() {
  if (partySocket) {
    dialog(
      'PARTY',
      '파티 · ' + partyCode,
      '<p id="partyMembers"></p><p>파티장이 빠른 매칭이나 방 만들기를 선택하면 전원이 같은 방에 입장합니다. 팀은 자동 배정됩니다.</p><button class="primary" id="invite">초대 코드 복사</button><button class="choice" id="quitParty">파티 나가기</button>',
    )
    $('#partyMembers').textContent = '★ ' + groupNames.join(' · ')
    $('#invite').onclick = async () => {
      try {
        await navigator.clipboard.writeText(partyCode)
        toast('파티 코드를 복사했습니다.')
      } catch {
        toast('파티 코드 ' + partyCode)
      }
    }
    $('#quitParty').onclick = () => {
      partySocket?.close()
      clearParty()
      close()
    }
    return
  }
  dialog(
    'PARTY',
    '파티',
    '<button class="primary" id="createParty">파티 만들기</button><p>또는 초대 코드로 참가하세요.</p><input id="inviteCode" maxlength="7" placeholder="파티 코드 7자리"><button class="choice" id="acceptParty">참가</button>',
  )
  const join = (create: boolean) => {
    const code = $<HTMLInputElement>('#inviteCode').value.trim().toUpperCase()
    close()
    const ws = (partySocket = new WebSocket(endpoint))
    const request = () => ws.send(message('party', { create, code, name: prefs.name, skin: prefs.skin }))
    ws.onopen = async () => {
      try {
        const token = await access()
        if (token) authenticate(ws, token)
        else request()
      } catch {
        ws.close()
        toast('로그인이 필요합니다.')
      }
    }
    ws.onclose = () => {
      if (ws === partySocket) {
        clearParty()
        toast('파티 연결이 종료됐습니다.')
      }
    }
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data)
      if (m.v !== VERSION) return
      if (m.type === 'renewSession') void renew(ws)
      if (m.type === 'authorized') request()
      if (m.type === 'error') {
        toast(m.reason)
        ws.close()
        clearParty()
      }
      if (m.type === 'launch')
        void connect(
          {
            ...defaults,
            name: prefs.name,
            action: 'code',
            code: m.code,
            weapon: prefs.weapon,
            skin: prefs.skin,
            mapVersion,
            hash: colliderHash,
          },
          true,
        )
      if (m.type === 'party') {
        const first = myIndex === -1
        partyCode = m.code
        myIndex = m.index
        groupNames = m.members.map((s: Member) => s.name)
        $('#party span').textContent = '파티 ' + groupNames.length + ' / 5'
        partyModels(m.members.filter((_: Member, i: number) => i !== myIndex).map((s: Member) => s.skin))
        if (first || $('#partyMembers')) partyMenu()
      }
    }
  }
  $('#createParty').onclick = () => join(true)
  $('#acceptParty').onclick = () => join(false)
}
$('#party').onclick = partyMenu
export async function connect(opts: Join, launch = false) {
  if (game) return
  if (partySocket && !launch && (myIndex !== 0 || !['quick', 'create'].includes(String(opts.action)))) {
    toast('파티장이 매칭 또는 방 만들기를 시작하세요.')
    return
  }
  dialog('MATCHMAKING', '훈련장 연결 중', '<button class="choice" id="cancel">취소</button>', null)
  $('#cancel').onclick = () => {
    exit()
    close()
  }
  try {
    // A code join can resolve to any server map. Resolve its art before the handshake.
    const needsSchool = opts.action === 'code' || Number(opts.map ?? 0) === 0
    await Promise.all([ready, needsSchool ? loadSchool(renderer) : undefined])
  } catch {
    if ($('#cancel')) {
      close()
      toast('경기장 리소스를 불러올 수 없습니다. 연결을 확인하고 다시 시도하세요.')
    }
    return
  }
  if (!$('#cancel') || game) return
  const g = {
    movement: new LocalMotion(),
    playback: new Playback(),
    clips: new Highlights(),
    opts,
    seq: 0,
    ack: 0,
    pending: [],
    token: '',
    code: '',
    id: 0,
    rules: defaults,
    frames: new Map(),
    history: [],
    at: 0,
    arena: new Arena(Number(opts.map ?? 0)),
    view: new View(Number(opts.weather ?? 0), Number(opts.map ?? 0)),
    members: [],
    host: 0,
    director: 0,
    paused: false,
    ended: false,
    reconnect: 0,
    attempts: 0,
    watch: new ReceiveWatch(),
    pingAt: 0,
    ping: 0,
    cool: 0,
    retry: 0,
    yaw: 0,
    pitch: 0,
    keys: 0,
    weapon: prefs.weapon,
    teamChat: false,
    muted: new Set(),
    follow: 0,
    free: { ...spawn(0, 0), y: 5 },
    noticeUntil: 0,
  } as unknown as Session
  game = g
  const existing = partySocket
  clearParty()
  open(g, existing)
}
function input(g: Session, now: number) {
  if (g.ended || !g.socket) return
  if (import.meta.env.MODE !== 'practice' && g.socket.readyState <= 1) {
    const state = g.watch.check(now)
    if (state === 'expired') g.socket.close()
    if (state === 'probe' && g.token && !g.reconnect && g.socket.bufferedAmount <= 8192) {
      post(g, 'ping', { t: now })
      g.pingAt = now
    }
    if (state !== 'live') return
  }
  if (!g.token || g.reconnect || g.socket.readyState !== 1 || g.socket.bufferedAmount > 8192) return
  if (now - g.pingAt > 1000) {
    post(g, 'ping', { t: now })
    g.pingAt = now
  }
  if (g.rules.teamSize && !g.active) return
  const i: Input = { seq: ++g.seq, ack: g.ack, yaw: g.yaw, pitch: g.pitch, keys: g.keys, weapon: g.weapon }
  g.socket.send(pack(i))
  if ('localPose' in g.socket) {
    const p = g.socket.localPose()
    if (!p) return
    if (g.self) g.movement.previous = { p: g.self, at: now }
    if (!g.self || (!g.self.hp && p.hp)) g.replay = undefined
    follow(g, g.self, p)
    g.self = p
    return
  }
  if (!g.self || g.paused) return
  if (g.pending.length < 64) {
    const before = { ...g.self }
    g.movement.previous = { p: before, at: now }
    g.pending.push(i)
    g.arena.move(g.self, i, g.latest?.players.values())
    follow(g, before, g.self)
  }
  const p = g.self
  if (
    p.hp &&
    !p.heldBy &&
    ![...g.view.items.values()].some((a) => a.data.owner === p.id) &&
    !p.ride &&
    !p.reload &&
    p.stance !== 3 &&
    i.keys & (K.Fire | K.Melee) &&
    now >= g.cool
  ) {
    const w = i.keys & K.Melee ? 8 : p.weapon
    if (!gear[w].mag || p.ammo || g.latest?.chaos === 2) {
      g.cool = now + (gear[w].delay * 1000) / HZ
      g.view.localFire(w)
    }
  }
}
let next = 0
function sample() {
  const now = performance.now()
  const g = game
  next = g ? advanceClock(next, now, (at) => input(g, at)) : 0
  window.setTimeout(sample, game ? Math.max(1, next - performance.now()) : 100)
}
sample()
function change(code: string, down: boolean) {
  const g = game
  if (!g || document.pointerLockElement !== canvas || !say.hidden) return
  const index = prefs.keys.indexOf(code)
  if (index >= 0) {
    if (down) g.keys |= 1 << index
    else g.keys &= ~(1 << index)
  }
}
window.addEventListener('mousedown', (e) => change('Mouse' + e.button, true))
window.addEventListener('mouseup', (e) => change('Mouse' + e.button, false))
window.addEventListener('contextmenu', (e) => {
  if (game) e.preventDefault()
})
document.addEventListener('visibilitychange', () => {
  next = 0
  if (game && document.hidden) reset(game)
})
window.addEventListener('blur', () => {
  if (game) reset(game)
})
document.addEventListener('pointerlockchange', () => {
  const g = game
  if (g && !document.pointerLockElement) {
    reset(g)
    say.hidden = true
    if (!g.ended && !g.reconnect && g.token) menu(g)
  }
})
window.addEventListener('mousemove', (e) => {
  const g = game
  if (!g || document.pointerLockElement !== canvas || !say.hidden) return
  const ride = !!g.self?.ride
  const aiming = !ride && !!(g.keys & K.Ads) && !g.self?.reload
  turn(g, e.movementX, e.movementY, prefs.lookSpeed * (aiming ? prefs.ads / 100 : 1), ride)
})
window.addEventListener('keydown', (e) => {
  const g = game
  if (!g) return
  if (e.code === 'Escape' && g.clips.playing) {
    g.clips.playing.done()
    g.clips.playing = undefined
    return
  }
  if (document.pointerLockElement !== canvas) return
  if (e.code === 'Enter') {
    e.preventDefault()
    if (say.hidden) {
      reset(g)
      say.hidden = false
      say.focus()
    } else {
      if (say.value.trim()) post(g, 'chat', { text: say.value.trim(), team: g.teamChat })
      say.hidden = true
      say.value = ''
      say.blur()
    }
    return
  }
  if (e.code === 'Tab') {
    e.preventDefault()
    if (!say.hidden) {
      g.teamChat = !g.teamChat
      say.placeholder = g.teamChat ? '팀 채팅' : '전체 채팅'
    } else if (g.latest) {
      $('#board').hidden = false
      scoreboard(g, $('#board'), [...g.latest.players.values()])
    }
    return
  }
  if (!say.hidden) return
  if (e.code === 'Escape') {
    document.exitPointerLock()
    return
  }
  if (/^Digit/.test(e.code)) {
    const w = (Number(e.code.slice(-1)) + 9) % 10
    if (spectating(g)) g.follow = Number(e.code.slice(-1))
    else if (!g.latest?.phase || g.rules.practice || !g.self?.hp) g.weapon = w
    else toast('리스폰 대기 중에 장비를 변경할 수 있습니다.')
  }
  if (prefs.keys.includes(e.code)) e.preventDefault()
  change(e.code, true)
})
window.addEventListener('keyup', (e) => {
  if (e.code === 'Tab') $('#board').hidden = true
  change(e.code, false)
})
function interpolate(g: Session, t: number) {
  const tick = g.playback.sample(t, g.latest!.tick, g.at)
  const b = g.history.findLastIndex((f) => f.tick <= tick)
  if (b < 0) return new Map(g.history[0].players)
  const from = g.history[b],
    to = g.history[b + 1]
  if (!to) return new Map(from.players)
  const n = (tick - from.tick) / (to.tick - from.tick),
    players = new Map(to.players)
  for (const [id, a] of from.players) {
    const p = to.players.get(id)
    if (p) players.set(id, blendPose(a, p, n))
  }
  return players
}
const radar = $<HTMLCanvasElement>('#radar').getContext('2d')!
function minimap(g: Session, p: Player, players: Map<number, Player>) {
  radar.clearRect(0, 0, 180, 180)
  radar.save()
  radar.translate(90, 90)
  radar.scale(2.47, 2.47)
  radar.fillStyle = '#8fb5d8'
  g.arena.blocks.forEach((b, i) => {
    if (i && !g.arena.broken.has(i) && b.kind !== 'canopy' && b.y - b.h / 2 < 2.1)
      radar.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  })
  for (const q of players.values())
    if (q.id !== p.id && q.hp && (g.rules.practice || (teamGame(g.rules.mode) && q.team === p.team))) {
      radar.fillStyle = g.rules.practice ? '#ff5370' : '#20e8ff'
      radar.beginPath()
      radar.arc(q.x, q.z, 1.58, 0, 7)
      radar.fill()
    }
  const marker = ([x, z]: number[], text: string) => {
    radar.fillStyle = '#fff563'
    radar.font = 'bold 5px sans-serif'
    radar.fillText(text, x - 1.6, z + 1.6)
  }
  if (g.rules.mode === 'control') controlPoints.forEach((o, i) => marker(o, 'ABC'[i]))
  if (g.rules.mode === 'device') marker(station, 'X')
  if (g.rules.mode === 'royale') {
    radar.strokeStyle = '#ff9927'
    radar.beginPath()
    radar.arc(0, 0, g.objective.radius, 0, 7)
    radar.stroke()
    itemSpots.forEach((s, i) => {
      if (g.objective.items[i] >= 0) marker(s, '+')
    })
  }
  for (const { car } of g.view.cars.values()) {
    if (car.driver) continue
    radar.fillStyle = '#78ffdc'
    radar.fillRect(car.x - 1, car.z - 0.73, 2, 1.46)
  }
  radar.translate(p.x, p.z)
  radar.rotate(-p.yaw)
  radar.fillStyle = '#ffdc21'
  radar.beginPath()
  radar.moveTo(0, -3)
  radar.lineTo(2, 2)
  radar.lineTo(-2, 2)
  radar.fill()
  radar.restore()
}
function dashboard(p: Player, lookYaw: number) {
  const driven = !!p.ride && !!p.hp
  $('#drive').hidden = !driven
  $('#ammo').hidden = $('#cross').hidden = driven
  if (!driven) return
  const h = handling[p.ride - 1],
    speed = Math.abs(p.travel)
  const mode = speed < 0.14 ? 'N' : p.travel < 0 ? 'R' : 'D'
  $('#drive').dataset.gear = mode
  $('#gear').textContent = mode
  $('#ride-name').textContent = vehicles[p.ride - 1]
  $('#speed').textContent = String(Math.round(speed * 3.6))
  $('#throttle').style.transform = 'scaleX(' + Math.min(1, speed / (h.top * (mode === 'R' ? 0.55 : 1))) + ')'
  $('#heading').style.transform = 'rotate(' + (lookYaw - p.yaw) + 'rad)'
}
export function renderMatch(t: number, dt: number, fps: number) {
  const g = game,
    f = g?.latest
  if (!g || !f) return
  if (g.ended) {
    const sample = g.clips.sample(t, (e) => g.view.shot(e.o, e.end, e.weapon, false, e.wall))
    const actor = sample?.frame.players.get(sample.focus)
    if (sample && actor) {
      dashboard(actor, actor.yaw)
      g.view.draw(
        t,
        dt,
        actor,
        new Map(sample.frame.players),
        g.members,
        sample.frame.chaos,
        false,
        !teamGame(g.rules.mode),
      )
    } else g.view.celebrate(t)
    return
  }
  let players = interpolate(g, t),
    p = g.self
  const spec = spectating(g),
    solo = !teamGame(g.rules.mode)
  if (spec) {
    if (!g.follow && g.director === g.id) {
      const d = g.free
      d.yaw = g.yaw
      d.pitch = g.pitch
      const z = Number(!!(g.keys & 2)) - Number(!!(g.keys & 1)),
        x = Number(!!(g.keys & 8)) - Number(!!(g.keys & 4))
      d.x += dt * 10 * (x * Math.cos(d.yaw) + z * Math.sin(d.yaw))
      d.z += dt * 10 * (z * Math.cos(d.yaw) - x * Math.sin(d.yaw))
      d.y = Math.max(0, Math.min(21, d.y - dt * 10 * z * Math.sin(d.pitch)))
      p = d
    } else p = players.get(g.follow) ?? players.values().next().value
  }
  if (!p) return
  const mine = p
  let prompt = ''
  if (!p.hp && !spec) {
    const r = g.replay,
      frame = r?.frames[Math.floor(((t - r.start) * 32) / 1000)]
    if (r && frame?.players.has(r.id)) {
      players = frame.players
      p = players.get(r.id)!
      prompt = '킬캠  ·  ' + label(g, r.id) + '　'
    }
    prompt += '리스폰 ' + Math.ceil(mine.dead / HZ) + '초  ·  1~0 장비 변경'
  } else if (spec) prompt = '관전 · 숫자 키로 시점 전환' + (g.id === g.director ? '  ·  0 자유 카메라' : '')
  else if (g.countdown) prompt = Math.max(0, Math.ceil((g.countdown - f.tick) / HZ)) + '초 후 경기 시작'
  else if (!f.phase)
    prompt = g.rules.private
      ? 'ESC 메뉴에서 준비 및 경기 시작'
      : '다른 플레이어를 기다리는 중  ·  ' + f.players.size + ' / 10'
  else if (p.reload) prompt = '재장전 중'
  else if (f.chaos) prompt = chaos[f.chaos]
  const use = prefs.keys[15].replace('Key', '')
  if (!spec && !mine.hp) g.view.recoil = 0
  if (p.ride && !spec && mine.hp)
    prompt =
      [0, 2, 1, 3].map((i) => prefs.keys[i].replace('Key', '')).join(' ') +
      ' 운전  ·  마우스 시점  ·  ' +
      use +
      ' 하차'
  else if (!spec && p.hp && p.ground) {
    let nearest = 2.1
    for (const { car } of g.view.cars.values()) {
      const d = Math.hypot(p.x - car.x, p.y - car.y, p.z - car.z)
      if (d < nearest && g.arena.boarding(p, car)) {
        prompt = use + '  ' + vehicles[car.type - 1] + ' 탑승'
        nearest = d
      }
    }
  }
  if (!spec && !p.ride && p.hp) {
    for (const { data } of g.view.items.values()) {
      if (data.owner === p.id)
        prompt =
          propNames[data.kind] +
          '  ·  G 던지기  ·  ' +
          use +
          ' 내려놓기' +
          (data.kind === 3 ? '  ·  좌클릭 분사' : '')
      else if (!data.owner && !data.air && Math.hypot(data.x - p.x, data.y - p.y, data.z - p.z) < 2.14)
        prompt = use + '  ' + propNames[data.kind] + ' 집기'
    }
    if (
      g.arena.blocks.some(
        (b, i) =>
          b.kind === 'door' &&
          !g.arena.broken.has(i) &&
          Math.abs(mine.x - b.x) < b.w / 2 + 0.4 &&
          Math.abs(mine.z - b.z) < 2.12,
      )
    )
      prompt = use + ' 문 열기 / 닫기  ·  V 발차기'
    if (p.heldBy) prompt = '붙잡혔습니다!'
    if ([...players.values()].some((q) => q.heldBy === mine.id)) prompt = 'G 던지기'
  }
  const goal = g.objective
  if (g.rules.mode === 'control' && mine.hp)
    prompt = goal.owners.map((o, i) => 'ABC'[i] + ' ' + ['중립', '블루', '레드'][1 + o]).join('　')
  if (g.rules.mode === 'device')
    prompt = !mine.hp
      ? '다음 라운드 대기 중'
      : 'R' +
        goal.round +
        ' · X 지점  ' +
        use +
        ' 길게  ·  ' +
        (goal.installed ? '레드 해체' : '블루 설치') +
        '  ' +
        Math.round(goal.progress / 1.28) +
        '%'
  if (g.rules.mode === 'royale') {
    if (!f.phase) prompt = '2명 이상 접속 후 15초 뒤 시작'
    else if (!mine.hp) prompt = '탈락 · 경기 종료 대기'
    else
      prompt =
        '안전 구역 ' +
        goal.radius +
        'm · ' +
        use +
        ' 장비 획득 · ' +
        [...players.values()].filter((q) => q.hp).length +
        '명 생존'
  }
  g.view.objectives(g.rules.mode, goal)
  if (g.paused) prompt = '경기 일시 정지'
  if (!spec && mine.hp && !g.replay) {
    p = g.movement.sample(p, performance.now(), dt)
    if (!p.ride) p = { ...p, yaw: g.yaw, pitch: g.pitch }
  }
  const look = p.ride && !spec && mine.hp ? g : p
  g.view.draw(t, dt, p, new Map(players), g.members, f.chaos, spec, solo, g.arena, look)
  dashboard(p, look.yaw)
  minimap(g, look === g ? { ...p, yaw: g.yaw } : p, players)
  $('#prompt').textContent = prompt
  $('#cross').style.color = prefs.color
  $('#hp strong').textContent = String(mine.hp)
  $('#hp div').style.width = (mine.hp / HP) * 100 + '%'
  $('#ammo span').textContent = gear[mine.weapon].name
  $('#ammo strong').textContent = gear[mine.weapon].mag && f.chaos !== 2 ? String(mine.ammo) : '∞'
  $('#ammo small').textContent = gear[mine.weapon].mag ? '/ ' + mine.reserve : ''
  $('#blue').textContent = String(solo ? mine.kills : f.blue)
  $('#red').textContent = String(solo ? Math.max(...[...players.values()].map((q) => q.kills)) : f.red)
  $('#goal').textContent = g.rules.practice ? '사격장' : (solo ? '나 / 선두' : '목표') + ' ' + g.rules.limit
  const s = Math.ceil(f.time / HZ)
  music(t, !g.rules.practice && s <= 30 ? 'final' : 'match')
  $('#clock').textContent = g.rules.practice
    ? '∞'
    : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
  const deg = Math.round((360 - (look.yaw * 180) / Math.PI) % 360)
  $('#compass').textContent =
    '· · ' + ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N'][Math.round(deg / 45)] + ' ' + deg + '° · ·'
  $('#net').textContent = prefs.net
    ? (import.meta.env.MODE === 'practice' ? '연습　' : g.ping + ' MS　') + fps + ' FPS'
    : ''
  if (t >= g.noticeUntil) $('#notice').textContent = ''
}
