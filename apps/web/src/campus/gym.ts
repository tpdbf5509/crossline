import * as T from 'three'
import { Kit, pi, navy, steel, white, timber, teal, cream, birch, red, gold, blue, signs } from './kit.ts'
import type { Block } from '../../../../packages/game-config/maps.ts'

function windowArch(k: Kit) {
  // A real extruded opening. 4.42m clear span, segmented brick archivolt,
  // fanlight and painted timber glazing bars. Local +Z faces the court.
  const profile = new T.Shape()
  profile.moveTo(-3, 0)
  profile.lineTo(-2.21, 0)
  profile.lineTo(-2.21, 2.26)
  profile.absarc(0, 2.26, 2.21, pi, 0, true)
  profile.lineTo(2.21, 0)
  profile.lineTo(3, 0)
  profile.lineTo(3, 5.55)
  profile.lineTo(-3, 5.55)
  profile.closePath()
  const wall = new T.ExtrudeGeometry(profile, { depth: 0.32, bevelEnabled: false, curveSegments: 12 })
  k.part(wall, 0xffe1b6, 'paint', new T.Matrix4().makeTranslation(0, 0, -0.16))
  for (const s of signs) {
    k.box(0xb85c38, 2.29 * s, 1.13, 0.165, 0.18, 2.26, 0.15, 'brick')
    k.box(timber, 2.29 * s, 2.26, 0.18, 0.32, 0.15, 0.27, 'wood')
    k.box(steel, s * 2.18, 1.13, 0, 0.09, 2.26, 0.1, 'steel')
  }
  for (let j = 0; j <= 24; j++) {
    const a = ((j + 0.5) * pi) / 25
    k.at(
      Math.cos(a) * 2.305,
      2.26 + Math.sin(a) * 2.305,
      0.15,
      -0,
      () => {
        k.box(
          j === 12 ? birch : j % 2 ? 0xd47a45 : 0xc5663c,
          0,
          0,
          0,
          0.3,
          j === 12 ? 0.36 : 0.21,
          0.17,
          'brick',
        )
        k.box(steel, 0, -0.153, -0.15, 0.293, 0.088, 0.11, 'steel')
      },
      0,
      a - pi / 2,
    )
  }
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.55,
      h = 2.26 + Math.sqrt(2.17 ** 2 - x * x)
    k.box(steel, x, h / 2, 0, j % 2 ? 0.042 : 0.077, h, 0.073, 'steel')
  }
  for (const y of [1.09, 2.26, 3.3]) {
    k.box(steel, 0, y, 0.01, y > 3 ? 3.84 : 4.42, y === 2.26 ? 0.104 : 0.054, 0.095, 'steel')
  }
  k.box(timber, 0, 0, 0.06, 4.94, 0.15, 0.64, 'wood')
  k.box(0xc0efff, 0, 2.25, -0.085, 4.44, 4.5, 0.015, 'pane')
}

function hoop(k: Kit) {
  for (const s of signs) {
    k.bar(navy, [s * 0.85, 5.1, -0.05], [s * 0.85, 3.78, 1.9], 0.085, 'steel', true)
    k.bar(steel, [s * 0.85, 7.25, -0.1], [s * 0.85, 3.78, 1.9], 0.05)
    k.bar(steel, [s * 0.85, 4.42, -0.05], [s * 0.85, 3.78, 1.87], 0.055, 'steel', true)
    k.box(white, s * 0.377, 3.43, 2.01, 0.066, 0.63, 0.04)
  }
  k.box(0xc7ecff, 0, 3.75, 1.95, 2.4, 1.43, 0.07, 'pane')
  for (const s of signs) {
    k.box(navy, 1.21 * s, 3.75, 1.96, 0.085, 1.52, 0.13)
    k.box(navy, 0, 3.75 + s * 0.716, 1.96, 2.43, 0.091, 0.14)
    k.box(white, 0, 3.43 + s * 0.307, 2.01, 0.82, 0.063, 0.05)
  }
  k.box(red, 0, 3.12, 2.104, 0.29, 0.16, 0.22, 'steel')
  k.ring(0xff4729, 0, 3.085, 2.46, 0.31, 0.035)
  for (let i = 0; i < 12; i++) {
    for (const s of signs) {
      const a = (i * pi) / 6
      k.bar(
        white,
        [Math.cos(a) * 0.31, 3.07, 2.46 + Math.sin(a) * 0.31],
        [Math.cos(a + s) * 0.2, 2.58, 2.46 + Math.sin(a + s) * 0.2],
        0.014,
        'paint',
      )
    }
  }
  k.ring(white, 0, 2.58, 2.46, 0.202, 0.014)
}
function truss(k: Kit) {
  k.box(steel, 0, 10.32, 0, 22.6, 0.21, 0.28, 'steel')
  for (const s of signs) {
    k.bar(timber, [0, 12.52, 0], [s * 11.35, 10.93, 0], 0.18, 'wood', true)
    k.bar(steel, [s * 8.55, 10.34, 0], [s * 11.02, 8.75, 0], 0.111, 'steel', true)
    for (let i = 0; i < 4; i++) {
      const x = i * 2.74 * s
      k.bar(steel, [x, 10.33, 0], [x, 12.45 - 0.38 * i, 0], 0.064, 'steel', true)
      k.bar(steel, [x + 2.74 * s, 10.33, 0], [x, 12.43 - 0.38 * i, 0], 0.057, 'steel', true)
      k.box(steel, x, 10.34, 0, 0.33, 0.34, 0.35)
    }
  }
}

