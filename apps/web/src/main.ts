import { configuration } from './account.ts'
import { chooseArena } from './arenaMenu.ts'
import './style.css'
import { $, icons, dialog, close, settings, controls, toast, prefs, save } from './ui.ts'
import { locker, lobby, resize, animateHero, switchTab, showHero, showWeapon } from './render.ts'
import { tone, unlock, music } from './audio.ts'
import {
  defaults,
  HP,
  maps,
  modeNames,
  liveModes,
  gear,
  weather,
  VERSION,
  colliderHash,
  mapVersion,
  type LiveMode,
} from '../../../packages/game-config/index.ts'
import { endpoint, apiUrl, practiceOnly, pending, badSettings } from './config.ts'
import { message } from '../../../packages/protocol/index.ts'
import { connect, renderMatch } from './play.ts'

$('#hp small').textContent = '/ ' + HP
const modes = modeNames,
  en = ['TEAM DEATHMATCH', 'FREE FOR ALL', 'COMIC BRAWL', 'BATTLE ROYALE', 'PLANT & DEFUSE', 'CONTROL']
let mode: LiveMode = 'tdm',
  sky = Number.isInteger(prefs.weather) && weather[prefs.weather] ? prefs.weather : 0,
  map = Number.isInteger(prefs.arena) && maps[prefs.arena] ? prefs.arena : 0,
  equipped = prefs.weapon,
  listSocket: WebSocket | undefined
function refresh() {
  const idx = liveModes.indexOf(mode)
  $('#name').textContent = prefs.name
  $('#character').textContent = ['모찌', '버터', '타로', '피치'][prefs.skin]
  $('#place').textContent = maps[map]
  $('#weather').textContent = weather[sky]
  $('#mode h1').style.fontSize = idx === 4 ? '4rem' : ''
  $('#english').textContent = practiceOnly ? 'PRACTICE RANGE' : en[idx]
  $('#size').textContent = [1, 2, 3].includes(idx) ? 'SOLO' : '5 VS 5'
  $('#mode h1').textContent = practiceOnly ? '개인 사격장' : modes[idx]
  $('#sound').dataset.icon = prefs.sound ? 'volume' : 'mute'
  icons()
  save()
}
refresh()
document.addEventListener('pointerdown', unlock, { once: true })
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('button')) tone(690, 0.08, 0.075)
})
$('#profile').onclick = () => {
  dialog(
    'GUEST',
    '게스트 닉네임',
    '<input id="nick" maxlength="14"><p>한글, 영문, 숫자, 공백, _ 또는 - 사용 가능<br>이 기기의 개발용 게스트로 플레이합니다.</p><button class="primary">저장</button>',
  )
  const input = $<HTMLInputElement>('#nick')
  input.value = prefs.name
  input.select()
  $('#body button').onclick = () => {
    if (!/^[\p{L}\p{N}_ -]{1,14}$/u.test(input.value.trim())) return toast('닉네임을 확인하세요.')
    prefs.name = input.value.trim()
    refresh()
    close()
  }
}
$('#options').onclick = () => settings(close)
$('#sound').onclick = () => {
  prefs.sound = !prefs.sound
  refresh()
}
$('#guide').onclick = () => controls(close)
$('#emote').onclick = animateHero
for (const id of ['prev', 'next'])
  $('#' + id).onclick = () => {
    prefs.skin = (prefs.skin + (id === 'next' ? 1 : 3)) % 4
    showHero()
    refresh()
  }
