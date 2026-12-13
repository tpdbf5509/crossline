import * as T from 'three'
import {
  Kit,
  Workshop,
  pi,
  signs,
  blue,
  birch,
  white,
  navy,
  steel,
  red,
  gold,
  cream,
  timber,
  teal,
} from './kit.ts'
import type { Block } from '../../../../packages/game-config/maps.ts'

const colors = [red, 0xd1a341, 0x233d60, 0xe27b55, 0x078e95, 0x7b9262, blue, 0xffcc82, 0xb03638]
const paper = 0xffefc4
const gray = 0x79909f
const sample = (n: number) => 0.5 + 0.5 * Math.sin(n * 71.371 + 4.73)
function book(k: Kit, x: number, y: number, z: number, seed: number, open = false) {
  k.at(x, y, z, 0.27 * Math.cos(seed), () => {
    if (open) {
      for (const s of signs)
        k.at(
          0.105 * s,
          0.027,
          0,
          0,
          () => {
            k.box(0x703830, 0, -0.014, 0, 0.207, 0.012, 0.259)
            k.box(white, 0, 0.002, 0, 0.2, 0.029, 0.25)
            for (let i = 0; i < 5; i++)
              k.box(gray, 0, 0.017, -0.054 + i * 0.028, 0.137 - i * 0.009, 0.001, 0.004)
          },
          0,
          -s * 0.097,
        )
    } else {
      const n = 1 + Math.floor(sample(seed) * 2.8)
      for (let i = 0; i < n; i++)
        k.at(0, i * 0.045, 0, 0.16 * i, () => {
          const color = colors[Math.floor(sample(seed + i) * 8)]
          k.box(color, 0, 0.022, 0, 0.211, 0.044, 0.273)
          k.box(paper, 0.006, 0.022, 0, 0.206, 0.03, 0.276)
          k.box(white, -0.026, 0.045, 0, 0.096, 0.003, 0.036)
        })
    }
  })
}
function chair(k: Kit, seat: number) {
  // Bent steel sled, laminated seat, bowed plywood back with rivets.
  k.box(seat, 0, 0.455, 0, 0.478, 0.056, 0.435, 'wood', 0.027)
  for (const s of signs) {
    const x = 0.181 * s
    k.curve(
      gray,
      [
        [x, 0.73, -0.215],
        [x, 0.41, -0.154],
        [x, 0.058, -0.19],
        [x, 0.027, -0.126],
        [x, 0.027, 0.179],
        [x, 0.046, 0.224],
        [x, 0.34, 0.181],
        [x, 0.42, 0.142],
        [x, 0.42, -0.159],
      ],
      0.019,
      'steel',
      18,
    )
    for (const t of signs) k.box(navy, x, 0.019, 0.139 * t, 0.054, 0.038, 0.076, 'rubber')
    k.bar(steel, [x, 0.735, -0.193], [x, 0.735, -0.245], 0.014)
  }
  const g = new T.BoxGeometry(0.49, 0.22, 0.039, 12, 2, 1),
    v = g.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i)
    v.setZ(i, v.getZ(i) + x * x * 0.63 - 0.21 * v.getY(i))
    v.setY(i, v.getY(i) - x * x * 0.48)
  }
  g.computeVertexNormals()
  k.part(g, seat, 'wood', new T.Matrix4().makeTranslation(0, 0.768, -0.237))
  k.shade(0, 0, 1.09, 0.92)
}
function pupil(k: Kit, b: Block) {
  const seed = b.x * 9 + b.z
  k.at(b.x, 0, b.z, 0, () => {
    k.box(0xa25e37, 0, 0.732, 0.247, 0.937, 0.055, 0.605, 'wood', 0.024)
    k.box(birch, 0, 0.76, 0.247, 0.935, 0.034, 0.604, 'wood', 0.016)
    k.box(0x495668, 0, 0.637, 0.27, 0.819, 0.14, 0.404, 'steel', 0.033)
    k.box(navy, 0, 0.647, 0.061, 0.74, 0.08, 0.016, 'rubber')
    for (const s of signs) {
      const x = 0.366 * s
      k.curve(
        gray,
        [
          [x, 0.716, 0.06],
          [x, 0.128, 0.052],
          [x, 0.042, 0.098],
          [x, 0.036, 0.453],
          [x, 0.097, 0.495],
          [x, 0.715, 0.48],
        ],
        0.025,
        'steel',
        14,
      )
      k.box(navy, x, 0.027, 0.085, 0.062, 0.049, 0.092, 'rubber')
      k.box(navy, x, 0.027, 0.452, 0.062, 0.049, 0.092, 'rubber')
    }
    k.bar(gray, [-0.36, 0.266, 0.47], [0.36, 0.266, 0.47], 0.018)
    k.shade(0, 0.26, 1.6, 1.04)
    k.at((sample(seed) - 0.5) * 0.145, 0, -0.292, 0.26 * Math.sin(seed), () => chair(k, 0xf4a760))
    if (sample(seed) > 0.125) book(k, -0.12, 0.779, 0.19, seed, sample(seed) > 0.59)
    if (sample(seed + 1) > 0.35)
      k.at(0.276, 0.786, 0.203, seed, () => k.box(gold, 0, 0, 0, 0.014, 0.014, 0.192))
  })
}
function frame(
  k: Kit,
  id: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  yaw = 0,
  c = timber,
) {
  k.at(x, y, z, yaw, () => {
    k.box(c, 0, 0, 0, w + 0.079, h + 0.079, 0.065, 'wood', 0.02)
    k.label(id, 0, 0, 0.036, w, h)
  })
}
function classroom(k: Kit) {
  k.at(18.31, 0, 19.5, pi, () => {
    frame(k, 16, 0, 2.06, 0, 3.87, 1.86)
    k.box(timber, 0, 1.106, 0.081, 4.03, 0.074, 0.18, 'wood')
    for (let i = 0; i < 4; i++) k.box(i % 2 ? white : gold, i * 0.16 - 0.18, 1.16, 0.092, 0.101, 0.022, 0.021)
    k.box(0x308888, -1.3, 1.18, 0.084, 0.24, 0.071, 0.104, 'rubber', 0.017)
    k.label(17, 0, 3.53, 0.036, 0.665, 0.665)
    frame(k, 18, 2.52, 2.04, 0, 0.96, 1.19)
    frame(k, 15, -2.49, 2.15, 0, 0.8, 1.29)
    for (const s of signs) k.asset('speaker', s * 2.54, 3.18, 0.208, 0.48, -s * 0.28)
  })
  k.at(19.1, 0, 18.23, 0, () => {
    k.box(timber, 0, 0.38, 0.17, 1.59, 0.74, 0.349, 'wood')
    k.box(birch, 0, 0.781, 0, 1.74, 0.078, 0.76, 'wood', 0.036)
    k.box(blue, 0, 0.41, -0.021, 1.49, 0.53, 0.038, 'plastic')
    k.label(19, 0, 0.425, -0.044, 0.8, 0.414, pi)
    k.asset('computerScreen', 0.4, 0.82, -0.08, 0.48, 0)
    k.asset('computerKeyboard', 0.4, 0.82, 0.198, 0.39, 0, 'x')
    k.asset('plantSmall2', -0.602, 0.82, -0.146, 0.31)
    book(k, -0.2, 0.82, 0.14, 1)
    k.shade(0, 0, 3, 1.4)
  })
  k.at(20, 0, 8.48, 0, () => lockers(k, 1.84, 4, 4))
  frame(k, 18, 16.08, 1.91, 8.18, 1.16, 1.12)
  k.asset('bear', 19.43, 2.056, 8.51, 0.44, 0.46)
}
function lockers(k: Kit, w: number, n: number, rows: number) {
  const h = 0.09 + rows * 0.479
  k.box(0xb2c6d2, 0, h * 0.5, 0, w, h, 0.437, 'steel')
  k.box(0xfed09a, 0, h + 0.024, 0, w + 0.051, 0.049, 0.48, 'wood', 0.021)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const cell = w / n,
        x = (i + 0.5) * cell - w * 0.5,
        y = 0.317 + j * 0.48
      const col = [0xf79269, 0xe76550, 0x72bfcc, 0x3a8caa, 0xf2e5d5][(i * 3 + j) % 5]
      k.box(col, x, y, 0.221, cell - 0.019, 0.46, 0.029, 'plastic', 0.013)
      for (let l = 0; l < 3; l++) k.box(navy, x, y + 0.16 - l * 0.026, 0.239, 0.171, 0.013, 0.008)
      k.box(steel, x - cell * 0.297, y - 0.024, 0.24, 0.061, 0.136, 0.025, 'steel')
      k.box(white, x + cell * 0.192, y + 0.021, 0.239, 0.126, 0.054, 0.012)
      k.box(gold, x - cell * 0.296, y - 0.037, 0.264, 0.038, 0.056, 0.028)
    }
  k.shade(0, 0.132, w * 1.55, 1.27)
}
function bookcase(k: Kit, b: Block, detail: boolean) {
  const w = Math.max(b.w, b.d),
    h = b.h,
    shelf = h / 5,
    seed = b.z * 2.4
  k.at(b.x, 0, b.z, b.kind === 'stack' ? 0 : (Math.sign(b.x) * pi) / 2, () => {
    if (!detail) {
      k.box(0x744329, 0, h * 0.5, -0.015, w, h, 0.058, 'wood')
      for (let i = 0; i < 6; i++)
        k.box(i === 5 ? birch : 0xd5894c, 0, 0.056 + (i * (h - 0.076)) / 5, 0, w, 0.051, 0.453, 'wood')
      const count = Math.ceil(w / 1.11)
      for (let j = 0; j <= count; j++)
        k.box(0x995433, w * (j / count - 0.5), h * 0.5, 0, 0.05, h, 0.455, 'wood')
      k.shade(0, 0, w * 1.67, 1.34)
      return
    }
    const sections = Math.ceil(w / 1.11)
    for (let a = 0; a < sections; a++)
      for (let j = 0; j < 5; j++) {
        const left = w * (a / sections - 0.5) + 0.036
        const bottom = 0.082 + (j * (h - 0.076)) / 5
        const span = w / sections - 0.072,
          count = Math.floor(span / 0.076)
        for (let m = 0; m < count; m++) {
          const n = a * 333 + 39 * j + seed + m
          if (m > count - 4 && sample(n - j - m) < 0.43) break
          const r = shelf - 0.149 + 0.104 * sample(n)
          const x = left + (span * (m + 0.5)) / count
          const thick = span / count - 0.005
          const tint = colors[Math.floor(sample(n * 4) * 8.99)]
          k.box(tint, x, bottom + r / 2, 0, thick, r, 0.36, 'paint')
          if (m % 3 !== 1) {
            k.box(m % 2 ? gold : paper, x, bottom + 0.066, 0, thick + 0.001, 0.02, 0.366)
            k.box(paper, x, bottom + r - 0.068, 0, thick * 0.67, 0.042, 0.365)
          }
        }
      }
  })
}
function table(k: Kit, x: number, z: number, w: number, d: number) {
  k.box(0xbd7846, x, 0.727, z, w, 0.071, d, 'wood', 0.032)
  k.box(birch, x, 0.768, z, w + 0.015, 0.038, d + 0.016, 'wood', 0.019)
  for (const s of signs) {
    k.box(steel, x, 0.652, z + s * (d / 2 - 0.105), w - 0.125, 0.113, 0.081, 'steel')
    for (const t of signs)
      k.bar(
        gray,
        [x + t * (w / 2 - 0.067), 0.006, z + s * (d / 2 - 0.067)],
        [x + t * (w / 2 - 0.103), 0.719, z + s * (d / 2 - 0.101)],
        0.036,
      )
  }
  k.shade(x, z, w * 1.75, d * 1.86)
}
function library(k: Kit) {
  frame(k, 2, -19.66, 2.325, -19.48, 3.12, 1.14)
  for (const [i, z] of [-12, -15.6, -18.85].entries()) {
    k.label(24, -17.03, 1.97, z + 0.25, 1.22, 0.22)
    if (i < 2) k.asset('pottedPlant', -16.19, 2.107, z, 0.64)
  }
  for (const z of [-12.5, -16.4]) {
    table(k, -20.12, z, 1.135, 2.36)
    for (const j of signs) {
      k.at(-19.32, 0, z + 0.545 * j, -pi / 2, () => chair(k, 0xe49742))
      book(k, -19.956, 0.79, z + 0.52 * j, j * z, j === -1)
    }
    k.bar(steel, [-20.38, 0.79, z], [-20.38, 1.37, z], 0.028)
    k.bar(timber, [-20.38, 0.79, z], [-20.38, 0.849, z], 0.155, 'steel')
    k.bar(teal, [-20.38, 1.305, z - 0.295], [-20.38, 1.305, z + 0.295], 0.123, 'plastic')
    k.box(0xffffc4, -20.38, 1.221, z, 0.186, 0.073, 0.547, 'bulb')
    k.shade(-20.38, z, 1.57, 1.62, 0.794, 0xffce6f, true)
  }
  for (const s of signs) frame(k, s > 0 ? 12 : 31, -18.11 + s * 2.24, 2.26, -8.185, 1.07, 1.62, pi)
}
function tray(k: Kit, x: number, y: number, z: number, angle: number) {
  k.at(x, y, z, angle, () => {
    k.box(teal, 0, 0.018, 0, 0.436, 0.036, 0.292, 'plastic', 0.018)
    k.box(0x8cd0c5, 0, 0.036, 0, 0.41, 0.009, 0.266)
    k.bar(white, [-0.06, 0.037, 0], [-0.06, 0.062, 0], 0.111, 'paint')
    k.bar(gold, [-0.06, 0.056, 0], [-0.06, 0.096, 0], 0.081, 'paint')
    k.bar(red, [0.128, 0.04, -0.062], [0.128, 0.186, -0.062], 0.047, 'plastic')
    k.ring(white, 0.128, 0.181, -0.062, 0.046, 0.007)
    k.box(steel, 0.107, 0.062, 0.074, 0.124, 0.017, 0.016, 'steel')
  })
}
function dining(k: Kit) {
  for (const z of [11.45, 14.52, 17.6]) {
    table(k, -19.45, z, 2.32, 0.959)
    for (const s of signs)
      for (const t of signs) {
        const x = -19.45 + t * 0.565
        k.at(x, 0, z + 0.73 * s, (s > 0 ? pi : 0) + 0.098 * Math.sin(x + z), () =>
          chair(k, s * t === 1 ? red : teal),
        )
        if (sample(z + s + 3 * t) > 0.28) tray(k, x, 0.788, z + 0.243 * s, s === 1 ? pi + 0.09 : -0.071)
      }
    k.asset('plantSmall2', -19.45, 0.789, z, 0.237)
  }
  k.at(-15.97, 0, 14.02, -pi / 2, () => {
    k.box(0x0b7779, 0, 0.457, 0, 6.223, 0.903, 1.079, 'plastic', 0.051)
    k.box(cream, 0, 0.944, 0, 6.26, 0.088, 1.146, 'tile', 0.043)
    for (let i = -12; i <= 12; i++) k.box(0x38a6a1, i * 0.245, 0.483, 0.54, 0.047, 0.741, 0.021)
    for (let i = -2; i <= 2; i++) {
      k.box(gray, i * 0.76, 0.999, 0, 0.701, 0.078, 0.616, 'steel', 0.03)
      k.box(colors[i + 3], i * 0.76, 1.045, 0, 0.608, 0.052, 0.492, 'plastic', 0.025)
    }
    for (const u of signs) {
      k.box(steel, 2.03 * u, 1.259, 0.026, 0.05, 0.553, 0.05, 'steel')
      k.box(steel, u * 2.03, 1.55, 0.1, 0.052, 0.055, 0.702, 'steel')
    }
    k.box(0xd6f7fc, 0, 1.35, 0.431, 4.097, 0.416, 0.029, 'pane')
    k.box(birch, 0, 1.57, 0.081, 4.24, 0.061, 0.838, 'wood')
    k.box(0xfff0a2, 0, 1.534, 0.439, 4.17, 0.052, 0.057, 'bulb')
    k.asset('kitchenCoffeeMachine', 2.61, 0.989, 0, 0.626)
    tray(k, -2.61, 0.99, 0, 0)
    k.shade(0, 0, 8.83, 2.2)
  })
  frame(k, 25, -15.213, 2.386, 14.01, 3.88, 1.11, -pi / 2, navy)
  for (const z of [12.29, 15.73]) k.bar(steel, [-15.216, 2.85, z], [-15.216, 3.4, z], 0.023)
  frame(k, 3, -18.05, 3.38, 8.186, 2.65, 0.969)
  frame(k, 14, -16.35, 2.236, 19.48, 1.36, 1.96, pi)
  frame(k, 18, -19.38, 2.037, 19.48, 3.485, 1.64, pi)
}
function lounge(k: Kit) {
  k.box(0x4098a4, 18.26, 0.003, -14.65, 5.026, 0.005, 4.64, 'cloth')
  for (const x of [20.72, 15.83])
    k.asset('loungeSofa', x, 0.009, -14.65, 2.959, x > 18 ? -pi / 2 : pi / 2, 'x')
  k.asset('loungeChairRelax', 18.3, 0, -18.42, 1.14, 0.17, 'x')
  k.asset('lampRoundFloor', 20.56, 0, -17.359, 1.865)
  k.box(0xbe7144, 18.31, 0.456, -14.65, 1.32, 0.11, 1.76, 'wood', 0.055)
  for (const s of signs)
    for (const t of signs)
      k.bar(
        timber,
        [18.31 + 0.574 * s, 0.01, -14.65 + 0.755 * t],
        [18.31 + 0.48 * s, 0.43, -14.65 + 0.683 * t],
        0.046,
        'wood',
      )
  k.shade(18.31, -14.65, 2.56, 3.36)
  k.asset('plantSmall2', 18.31, 0.513, -14.51, 0.486)
  book(k, 18.62, 0.513, -15.036, 2)
  book(k, 18.16, 0.513, -14.118, 3, true)
  for (let i = 0; i < 3; i++) frame(k, [13, 7, 31][i], 16.43 + i * 1.79, 2.397, -19.491, 1.346, 2.04)
  k.asset('bear', 15.38, 1.938, -11.68, 0.487, pi / 2)
}