export function gym(k: Kit) {
  // Maple perimeter, painted keys, inlaid sidelines and a three-colour centre seal.
  k.box(0xffb874, 0, -0.105, 0, 22.48, 0.21, 36, 'maple')
  for (const s of signs) {
    k.box(0x148b9f, s * 9.75, 0.003, 0, 2.78, 0.006, 36, 'maple')
    k.box(white, s * 8.35, 0.009, 0, 0.104, 0.008, 28.6)
    k.box(white, 0, 0.009, s * 14.25, 16.8, 0.008, 0.104)
    k.box(s === 1 ? 0x2079b2 : 0xed6740, 0, 0.003, s * 11.75, 5.08, 0.005, 4.99, 'maple')
    k.ring(white, 0, 0.009, 9.27 * s, 2.54, 0.047)
    for (const j of signs) {
      k.box(white, 2.54 * j, 0.011, 11.76 * s, 0.09, 0.008, 5.06)
      k.box(white, 6.92 * j, 0.009, 12.82 * s, 0.085, 0.009, 2.9)
    }
    k.box(white, 0, 0.009, 9.27 * s, 5.08, 0.01, 0.083)
    for (let i = 0; i < 52; i++) {
      const a = ((i + 0.5) * pi) / 52
      k.at(6.92 * Math.cos(a), 0.011, s * (11.38 - 6.92 * Math.sin(a)), s * (a - pi / 2), () =>
        k.box(white, 0, 0, 0, 0.425, 0.009, 0.092),
      )
    }
    k.at(0, 0, -s * 18, s === 1 ? 0 : pi, () => {
      hoop(k)
      k.box(0xffd6a4, 0, 7.9, 0, 22.5, 7.4, 0.32)
      k.box(timber, 0, 4.2, 0, 9.1, 0.28, 0.56, 'wood')
      k.box(steel, 0, 6.34, 0.235, 5.7, 2.23, 0.22, 'steel', 0.09)
      k.label(0, 0, 6.34, 0.357, 5.48, 2.03)
      k.box(gold, 0, 7.51, 0.26, 5.32, 0.057, 0.24, 'bulb')
      k.label(19, 0, 9.1, 0.19, 4.65, 2.33)
      for (const j of signs) {
        k.box(0xd85b36, j * 7.88, 2.1, 0, 6.75, 4.2, 0.32, 'brick')
        for (const x of [4.5, 8.28, 10.84]) {
          k.box(0xca603a, j * x, 5.37, 0.13, 0.38, 10.74, 0.45, 'brick')
          k.box(timber, j * x, 4.17, 0.2, 0.48, 0.17, 0.55, 'wood')
        }
        k.box(teal, j * 6.34, 2.83, 0.18, 3.32, 2.67, 0.13, 'rubber')
        for (let h = 0; h < 6; h++) k.box(navy, j * (4.87 + h * 0.525), 2.83, 0.26, 0.026, 2.69, 0.023)
        k.box(steel, j * 6.37, 8.76, 0.37, 2.72, 0.105, 0.105)
        k.box(s * j > 0 ? blue : red, j * 6.37, 6.9, 0.36, 2.17, 3.75, 0.046, 'cloth')
        k.label(s * j > 0 ? 20 : 21, j * 6.37, 6.9, 0.39, 2.17, 3.75)
        k.label(s === 1 ? 6 : 5, j * 6.36, 2.91, 0.302, 2.25, 1.42)
        // Banked seating with timber nosings and an inset aisle.
        for (let i = 0; i < 5; i++) {
          const h = 0.402 * (i + 1)
          k.box(navy, 7.45 * j, h / 2, 2.67 - i * 0.57, 5.56, h, 0.57)
          for (const d of signs) {
            k.box(
              i === 4 ? 0x169cac : 0x276bc7,
              7.45 * j + d * 1.61,
              h,
              2.68 - i * 0.57,
              2.31,
              0.114,
              0.58,
              'plastic',
              0.047,
            )
            k.box(0x74c4f5, 7.45 * j + d * 1.61, h, 2.97 - i * 0.57, 2.29, 0.031, 0.016)
          }
          k.box(gold, 7.45 * j, h, 2.68 - i * 0.57, 0.87, 0.078, 0.59)
          k.box(birch, 7.45 * j, h - 0.18, 2.95 - i * 0.57, 0.87, 0.104, 0.25, 'wood')
        }
        k.shade(7.45 * j, 2.87, 8.67, 1.4, 0.014)
      }
    })
    k.at(s * 11.25, 0, 0, (-s * pi) / 2, () => {
      for (let i = -15; i <= 15; i += 6) k.at(i, 5.55, 0, 0, () => windowArch(k))
      for (let i = -18; i <= 18; i += 6) {
        k.box(0xbf5b39, i, 8.18, 0.18, 0.52, 5.94, 0.51, 'brick')
        k.box(0xf8b472, i, 5.52, 0.18, 0.68, 0.24, 0.68, 'wood')
        k.box(steel, i, 10.6, 0.16, 0.75, 0.62, 0.71, 'steel')
      }
      k.box(timber, 0, 5.42, 0.1, 36, 0.25, 0.56, 'wood')
      k.box(0xf7ac57, 0, 5.23, 0.15, 36, 0.083, 0.34)
      k.box(steel, 0, 10.81, 0.1, 36, 0.26, 0.48, 'steel')
    })
    k.at(
      6.37 * s,
      11.8,
      0,
      0,
      () => {
        k.box(0xe6a266, 0, 0, 0, 10.08, 0.18, 36.45, 'wood')
        for (let j = -4; j <= 4; j++) k.box(0x91452c, j, -0.12, 0, 0.099, 0.17, 36.4, 'wood')
      },
      0,
      -s * 0.139,
    )
    k.box(steel, s * 1.45, 12.34, 0, 0.19, 0.26, 36.4, 'steel')
    for (let i = -12; i <= 12; i += 6) {
      k.bar(steel, [s * 5.25, 11.35, i], [s * 5.25, 9.12, i], 0.033)
      k.bar(navy, [s * 5.25, 9.12, i], [s * 5.25, 8.99, i], 0.525)
      k.bar(0xffedc5, [s * 5.25, 9, i], [s * 5.25, 8.61, i], 0.49, 'bulb')
      k.ring(steel, s * 5.25, 8.64, i, 0.493, 0.039, 'steel')
    }
  }
  for (let z = -18; z <= 18; z += 6) k.at(0, 0, z, 0, () => truss(k))
  for (let z = -17; z <= 17; z += 2) k.box(steel, 0, 12.39, z, 2.94, 0.08, 0.06, 'steel')
  k.box(white, 0, 0.01, 0, 16.7, 0.008, 0.09)
  k.ring(white, 0, 0.008, 0, 2.76, 0.064)
  k.ring(navy, 0, 0.008, 0, 2.62, 0.048)
  k.label(19, 0, 0.022, 0, 4.95, 2.47, 0, -pi / 2)
}