$('#play').onclick = () => switchTab(false)
function preview(i: number) {
  equipped = i
  showWeapon(i)
  const g = gear[i]
  $('#weapon-name').textContent = g.name
  $('#weapon-id').textContent = g.id.toUpperCase()
  $('#weapon-stats').textContent =
    '피해 ' +
    g.damage +
    (g.pellets > 1 ? ' × ' + g.pellets : g.id === 'sr01' ? ' · 헤드 ' + HP : '') +
    (g.mag ? '　 /　 탄창 ' + g.mag + '　 /　 장전 ' + (g.reload / 64).toFixed(1) + '초' : '　 /　 근접')
  $('#weapon-grid').replaceChildren(
    ...gear.map((g, j) => {
      const el = document.createElement('button')
      el.textContent = g.name
      el.classList.toggle('selected', j === i)
      el.onclick = () => preview(j)
      return el
    }),
  )
  $('#equip').textContent = i === prefs.weapon ? '장착 중 · 플레이로 돌아가기' : '장착하기'
}
$('#loadout').onclick = () => {
  switchTab(true)
  preview(prefs.weapon)
}
$('#equip').onclick = () => {
  prefs.weapon = equipped
  save()
  showHero()
  switchTab(false)
}
$('#mode').onclick = () => {
  dialog(
    'PLAYLIST',
    '게임 모드',
    modes.map((m, i) => '<button class="choice">' + m + '<small>' + en[i] + '</small></button>').join(''),
  )
  document.querySelectorAll<HTMLElement>('#body button').forEach(
    (b, i) =>
      (b.onclick = () => {
        mode = liveModes[i]
        refresh()
        close()
      }),
  )
}
$('#map').onclick = () =>
  chooseArena(map, sky, (next, light) => {
    prefs.arena = map = next
    prefs.weather = sky = light
    refresh()
  })