function corridor(k: Kit, b: Block) {
  const { x, z, kind } = b
  const s = Math.sign(x)
  if (kind === 'lockers') {
    k.at(x, 0, z, (-s * pi) / 2, () => {
      lockers(k, 4.82, 10, 2)
      k.asset('plantSmall2', 1.885, 1.1, 0, 0.346)
      book(k, -1.6, 1.1, 0, 8)
    })
  } else if (kind === 'bench') {
    k.at(x, 0, z, (s * pi) / 2, () => {
      for (const t of signs) {
        k.curve(
          steel,
          [
            [t * 0.917, 0.013, -0.19],
            [t * 0.917, 0.365, -0.17],
            [t * 0.917, 0.392, 0.166],
            [t * 0.917, 0.015, 0.187],
          ],
          0.038,
        )
        k.bar(steel, [t * 0.917, 0.35, -0.17], [t * 0.917, 0.87, -0.245], 0.03)
      }
      for (let i = 0; i < 4; i++)
        k.box(birch, 0, 0.438, -0.154 + i * 0.112, 2.284, 0.064, 0.106, 'wood', 0.023)
      for (let i = 0; i < 2; i++)
        k.box(birch, 0, 0.649 + i * 0.127, -0.172 - 0.025 * i, 2.297, 0.111, 0.064, 'wood', 0.02)
      k.shade(0, 0, 3.72, 1.295)
      frame(k, 18, 0, 1.573, -0.259, 2.136, 0.804)
    })
  } else if (kind === 'bin') {
    k.bar(gray, [x, 0.008, z], [x, 0.713, z], 0.241, 'steel')
    k.bar(teal, [x, 0.69, z], [x, 0.779, z], 0.264, 'plastic')
    k.bar(navy, [x, 0.776, z], [x, 0.787, z], 0.197, 'rubber')
    k.ring(cream, x, 0.75, z, 0.258, 0.014)
    k.shade(x, z, 1, 0.96)
  }
}
function concourse(k: Kit, b: Block) {
  const { x, z } = b
  if (b.kind === 'planter') k.asset('pottedPlant', x, 0, z, 1.625, 0.21 * z)
  if (b.kind !== 'welcome') return
  const u = x * z > 0
  k.at(x, 0, z, z > 0 ? pi : 0, () => {
    k.box(navy, 0, 0.514, 0, 5.133, 1.022, 1.286, 'plastic', 0.123)
    k.box(0xe19e5b, 0, 1.068, 0, 5.296, 0.121, 1.393, 'wood', 0.058)
    k.box(u ? blue : red, 0, 0.554, 0.647, 4.85, 0.726, 0.09, 'plastic', 0.044)
    k.label(u ? 28 : 27, 0, 0.541, 0.696, 2.32, 0.691)
    for (const s of signs) {
      k.label(19, 1.847 * s, 0.543, 0.697, 1.047, 0.569)
      k.asset('computerScreen', 1.33 * s, 1.131, 0.048, 0.518, pi + 0.1 * s)
      k.asset('computerKeyboard', 1.33 * s, 1.131, -0.34, 0.553, pi, 'x')
      k.asset('chairModernCushion', 1.33 * s, 0, -1.14, 0.94, 0.13 * s)
    }
    k.asset('plantSmall2', -0.112, 1.131, 0, 0.498)
    k.shade(0, 0, 8.44, 2.57)
  })
}

