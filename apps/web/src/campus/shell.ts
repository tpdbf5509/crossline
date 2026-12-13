import * as T from 'three'
import { Kit, pi, signs, blue, birch, white, navy, steel, red, gold, cream, timber, teal } from './kit.ts'
import type { Block } from '../../../../packages/game-config/maps.ts'

function panels(k: Kit, w: number, height: number, base: number, count: number, frame = steel, glass = true) {
  const step = w / count
  if (glass) k.box(0xaff5ff, 0, base + height * 0.5, 0, w, height, 0.014, 'pane')
  for (let i = 0; i <= count; i++) {
    const x = i * step - w * 0.5
    k.box(frame, x, base + height * 0.5, 0, i % 2 ? 0.056 : 0.105, height, 0.115, 'steel')
  }
  for (const y of [0, 0.73, 1]) k.box(frame, 0, base + y * height, 0, w, 0.087, 0.14, 'steel')
  k.box(timber, 0, base, 0.036, w + 0.034, 0.113, 0.28, 'wood')
}
function perimeter(k: Kit, width: number, h: number, count: number) {
  const sill = 0.88,
    top = h - 0.65
  k.box(0xb3d2d7, 0, sill / 2, 0, width, sill, 0.26)
  k.box(timber, 0, 0.071, 0, width, 0.14, 0.33, 'wood')
  k.box(cream, 0, (h + top) * 0.5, 0, width, h - top, 0.26)
  panels(k, width, top - sill, sill, count)
  for (let j = 0; j <= count; j += 4) {
    const x = width * (j / count - 0.5)
    k.box(0xffdfaf, x, h / 2, 0, 0.21, h, 0.45)
    k.box(0xc47845, x, 0.084, 0, 0.25, 0.16, 0.51, 'wood')
  }
}
function rail(k: Kit, w: number) {
  for (let i = 0; i <= Math.ceil(w / 0.83); i++)
    k.box(steel, w * (i / Math.ceil(w / 0.83) - 0.5), 0.52, 0, 0.055, 1.04, 0.075, 'steel')
  k.box(0x97cfff, 0, 0.47, 0, w, 0.77, 0.022, 'pane')
  k.box(steel, 0, 0.21, 0, w, 0.06, 0.044, 'steel')
  k.box(gold, 0, 1.02, 0, w, 0.092, 0.12, 'plastic', 0.032)
}
export function glazing(k: Kit, b: Block) {
  k.at(b.x, 0, b.z, pi / 2, () => {
    panels(k, b.d, b.h, 0, 4, steel)
    for (const y of [1.07, 1.18]) k.box(0xb6e5ef, 0, y, 0, b.d, 0.054, 0.045)
    for (let i = -2; i <= 2; i++)
      k.at(i + 0.3, 1.47, 0, 0, () => k.box(gold, 0, 0, 0, 0.082, 0.29, 0.06), 0, -0.4)
  })
}
export function doors(k: Kit) {
  for (const s of signs) {
    k.at(0.644 * s, 0, 0, 0, () => {
      k.box(teal, 0, 0.57, 0, 1.274, 1.14, 0.131, 'plastic', 0.035)
      k.box(teal, 0, 2.521, 0, 1.274, 0.41, 0.131, 'plastic')
      panels(k, 1.07, 1.21, 1.12, 1)
      for (const u of signs) k.box(teal, u * 0.579, 1.69, 0, 0.122, 1.38, 0.133, 'plastic')
      k.box(steel, 0, 0.19, 0, 1.27, 0.22, 0.154, 'steel')
      k.box(white, -s * 0.456, 0.99, 0, 0.136, 0.52, 0.157, 'steel', 0.032)
      for (const u of signs) k.bar(gold, [-s * 0.456, 0.8, u * 0.136], [-s * 0.456, 1.21, u * 0.136], 0.035)
    })
  }
}
export function fixture(k: Kit, x: number, y: number, z: number, angle = 0, w = 1.92) {
  k.at(x, y, z, angle, () => {
    for (const s of signs) k.box(steel, s * w * 0.34, -0.094, 0, 0.031, 0.19, 0.036, 'steel')
    k.box(0x627184, 0, -0.223, 0, w, 0.093, 0.36, 'steel')
    k.box(0xfffcec, 0, -0.29, 0, w - 0.087, 0.056, 0.292, 'bulb')
    k.shade(0, 0, w * 2.3, 1.52, -0.313, 0xffeabd, true)
  })
}
function ceiling(k: Kit, x: number, y: number, z: number, w: number, d: number) {
  k.box(0xe2e5dd, x, y + 0.103, z, w, 0.2, d, 'concrete')
  for (let i = -w / 2; i <= w / 2; i += 1.25) k.box(0x98a4af, x + i, y, z, 0.019, 0.019, d)
  for (let i = -d / 2; i <= d / 2; i += 1.25) k.box(0x98a4af, x, y, z + i, w, 0.021, 0.019)
}
function curtain(k: Kit) {
  const g = new T.PlaneGeometry(0.64, 3.37, 24, 6),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    p.setZ(i, Math.cos(x * 47 + y * 0.43) * 0.069)
    p.setX(i, x * (0.84 - 0.13 * y - 0.22 * Math.cos(y * 3)))
  }
  g.computeVertexNormals()
  k.part(g, 0x52b8c2, 'cloth')
}

