import { sensitivity } from './motion.ts'
export const $ = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
export function icons() {
  const paths: Record<string, string> = {
    edit: 'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
    volume: 'M2 9h4l6-5v16l-6-5H2z M16 8q4 4 0 8 M19 4q7 8 0 16',
    mute: 'M2 9h4l6-5v16l-6-5H2z M16 9l6 6m0-6-6 6',
    settings:
      'M9 5 10 2h4l1 3 2 1 3-.5 2 4-2 2v2l2 2-2 4-3-.5-2 1-1 2h-4l-1-2-2-1-3 .5-2-4 2-2v-2l-2-2 2-4L7 6z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    play: 'M5 3v18l16-9z',
    down: 'M6 9l6 6 6-6',
    left: 'M15 6l-6 6 6 6',
    right: 'M9 6l6 6-6 6',
    arrows: 'M4 5l6 7-6 7M13 5l6 7-6 7',
    plus: 'M12 4v16M4 12h16',
    enter: 'M12 3h8v18h-8M3 12h12M9 6l6 6-6 6',
    pin: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
    smile: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M8 14q4 6 8 0M9 9v1m6-1v1',
    keyboard: 'M2 5h20v14H2zM8 16h8M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12.5h.1m4 0h.1m4 0h.1m4 0h.1',
    close: 'M5 5l14 14M19 5 5 19',
    heart: 'M12 21 3 12C-3 4 7 0 12 6 17 0 27 4 21 12z',
  }
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach((e) => {
    const k = e.dataset.icon!
    e.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
      (['play', 'heart'].includes(k) ? 'currentColor' : 'none') +
      '" stroke="currentColor" stroke-width="' +
      (k === 'arrows' ? 3.6 : 2) +
      '" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[k] +
      '"/></svg>'
  })
}
let timer = 0
export function toast(s: string) {
  $('#toast').textContent = s
  $('#toast').hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => ($('#toast').hidden = true), 3000)
}
export function close() {
  $('#modal').hidden = true
  $('#body').replaceChildren()
}
export function dialog(label: string, title: string, content: string, cancel: (() => void) | null = close) {
  $('#eyebrow').textContent = label
  $('h2').textContent = title
  $('#modal').hidden = false
  $('#body').innerHTML = content
  $('#close').hidden = !cancel
  $('#close').onclick = cancel
}
export const actions = [
  '전진',
  '후진',
  '왼쪽',
  '오른쪽',
  '질주',
  '점프',
  '앉기 / 슬라이딩',
  '엎드리기',
  '조용히 걷기',
  '발사',
  '정밀 조준',
  '장전',
  '죽은 척',
  '도발',
  '근접 공격',
  '상호작용',
  '왼쪽 기울이기',
  '오른쪽 기울이기',
  '붙잡기 / 밀기',
  '던지기',
]
const initial = {
  name: '게스트' + Math.floor(1000 + Math.random() * 9000),
  skin: 0,
  weapon: 0,
  arena: 0,
  weather: 0,
  sound: true,
  music: 28,
  effects: 88,
  ringing: true,
  volume: 48,
  lookSpeed: 0.5,
  ads: 70,
  fps: 120,
  scale: 100,
  auto: true,
  shadow: true,
  net: true,
  color: '#ffffff',
  shake: 50,
  keys: [
    'KeyW',
    'KeyS',
    'KeyA',
    'KeyD',
    'ShiftLeft',
    'Space',
    'ControlLeft',
    'KeyC',
    'AltLeft',
    'Mouse0',
    'Mouse2',
    'KeyR',
    'KeyX',
    'KeyB',
    'KeyV',
    'KeyF',
    'KeyQ',
    'KeyE',
    'KeyH',
    'KeyG',
  ],
}
const saved = JSON.parse(localStorage.getItem('cross-prefs') || '{}')
export const prefs: typeof initial = {
  ...initial,
  ...saved,
  lookSpeed: sensitivity(saved.lookSpeed, saved.sensitivity),
}
prefs.keys = initial.keys.map((key, i) => prefs.keys[i] ?? key)
export function save() {
  localStorage.setItem('cross-prefs', JSON.stringify(prefs))
}
export function controls(back: () => void) {
  dialog(
    'INPUT',
    '조작법 및 키 설정',
    '<p>변경할 항목을 누르고 새 키를 입력하세요.</p>' +
      actions
        .map((a, i) => '<button class="choice" data-key="' + i + '">' + a + '<kbd></kbd></button>')
        .join('') +
      '<p>Tab 점수판 · Enter 채팅 · Esc 메뉴<br>1 ~ 0 사망 중 다음 장비 선택</p>',
    back,
  )
  document.querySelectorAll<HTMLElement>('[data-key]').forEach((el, i) => {
    const kbd = el.querySelector('kbd')!
    kbd.textContent = prefs.keys[i]
    el.onclick = () => {
      kbd.textContent = '입력 대기'
      function change(e: KeyboardEvent | MouseEvent) {
        e.preventDefault()
        e.stopImmediatePropagation()
        window.removeEventListener('keydown', change, true)
        window.removeEventListener('mousedown', change, true)
        const code = 'code' in e ? e.code : 'Mouse' + e.button
        if (prefs.keys.includes(code) || /^(Digit|Escape|Tab|Enter)/.test(code))
          toast('이미 사용 중이거나 예약된 키입니다.')
        else {
          prefs.keys[i] = code
          save()
        }
        kbd.textContent = prefs.keys[i]
      }
      window.addEventListener('keydown', change, true)
      window.addEventListener('mousedown', change, true)
    }
  })
}
export function settings(back: () => void) {
  const items = [
    ['lookSpeed', '마우스 감도 · X/Y 공통', 0.001, 10],
    ['ads', '조준 감도 (%)', 0, 100],
    ['shake', '화면 흔들림'],
    ['volume', '마스터 볼륨'],
    ['music', '음악'],
    ['effects', '효과음'],
    ['ringing', '폭발 후 이명'],
    ['scale', '렌더링 배율', 60],
    ['fps', 'FPS 제한', 30, 240],
    ['color', '조준점 색상'],
    ['auto', '자동 해상도'],
    ['shadow', '그림자'],
    ['net', '네트워크 표시'],
  ] as const
  dialog(
    'SETTINGS',
    '설정',
    items
      .map(
        ([key, label, min, max]) =>
          '<label>' +
          label +
          '<input data-pref="' +
          key +
          '" type="' +
          (key === 'lookSpeed' || key === 'ads'
            ? 'number'
            : key === 'color'
              ? 'color'
              : typeof prefs[key] === 'boolean'
                ? 'checkbox'
                : 'range') +
          '" step="' +
          (key === 'lookSpeed' ? '0.001' : '1') +
          '" min="' +
          (min ?? 0) +
          '" max="' +
          (max ?? 100) +
          '"></label>',
      )
      .join('') +
      '<button class="choice" id="bind">조작키 변경 ›</button><button class="choice" id="full">전체 화면 전환</button>',
    back,
  )
  document.querySelectorAll<HTMLInputElement>('[data-pref]').forEach((el) => {
    const key = el.dataset.pref as keyof typeof prefs
    el.checked = !!prefs[key]
    el.value = String(prefs[key])
    if (el.type === 'number')
      el.onblur = () => {
        el.value = String(prefs[key])
      }
    el.oninput = () => {
      if (el.type === 'number' && (!el.value || !el.validity.valid)) return
      Object.assign(prefs, {
        [key]:
          el.type === 'checkbox'
            ? el.checked
            : el.type === 'range' || el.type === 'number'
              ? Number(el.value)
              : el.value,
      })
      save()
    }
  })
  $('#bind').onclick = () => controls(() => settings(back))
  $('#full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      toast('현재 브라우저에서 전체 화면을 열 수 없습니다.')
    }
  }
}