function start(action: string, extra: object = {}) {
  listSocket?.close()
  connect({
    ...defaults,
    map,
    name: prefs.name,
    action,
    weapon: prefs.weapon,
    skin: prefs.skin,
    mode,
    limit: mode === 'tdm' ? 50 : 25,
    weather: sky,
    hash: colliderHash,
    mapVersion,
    ...extra,
  })
}
$('#practice').onclick = () => start('practice')
$('#quick').onclick = () => start('quick')
$('#create').onclick = () => {
  dialog(
    'CUSTOM MATCH',
    '방 만들기',
    '<label>공개 범위<select id="visibility"><option>비공개</option><option>공개</option></select></label><label>게임 모드<select id="gm">' +
      modes.map((m) => '<option>' + m + '</option>').join('') +
      '</select></label><label id="format">팀 구성<select id="teamSize"><option value="2">2 대 2　·　4명</option><option value="5">5 대 5　·　10명</option><option value="0">자유 인원　·　2~10명</option></select></label><label>맵<select id="arena">' +
      maps.map((m) => '<option>' + m + '</option>').join('') +
      '</select></label><label>날씨<select id="sky">' +
      weather.map((m) => '<option>' + m + '</option>').join('') +
      '</select></label><label>제한 시간<select id="time"><option value="480">8분</option><option value="180">3분</option><option value="60">1분</option></select></label><label>목표 점수<select id="limit"><option>50</option><option>25</option><option>10</option><option>5</option></select></label><button class="primary">생성하기</button>',
  )
  const select = (s: string) => $<HTMLSelectElement>(s)
  select('#arena').selectedIndex = map
  select('#gm').selectedIndex = liveModes.indexOf(mode)
  select('#sky').selectedIndex = sky
  const format = () => {
    $('#format').hidden = !!select('#visibility').selectedIndex || !!select('#gm').selectedIndex
  }
  select('#visibility').onchange = select('#gm').onchange = format
  format()
  $('#body button').onclick = () =>
    start('create', {
      teamSize: $('#format').hidden ? undefined : +select('#teamSize').value || undefined,
      map: select('#arena').selectedIndex,
      private: !select('#visibility').selectedIndex,
      mode: liveModes[select('#gm').selectedIndex],
      weather: select('#sky').selectedIndex,
      seconds: +select('#time').value,
      limit: +select('#limit').value,
    })
}
const invitedCode = /^#room=([A-HJ-NP-Z2-9]{7})$/i.exec(location.hash)?.[1].toUpperCase()
$('#join').onclick = () => {
  dialog(
    'ROOMS',
    invitedCode ? '친구 초대' : '방 참가',
    '<label>닉네임<input id="joinName" maxlength="14"></label><div class="row"><input id="roomCode" maxlength="7" placeholder="방 코드 7자리"><button id="via" class="primary">참가</button></div><label>관전자로 참가<input type="checkbox" id="spec"></label><p>공개 경기</p><div id="list">불러오는 중…</div>',
    () => {
      listSocket?.close()
      close()
    },
  )
  const name = $<HTMLInputElement>('#joinName')
  name.value = prefs.name
  if (invitedCode) $<HTMLInputElement>('#roomCode').value = invitedCode
  const join = (code: string) => {
    if (!/^[\p{L}\p{N}_ -]{1,14}$/u.test(name.value.trim())) return toast('닉네임을 확인하세요.')
    if (!/^[A-HJ-NP-Z2-9]{7}$/.test(code)) return toast('방 코드 7자리를 확인하세요.')
    prefs.name = name.value.trim()
    refresh()
    start('code', { code, spec: $<HTMLInputElement>('#spec').checked })
  }
  $('#via').onclick = () => join($<HTMLInputElement>('#roomCode').value.trim().toUpperCase())
  if (invitedCode) {
    $('#body p').hidden = $('#list').hidden = true
    return
  }
  const ws = (listSocket = new WebSocket(endpoint))
  ws.onopen = () => ws.send(message('list'))
  ws.onerror = () => toast('방 목록 연결 실패')
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (!$('#list') || m.v !== VERSION || m.type !== 'list') return
    $('#list').textContent = m.rooms.length ? '' : '진행 중인 공개 경기가 없습니다.'
    for (const r of m.rooms) {
      const btn = document.createElement('button')
      btn.className = 'choice'
      btn.textContent =
        modes[liveModes.indexOf(r.mode)] +
        '  ·  ' +
        maps[r.map] +
        '  ·  ' +
        r.code +
        '  ·  ' +
        r.count +
        '/10'
      btn.onclick = () => join(r.code)
      $('#list').append(btn)
    }
    ws.close()
  }
}
window.addEventListener('keydown', (e) => {
  if ($('#lobby').hidden) return
  if (e.code === 'Escape') {
    if (!$('#modal').hidden && !$('#close').hidden) $('#close').click()
    else switchTab(false)
  }
  if (e.code === 'KeyB' && $('#modal').hidden && !locker) animateHero()
})
async function status() {
  try {
    const res = await fetch(apiUrl('/health'), { cache: 'no-store' })
    const info = await res.json()
    if (!info.ok) throw Error()
    if (info.version !== VERSION) {
      $('#status').textContent = '클라이언트와 서버 버전이 다릅니다.'
      return
    }
    $('#status').innerHTML = '<i class="ok"></i>게임 서버 온라인'
  } catch {
    $('#status').innerHTML = '<i></i>게임 서버 오프라인'
  }
}
if (practiceOnly) {
  $('#status').textContent = badSettings
    ? '연결 설정 오류 · 개인 연습 가능'
    : pending
      ? '전용 서버 준비 중 · 개인 연습 가능'
      : '개인 연습 전용 · 멀티플레이 서버 미연결'
  if (pending && invitedCode) toast('전용 서버가 연결된 후 초대 링크를 다시 열어 주세요.')
  for (const id of ['#party', '#create', '#join', '#size']) $(id).hidden = true
  $('#english').textContent = 'PRACTICE RANGE'
  $('#mode h1').textContent = '개인 사격장'
  $('#mode i').hidden = true
  $('#mode').onclick = () => start('practice')
  $('#quick').childNodes[1].textContent = '사격장 입장'
  $('#quick').onclick = () => start('practice')
} else {
  const showInvite = () => {
    if (invitedCode && $('#modal').hidden && !$('#lobby').hidden) $('#join').click()
  }
  void configuration.then(showInvite)
  if (invitedCode) window.addEventListener('crossline-login', showInvite, { once: true })
  void status()
  setInterval(status, 30000)
}
let last = 0,
  samples = 0,
  then = 0,
  scale = 1,
  fps = 0
function draw(t: number) {
  requestAnimationFrame(draw)
  const inMatch = $('#lobby').hidden
  if (t - last < 1000 / (inMatch ? prefs.fps : 60) - 0.6) return
  const dt = Math.min(0.1, (t - last) / 1000)
  last = t
  samples++
  if (t - then > 1250) {
    fps = Math.round((samples * 1000) / (t - then))
    samples = 0
    then = t
    const target = Math.min(60, prefs.fps)
    scale =
      prefs.auto && inMatch
        ? Math.max(0.6, Math.min(1, scale + (fps < target * 0.8 ? -0.08 : fps > target * 0.95 ? 0.025 : 0)))
        : 1
  }
  resize(inMatch ? scale : 1)
  if (inMatch) renderMatch(t, dt, fps)
  else {
    lobby(t / 1000)
    music(t, 'lobby')
  }
}
requestAnimationFrame(draw)