export function shell(k: Kit, blocks: Block[]) {
  for (const s of signs) {
    k.box(0xffc489, s * 13.13, -0.105, 0, 3.76, 0.21, 39.6, 'maple')
    k.box(0xedefe1, s * 18.25, -0.1, 0, 6.5, 0.2, 16, 'tile')
    for (const x of [11.76, 14.51]) {
      k.box(gold, s * x, 0.003, 0, 0.089, 0.005, 39.35)
      k.box(navy, s * (x + 0.07), 0.003, 0, 0.026, 0.005, 39.35)
    }
    k.at(s * 21.63, 0, 0, (-s * pi) / 2, () => perimeter(k, 16, 6.45, 16))
    ceiling(k, s * 18.88, 6.45, 0, 5.24, 16)
    for (const z of [-5, 0, 5]) fixture(k, s * 18.88, 6.45, z, 0, 3.5)
    for (let i = -8; i <= 8; i++) k.box(steel, s * 13.9, 6.46, i, 5.04, 0.14, 0.09, 'steel')
    for (const x of [11.3, 13.75, 16.15]) k.box(steel, s * x, 6.4, 0, 0.14, 0.24, 16, 'steel')
    k.box(0xc0e7ff, s * 13.78, 6.52, 0, 5, 0.03, 16, 'pane')
    for (const t of signs) {
      const x = s * 18.25,
        z = t * 13.85,
        mark = s > 0 ? (t > 0 ? 1 : 4) : t > 0 ? 3 : 2
      const isCafe = s < 0 && t > 0
      k.box(isCafe ? 0xfff4de : 0xebb37b, x, -0.106, z, 6.5, 0.212, 11.7, isCafe ? 'tile' : 'maple')
      ceiling(k, 16.43 * s, 4.2, z, 10.15, 11.7)
      k.at(s * 21.63, 0, z, (-s * pi) / 2, () => {
        perimeter(k, 11.7, 4.2, 12)
        k.box(steel, 0, 3.68, 0.22, 11.6, 0.068, 0.09, 'steel')
        for (const u of [-1, 1]) for (const v of [1.94, 5.38]) k.at(u * v, 1.98, 0.274, 0, () => curtain(k))
      })
      for (const u of [-1, 0, 1]) {
        fixture(k, x, 4.2, z + 3.47 * u, 0, 2.75)
        fixture(k, s * 13.11, 4.2, z + 3.93 * u, pi / 2, 1.75)
      }
      const w = 6.8
      k.at(s * 15, 0, t * 14, (-s * pi) / 2, () => {
        k.box(0x5886a3, 0, 0.682, 0, w, 1.365, 0.26)
        panels(k, w, 1.83, 1.36, 6, timber)
        k.box(cream, 0, 3.69, 0, w, 1.02, 0.26)
        for (const u of signs) {
          k.box(cream, u * 3.39, 2.1, 0, 0.22, 4.2, 0.38)
          k.box(timber, u * 3.39, 1.67, 0, 0.104, 3.35, 0.41, 'wood')
          k.box(timber, 0, 4.12, u * 0.16, w, 0.126, 0.073, 'wood')
        }
        k.label(mark, 0, 3.712, 0.147, 2.1, 0.78)
        k.label(mark, 0, 3.712, -0.147, 2.1, 0.78, pi)
      })
      for (const a of [9.3, 18.2]) {
        const w = a === 9.3 ? 2.6 : 1.6
        k.at(s * 15, 0, t * a, (-s * pi) / 2, () => {
          k.box(timber, 0, 2.71, 0, w, 0.142, 0.39, 'wood')
          for (const u of signs) k.box(timber, (u * (w - 0.062)) / 2, 1.35, 0, 0.091, 2.7, 0.36, 'wood')
          k.box(teal, t * s * (w * 0.5 + 0.29), 1.32, 0, 0.55, 2.63, 0.314, 'plastic')
          k.box(steel, t * s * (w * 0.5 + 0.08), 1.07, 0.173, 0.074, 0.47, 0.083, 'steel')
          k.box(steel, 0, 3.16, 0.52, 0.054, 0.05, 0.95, 'steel')
          for (const u of signs) k.label(mark, u * 0.029, 2.94, 0.626, 0.68, 0.41, (u * pi) / 2)
        })
      }
      k.at(s * 18.05, 0, t * 8, t < 0 ? 0 : pi, () => {
        for (const u of signs) k.box(timber, 1.325 * u, 1.38, 0, 0.117, 2.76, 0.32, 'wood')
        k.box(timber, 0, 2.74, 0, 2.76, 0.118, 0.32, 'wood')
        k.label(mark, 0, 3.24, 0.138, 1.67, 0.68)
      })
      k.at(s * 11.25, 0, 14.7 * t, (-s * pi) / 2, () => {
        k.box(teal, 0, 1, 0, 6.6, 2, 0.36, 'rubber')
        for (let j = -5; j <= 5; j++) k.box(0x136077, j * 0.59, 1, 0.18, 0.027, 2, 0.024)
        panels(k, 6.6, 1.45, 2, 6)
        k.box(cream, 0, 3.8, 0, 6.6, 0.7, 0.36)
        k.box(timber, 0, 1.97, 0, 6.67, 0.089, 0.45, 'wood')
        k.label(8, 0, 3.84, -0.209, 1.94, 0.55, pi)
      })
      k.at(s * 11.25, 0, 9.6 * t, (s * pi) / 2, () => {
        k.label(0, 0, 3.54, 0.194, 2.65, 0.9)
        k.label(mark, 0, 3.54, -0.194, 2.65, 0.9, pi)
        for (const u of signs) k.box(0xbc5e40, 1.83 * u, 2.12, 0, 0.28, 4.24, 0.5, 'brick')
      })
    }
    // Open lobby and concourse, clerestory glazing, skylight and directional graphics.
    k.at(0, 0, -23.75 * s, s === 1 ? 0 : pi, () => {
      k.box(0xe9e8d9, 0, -0.1, 0, 43, 0.2, 11.5, 'tile')
      k.box(s === 1 ? 0xed6c3e : 0x337dbb, 0, 0.003, 2.5, 8.85, 0.005, 6.5, 'rubber')
      for (const u of signs) {
        k.box(gold, u * 4.43, 0.007, 2.5, 0.12, 0.008, 6.5)
        k.box(navy, u * 9.1, 0.003, 0, 0.175, 0.005, 11.48)
        k.box(cream, u * 12.63, 5.94, 0, 17.86, 0.22, 11.5)
        k.box(timber, u * 3.67, 5.74, 0, 0.25, 0.43, 11.5, 'wood')
        k.at(u * 21.63, 0, 0, (-u * pi) / 2, () => perimeter(k, 11.5, 5.84, 12))
        k.box(0xb15437, u * 11.26, 2.91, 5.54, 0.51, 5.82, 0.53, 'brick')
        k.box(navy, u * 18.25, 2.82, 3.91, 6.5, 5.68, 0.46)
        k.label(u === 1 ? 28 : 27, u * 18.25, 2.81, 3.66, 4.86, 1.94, pi)
        for (const v of [-2, 1, 4]) fixture(k, u * 9, 5.85, v, 0, 4)
        k.box(timber, u * 6.87, 3.26, 5.45, 3.66, 3.51, 0.074, 'wood')
        k.label(s > 0 ? 6 : 5, u * 6.87, 3.26, 5.4, 3.57, 3.45, pi)
        for (const a of [4.5, 9.24]) {
          k.box(0xc85d37, u * a, 2.96, 5.51, 0.47, 5.92, 0.63, 'brick')
          k.box(gold, u * a, 1.57, 5.51, 0.53, 0.155, 0.7)
          k.box(navy, u * a, 0.74, 5.51, 0.52, 1.48, 0.68, 'rubber')
        }
      }
      k.box(navy, 0, 4.95, 5.49, 9.21, 1.56, 0.42, 'steel')
      k.label(0, 0, 4.96, 5.256, 6.04, 1.42, pi)
      for (const u of signs) k.label(19, 3.61 * u, 4.98, 5.232, 1.95, 1.06, pi)
      for (let j = -5; j <= 5; j++) k.box(steel, 0, 5.84, j, 7.55, 0.25, 0.094, 'steel')
      for (let j = -2; j <= 2; j++) k.box(steel, 1.46 * j, 5.88, 0, 0.095, 0.18, 11.46, 'steel')
      k.at(0, 0, -5.88, 0, () => perimeter(k, 43, 5.85, 40))
    })
  }
  for (const b of blocks) {
    const { kind, x, y, z, w, h, d } = b
    if (kind === 'bay' && Math.abs(z) === 14) continue // glazed partition assembled above
    if (['partition', 'bay', 'pier', 'header', 'lintel', 'archBase'].includes(kind)) {
      k.box(cream, x, y, z, w, h, d)
      if (y - h / 2 < 0.1) {
        k.box(0x6b8da6, x, 0.604, z, w + 0.015, 1.207, d + 0.018)
        k.box(timber, x, 1.216, z, w + 0.035, 0.061, d + 0.035, 'wood')
        k.box(timber, x, 0.078, z, w + 0.074, 0.156, d + 0.074, 'wood')
      }
    } else if (kind === 'spine' && Math.abs(z) < 8) {
      k.box(0xd66a3f, x, y, z, w, h, d, 'brick')
      k.box(teal, x, 0.94, z, w + 0.07, 1.88, d, 'rubber')
      for (let j = -2.8; j <= 2.8; j += 0.56) k.box(0x17516c, x, 0.94, z + j, w + 0.081, 1.87, 0.014)
      k.box(timber, x, 1.915, z, w + 0.09, 0.07, d, 'wood')
      k.label(26, x - Math.sign(x) * 0.192, 2.48, z, 2.85, 0.88, (-Math.sign(x) * pi) / 2)
    } else if (kind === 'rise') {
      k.box(0xbac5d5, x, y, z, w, h, d, 'concrete')
      k.box(birch, x, h - 0.025, z, w, 0.05, d + 0.027, 'wood')
      k.box(gold, x, h - 0.034, z - 0.25, w, 0.068, 0.054)
      for (const s of signs) k.box(steel, x + s * 1.185, h + 0.5, z, 0.047, 0.98, 0.052, 'steel')
    } else if (kind === 'deck') {
      k.box(0x466085, x, y, z, w, h, d, 'steel')
      k.box(0xdfaf72, x, 3.274, z, w, 0.058, d, 'maple')
    } else if (kind === 'rail') {
      k.at(x, 3.3, z, w < d ? pi / 2 : 0, () => rail(k, Math.max(w, d)))
    }
  }
  for (const s of signs) {
    k.box(timber, s * 11.25, 5.48, 6.2, 0.49, 0.14, 3.66, 'wood')
    for (const u of signs) {
      const x = 20.12 * s + u * 1.185
      k.bar(gold, [x, 1.076, -4.58], [x, 4.376, 4.4], 0.054)
    }
    k.box(navy, 16 * s, 3.17, 4.29, 1.59, 0.305, 0.034)
    k.label(10, 16 * s, 3.17, 4.31, 1.55, 0.3)
    k.label(10, 16 * s, 3.17, 4.269, 1.55, 0.3, pi)
    k.label(11, 15.97 * s, 1.98, 7.855, 1.45, 1.59, pi)
    k.label(9, s * 11.451, 2.52, -2.49, 1.36, 0.57, (s * pi) / 2)
  }
}