export function interiors(art: Workshop, scene: T.Scene, blocks: Block[]) {
  for (const t of signs) {
    const wing = blocks.filter((b) => b.z * t > 0)
    art.room(scene, 0, t * 26, 39, (k) => {
      for (const b of wing) concourse(k, b)
    })
    for (const s of signs)
      art.room(scene, 13 * s, t * 14, 18.6, (k) => {
        for (const b of wing) if (b.x * s > 0) corridor(k, b)
      })
  }
  for (const s of signs)
    for (const t of signs) {
      const local = blocks.filter((b) => b.x * s > 15 && b.z * t >= 8 && b.z * t <= 19.8)
      // Keep collision silhouettes through the portals. Tiny book spines and
      // gilding are a separate detail level, never needed from the opposite wing.
      art.room(scene, s * 18.25, t * 13.85, 20, (k) => {
        for (const b of local) {
          if (b.kind === 'shelf' || b.kind === 'stack') bookcase(k, b, false)
          if (b.kind === 'pupil') pupil(k, b)
        }
        if (s > 0 && t > 0) classroom(k)
        if (s < 0 && t < 0) library(k)
        if (s < 0 && t > 0) dining(k)
        if (s > 0 && t < 0) lounge(k)
      })
      art.room(scene, s * 18.25, t * 13.85, 12, (k) => {
        for (const b of local) if (b.kind === 'shelf' || b.kind === 'stack') bookcase(k, b, true)
      })
    }
}
