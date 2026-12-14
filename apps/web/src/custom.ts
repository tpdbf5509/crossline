import { $, dialog, toast } from './ui.ts'
import { maps, weather, HZ } from '../../../packages/game-config/index.ts'
import type { Member } from './view.ts'

export type RoomInfo = {
  members: Member[]
  host: number
  director: number
  id: number
  code: string
  rules: { teamSize?: 2 | 5; map: number; weather: number; seconds: number; limit: number }
  countdown: number
  prepared: boolean
  selected?: number
}

export function countdownLabel(end: number, tick: number) {
  const el = $('#countdown')
  if (el) el.textContent = Math.max(0, Math.ceil((end - tick) / HZ)) + '초 후 시작'
}

export function waitingRoom(
  g: RoomInfo,
  send: (type: string, data?: object) => void,
  exit: () => void,
  lock: () => void,
) {
  const size = g.rules.teamSize!
  const mine = g.members.find((m) => m.id === g.id)
  const host = g.host === g.id
  const players = g.members.filter((m) => !m.spec)
  const spectators = g.members.filter((m) => m.spec)
  const ready = players.filter((m) => m.online && (m.ready || m.id === g.host)).length
  dialog(
    'PRIVATE   /   TEAM DEATHMATCH',
    size + ' 대 ' + size + '  ·  ' + maps[g.rules.map],
    '<div class="row" id="roomBar"><span></span><button class="choice" id="share">초대 링크 복사</button></div>' +
      '<input id="manualLink" aria-label="초대 링크" readonly hidden>' +
      '<div id="teams"></div><div id="observers"></div><p id="tip"></p>' +
      '<div class="row" id="go"><button class="choice" id="leave">나가기</button><span></span></div>',
    null,
  )
  $('#leave').onclick = exit
  $('#roomBar span').textContent =
    '방 코드  ' +
    g.code +
    '　 /　' +
    weather[g.rules.weather] +
    ' · ' +
    g.rules.seconds / 60 +
    '분 · ' +
    g.rules.limit +
    '점'
  $('#share').onclick = async () => {
    const url = new URL('/', location.origin)
    url.hash = 'room=' + g.code
    const input = $<HTMLInputElement>('#manualLink')
    try {
      await navigator.clipboard.writeText(url.href)
      toast('친구에게 보낼 초대 링크를 복사했습니다.')
    } catch {
      input.hidden = false
      input.value = url.href
      input.select()
      toast('선택한 링크를 직접 복사하세요.')
    }
  }
  const action = (parent: HTMLElement, name: string, handler: () => void, id = '') => {
    const button = document.createElement('button')
    button.id = id
    button.textContent = name
    button.onclick = handler
    parent.append(button)
    return button
  }
  const selected = players.find((m) => m.id === g.selected && m.online)
  const canSwap = host && !g.countdown
  for (const team of [0, 1]) {
    const side = players.filter((m) => m.team === team)
    const col = document.createElement('div')
    col.innerHTML =
      '<div class="row"><strong>' +
      (team ? 'RED' : 'BLUE') +
      '　' +
      side.length +
      ' / ' +
      size +
      '</strong></div>'
    $('#teams').append(col)
    if (!mine?.spec && mine && team !== mine.team && side.length < size && !g.countdown)
      action(
        col.firstElementChild as HTMLElement,
        '이 팀으로',
        () => send('team', { target: team }),
        'moveTeam',
      )
    for (let i = 0; i < size; i++) {
      const m = side[i]
      const row = action(col, '', () => {
        if (selected && selected.team !== team) {
          g.selected = undefined
          send('swap', { target: selected.id, other: m.id })
        } else {
          g.selected = selected === m ? undefined : m.id
          waitingRoom(g, send, exit, lock)
        }
      })
      row.disabled = !canSwap || !m?.online
      if (!m) {
        row.className = 'empty'
        row.textContent = '＋　참가 대기 중'
        continue
      }
      row.dataset.seat = String(m.id)
      row.classList.toggle('chosen', selected === m)
      const state = document.createElement('small')
      state.textContent = !m.online ? '재접속 중' : m.id === g.host ? '방장' : m.ready ? '준비 완료' : '대기'
      state.classList.toggle('set', m.online && (m.ready || m.id === g.host))
      const name = document.createElement('span')
      name.textContent = (m.id === g.id ? '나  ·  ' : '') + m.name
      row.append(name, state)
    }
  }
  $('#observers').hidden = !spectators.length
  for (const m of spectators) {
    const director = g.director === m.id
    const item = action(
      $('#observers'),
      (director ? '감독  ' : '관전  ') +
        m.name +
        (!m.online ? ' · 재접속 중' : host && !director ? ' · 감독 지정' : ''),
      () => send('director', { target: m.id }),
    )
    item.disabled = !host || director || !m.online
  }
  $('#go span').textContent = '준비  ' + ready + ' / ' + size * 2
  $('#tip').textContent = g.countdown
    ? '입장하면 마우스가 잠깁니다. 모두 연결된 상태에서 경기가 시작됩니다.'
    : host
      ? selected
        ? '교환할 상대 팀 선수를 선택하세요. 바뀐 선수는 다시 준비해야 합니다.'
        : '양 팀에서 한 명씩 선택하면 자리를 교환합니다. 방장은 자동으로 준비됩니다.'
      : mine?.spec
        ? '관전자는 선수 정원과 준비 인원에서 제외됩니다.'
        : '팀을 확인하고 준비를 눌러 주세요. 팀을 옮기면 준비가 취소됩니다.'
  if (g.countdown) {
    $('#go span').id = 'countdown'
    action($('#go'), mine?.spec ? '관전하기' : '경기 입장', lock, 'lock').className = 'primary'
  } else if (host || g.id === g.director) {
    const start = action($('#go'), '경기 시작', () => send('start'), 'start')
    start.className = 'primary'
    start.disabled = !g.prepared
  } else if (mine && !mine.spec) {
    action($('#go'), mine.ready ? '준비 취소' : '준비', () => send('ready'), 'ready').className = mine.ready
      ? 'choice'
      : 'primary'
  }
}