export function equipment(k: Kit, b: Block) {
  const { x, z, w, h, d } = b
  k.at(x, 0, z, 0, () => {
    if (b.kind === 'crate') {
      for (let j = 0; j < 5; j++) {
        k.box(
          j % 2 ? 0xfdb368 : birch,
          0,
          0.105 + j * 0.201,
          0,
          w - j * 0.065,
          0.203,
          d - j * 0.06,
          'wood',
          0.035,
        )
        for (const s of signs) {
          k.box(timber, (s * (w - j * 0.065)) / 2, 0.11 + j * 0.201, 0, 0.014, 0.097, 0.35, 'rubber', 0.006)
          k.box(navy, 0, 0.11 + j * 0.201, (s * (d - j * 0.06)) / 2, 0.4, 0.066, 0.018, 'rubber')
        }
      }
      k.box(0x923523, 0, 1.011, 0, w - 0.23, 0.086, d - 0.22, 'rubber')
      k.box(0xef6334, 0, 1.117, 0, w - 0.24, 0.226, d - 0.22, 'cloth', 0.09)
    } else {
      for (let i = 0; i < 4; i++) {
        k.box(i % 2 ? 0x2a70b8 : 0x184480, 0, 0.21 + 0.41 * i, 0, w, 0.4, d, 'cloth', 0.086)
        for (const s of signs) k.box(navy, (s * w) / 2, 0.206 + 0.41 * i, 0, 0.04, 0.11, 0.47, 'rubber')
      }
      for (const s of signs) {
        k.box(gold, s * 0.96, h / 2, 0, 0.14, h + 0.021, d + 0.019, 'cloth', 0.036)
        k.label(19, 0, 0.84, s * (d / 2 + 0.014), 1.42, 0.68, s === 1 ? 0 : pi)
      }
    }
    k.shade(0, 0, w * 1.86, d * 1.83, 0.017)
  })
}
