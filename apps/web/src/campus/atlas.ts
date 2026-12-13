import * as T from 'three'

// Signage uses one sRGB texture. The icons are drawn here so the same atlas
// can be regenerated at different pixel densities without shipping bitmaps.
export const legends = [
  ['SKY  COURT', 'CROSSLINE    /    ATHLETICS'],
  ['3 - 1', 'CLASSROOM'],
  ['LIBRARY', 'READING CLUB'],
  ['CAFE', 'CAMPUS  DINING'],
  ['LOUNGE', 'STUDENT UNION'],
  ['01', 'NORTH  /  BLUE'],
  ['02', 'SOUTH  /  RED'],
  ['SKYLINE', 'SPORTS CLUB'],
  ['↑   GYM', 'CENTRAL COURT'],
  ['←  EXIT', ''],
  ['2F', 'SKY GALLERY'],
  ['1F', 'GYM    /    STUDIO'],
  ['BOOKS', 'READ TOGETHER'],
  ['RALLY', 'INTERCLASS CUP'],
  ['LUNCH', 'OPEN    11 – 14'],
  ['STUDY', 'MATH CLUB'],
  ['', '', 'board'],
  ['', '', 'clock'],
  ['', '', 'post'],
  ['', '', 'badge'],
  ['WINGS', 'CHAMPIONS'],
  ['2026', 'VARSITY'],
  ['→   3 - 1', 'CLASSROOM'],
  ['→  GYM', 'CENTRAL COURT'],
  ['LIBRARY', '01    –    FICTION'],
  ['MENU', 'BOWL    •    JUICE    •    TEA'],
  ['TEAM  SKY', 'INDOOR ATHLETICS'],
  ['CROSSLINE', 'CAMPUS  LEAGUE'],
  ['WELCOME', 'INFORMATION'],
  ['←  CAFE', 'DINING HALL'],
  ['3 - 2', 'CREATIVE STUDIO'],
  ['STARS', 'STUDENT ART'],
]
export function atlas() {
  if (typeof document === 'undefined') return new T.Texture()
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 2048
  const c = canvas.getContext('2d')!
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  const circle = (x: number, y: number, r: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  const white = '#fff6dc',
    navy = '#112949',
    gold = '#ffb22b',
    orange = '#f25132',
    teal = '#008e99'
  const text = (s: string, x: number, y: number, n: number, col: string, italic = false) => {
    c.textAlign = 'center'
    c.fillStyle = col
    c.font = (italic ? 'italic ' : '') + '900 ' + n + 'px "Barlow Condensed", sans-serif'
    c.fillText(s, x, y, 465)
  }
  function crest(x: number, y: number, scale: number) {
    c.save()
    c.translate(x, y)
    c.scale(scale, scale)
    circle(0, 0, 110, navy)
    circle(0, 0, 98, gold)
    circle(0, 0, 89, '#157acc')
    for (const s of [-1, 1]) {
      c.save()
      c.scale(s, 1)
      for (let i = 0; i < 3; i++) {
        c.beginPath()
        c.moveTo(87, i * 25 - 18)
        c.lineTo(205 - i * 29, i * 25 - 36)
        c.lineTo(165 - i * 30, i * 25 - 10)
        c.lineTo(84 - i * 9, i * 25 + 4)
        c.fillStyle = white
        c.fill()
      }
      c.translate(21, -37)
      c.rotate(0.32)
      c.fillStyle = white
      c.beginPath()
      c.ellipse(0, 0, 17, 44, 0, 0, 7)
      c.fill()
      c.restore()
    }
    circle(0, 12, 54, white)
    c.fillStyle = navy
    c.beginPath()
    c.roundRect(-52, -9, 104, 45, 24)
    c.fill()
    for (const i of [-1, 1]) rect(i * 20 - 4, 2, 8, 19, '#69ecff')
    c.restore()
  }
  legends.forEach(([a, b, special], i) => {
    c.save()
    c.translate((i % 4) * 512, Math.floor(i / 4) * 256)
    const bg =
      i === 6 || i === 13 || i === 21
        ? orange
        : i === 9
          ? '#15895d'
          : [1, 8, 22, 23, 29, 30].includes(i)
            ? gold
            : [2, 3, 4, 12, 25].includes(i)
              ? teal
              : navy
    rect(0, 0, 512, 256, bg)
    if (special === 'board') {
      rect(0, 0, 512, 256, '#1e4944')
      c.strokeStyle = '#b9ddc5'
      c.lineWidth = 1.7
      for (let k = 0; k < 400; k++) rect(5 + ((k * 71) % 489), (k * 97) % 250, 12 + (k % 22), 1, '#ffffff08')
      c.font = 'italic 17px serif'
      c.fillStyle = '#fff7c2'
      c.fillText('April   08       /     Geometry', 25, 38)
      rect(24, 46, 200, 1, '#f5edbd')
      c.font = 'italic 21px serif'
      c.fillStyle = '#e0f4df'
      ;['a²  +  b²   =   c²', 'sin θ  =  b / c', 'x²  +  y²   =   r²', 'A  =  π r²'].forEach((v, j) =>
        c.fillText(v, 39 + (j % 2) * 27, 87 + j * 39),
      )
      c.beginPath()
      c.arc(361, 132, 68, 0, 7)
      c.moveTo(260, 132)
      c.lineTo(468, 132)
      c.moveTo(361, 32)
      c.lineTo(361, 232)
      c.moveTo(361, 132)
      c.lineTo(407, 82)
      c.lineTo(407, 132)
      c.stroke()
      c.fillText('θ', 376, 123)
      c.fillText('r', 366, 90)
    } else if (special === 'clock') {
      c.clearRect(0, 0, 512, 256)
      c.translate(256, 128)
      c.scale(2, 1)
      circle(0, 0, 125, navy)
      circle(0, 0, 115, white)
      for (let j = 0; j < 12; j++) {
        rect(-3, -106, 6, 14, navy)
        c.rotate(Math.PI / 6)
      }
      c.rotate(-1)
      rect(-4, -64, 8, 66, navy)
      c.rotate(2.1)
      rect(-3, -88, 6, 89, navy)
      circle(0, 0, 7, orange)
    } else if (special === 'post') {
      rect(0, 0, 512, 256, '#c18a5c')
      for (let j = 0; j < 10; j++) {
        c.save()
        c.translate(59 + 97 * (j % 5), 64 + Math.floor(j / 5) * 120)
        c.rotate(Math.sin(j * 19) * 0.16)
        rect(-40, -45, 82, 99, '#946144')
        rect(-41, -48, 80, 98, [white, '#ffe392', '#c7f1f6'][j % 3])
        rect(-30, -34, 55, 27, [teal, orange, '#176cb1'][j % 3])
        for (let r = 0; r < 5; r++) rect(-29, r * 8, 55 - 2 * (r % 3), 2, navy)
        circle(0, -43, 4, orange)
        c.restore()
      }
    } else if (special === 'badge') {
      c.clearRect(0, 0, 512, 256)
      crest(256, 128, 1)
    } else if ([7, 12, 13, 14, 15, 20, 21, 31].includes(i)) {
      rect(15, 10, 482, 236, gold)
      rect(21, 13, 470, 230, bg)
      if (i === 20 || i === 21 || i === 7) {
        c.save()
        c.translate(256, 89)
        c.scale(1.4, 0.65)
        crest(0, 0, 1)
        c.restore()
      } else {
        circle(257, 91, 63, gold)
        c.save()
        c.translate(256, 87)
        c.rotate(-0.2)
        for (const s of [-1, 1]) {
          c.scale(s, 1)
          rect(1, -30, 103, 65, white)
          rect(8, -24, 78, 9, orange)
          rect(8, -10, 52, 4, navy)
          c.scale(s, 1)
        }
        c.restore()
      }
      text(a, 256, 202, 66, white, true)
      text(b, 256, 230, 22, gold)
    } else {
      rect(20, 15, 472, 6, bg === gold ? navy : gold)
      rect(20, 235, 472, 6, bg === gold ? navy : gold)
      text(a, 256, b ? 151 : 182, 132, bg === gold ? navy : white, true)
      if (b) text(b, 256, 208, 38, bg === gold ? navy : gold)
    }
    c.restore()
  })
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}
