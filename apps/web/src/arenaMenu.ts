import { practiceOnly } from './config.ts'
import { fleet, layouts, maps, weather } from '../../../packages/game-config/index.ts'
import { $, close, dialog } from './ui.ts'

// The preview is drawn from the same versioned map rectangles used by Rapier.
// Skip elevated ceilings so the routes underneath remain readable.
const zones = ['SKY CAMPUS', 'BASE CAMP', 'HIGH RISE', 'OFFICE PARK', 'DOWNTOWN']
const accents = ['#2ccdc7', '#86b16b', '#ed9f3b', '#7e95ee', '#da6b85']
const conditions = ['맑은 낮', '노을', '야간', '비']
const skies = ['#98eaff', '#ffa369', '#8986fa', '#9daebe']
function plan(index: number, sky: number, practice: boolean) {
  const blocks = layouts[index].filter(
    (b) => b.kind !== 'floor' && b.kind !== 'canopy' && b.y - b.h / 2 < 2.1,
  )
  const blueprint = blocks
    .sort((a, b) => a.z + a.x - b.z - b.x)
    .map((b) => {
      const depth = Math.min(6, b.h) * 0.48
      const x = b.x - b.w / 2,
        z = b.z - b.d / 2
      const tint = b.hp ? '#ffba57' : b.kind === 'side' || b.kind === 'end' ? '#7091b4' : accents[index]
      return (
        '<rect x="' +
        x +
        '" y="' +
        (z + 0.65) +
        '" width="' +
        b.w +
        '" height="' +
        b.d +
        '" fill="#071c35" opacity=".7"/>' +
        '<rect x="' +
        x +
        '" y="' +
        (z - depth * 0.3) +
        '" width="' +
        b.w +
        '" height="' +
        (b.d + depth * 0.28) +
        '" fill="' +
        tint +
        '" stroke="#b9fcff" stroke-width=".108"/>'
      )
    })
    .join('')
  const rides = practice
    ? fleet(true, 'tdm', index)
        .map(
          (c) =>
            '<circle cx="' +
            c.x +
            '" cy="' +
            c.z +
            '" r=".84" fill="#72ffcb" stroke="#051a35" stroke-width=".22"/>',
        )
        .join('')
    : ''
  return (
    '<svg viewBox="-37 -35 74 70" aria-label="' +
    maps[index] +
    ' 평면도"><defs><pattern id="grid-map" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4V0H4" fill="none" stroke="#69d8ff" stroke-width=".1" opacity=".6"/></pattern></defs>' +
    '<g transform="rotate(-19) skewX(7) scale(1 .89)"><rect x="-23" y="-30.5" width="46" height="61" fill="#173656" stroke="#9eddff" stroke-width=".22"/><rect x="-23" y="-30.5" width="46" height="61" fill="url(#grid-map)"/>' +
    '<path d="M-21 0H21M0 -29V29" stroke="#8edaff" opacity=".6" stroke-width=".22" stroke-dasharray="1 1"/>' +
    blueprint +
    rides +
    '<circle cx="0" cy="24" r="2.4" fill="#ffdc2430"/><path d="M0 22.2 1.3 25.4 0 24.7 -1.3 25.4Z" fill="#ffe452"/></g></svg>' +
    '<b>' +
    zones[index] +
    '</b><span>' +
    conditions[sky] +
    '</span>'
  )
}

export function chooseArena(map: number, sky: number, apply: (map: number, sky: number) => void) {
  const practice = practiceOnly
  dialog(
    'ARENA SELECT',
    '맵 및 날씨',
    '<div id="arena-picker"><div id="zones">' +
      maps
        .map(
          (name, i) =>
            '<button type="button" data-zone="' +
            i +
            '"><small>0' +
            (i + 1) +
            '</small>' +
            name +
            '</button>',
        )
        .join('') +
      '</div><div id="plan"></div></div><div id="conditions">' +
      weather
        .map(
          (name, i) =>
            '<button type="button" data-sky="' +
            i +
            '"><i style="background:' +
            skies[i] +
            '"></i>' +
            name +
            '</button>',
        )
        .join('') +
      '</div><div class="legend"><b>▲</b> 시작 지점' +
      (practice ? '<em>●</em> 이동 수단' : '') +
      '<span></span> 파괴 가능한 엄폐물</div><button class="primary" id="apply-arena">선택 적용</button>',
  )
  const zones = document.querySelectorAll<HTMLButtonElement>('[data-zone]')
  const conditions = document.querySelectorAll<HTMLButtonElement>('[data-sky]')
  const paint = () => {
    zones.forEach((button, i) => button.setAttribute('aria-pressed', String(i === map)))
    conditions.forEach((button, i) => button.setAttribute('aria-pressed', String(i === sky)))
    $('#plan').style.setProperty('--sky', skies[sky])
    $('#plan').innerHTML = plan(map, sky, practice)
  }
  zones.forEach(
    (b, i) =>
      (b.onclick = () => {
        map = i
        paint()
      }),
  )
  conditions.forEach(
    (b, i) =>
      (b.onclick = () => {
        sky = i
        paint()
      }),
  )
  $('#apply-arena').onclick = () => {
    apply(map, sky)
    close()
  }
  paint()
}
