import { schoolPlan } from './school.ts'
export type Block = {
  kind: string
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  hp: number
}
export const maps = ['스카이 캠퍼스', '군사 기지', '건설 현장', '대형 사무실', '도심 번화가']
export const mapVersion = 'arena-5'
function build(map: number) {
  const blocks: Block[] = []
  function rect(kind: string, x: number, z: number, w: number, h: number, d: number, hp = 0, base = 0) {
    blocks.push({ kind, x, y: base + h / 2, z, w, h, d, hp })
  }
  rect('floor', 0, 0, 46, 1, 62, 0, -1)
  if (map === 0) {
    schoolPlan(rect)
    return blocks
  }
  for (const s of [-1, 1]) {
    rect('end', 0, s * 30, 46, 7, 1)
    rect('side', s * 22, 0, 1, 7, 60)
    if (map === 1) {
      rect('canopy', s * 14, 0, 15, 0.48, 32, 0, 6)
      rect('hangar', s * 19, 0, 1, 6, 27)
      rect('container', s * 5, s * 7, 3, 3, 7)
      rect('container', s * 14, -s * 6, 3, 2.5, 9)
      rect('crate', s * 9, -s * 2, 2, 1.4, 2, 75)
      for (const t of [-1, 1]) {
        rect('steel', s * 7, t * 15, 1, 6, 1)
        rect('crate', s * 16, t * 14, 3, 1.4, 2.5, 75)
        rect('container', s * 7, t * 18, 7, 2.6, 2.5)
      }
    } else if (map === 2) {
      rect('slab', s * 14, 0, 6, 0.45, 30, 0, 4)
      for (let k = 1; k <= 5; k++) rect('stair', s * (3 + k * 1.5), s * 4, 1.52, k * 0.85, 3.25)
      for (const t of [-1, 1]) {
        rect('steel', s * 16, t * 12, 1, 9, 1)
        rect('steel', s * 12, t * 12, 1, 9, 1)
        rect('crate', s * 6, t * 14, 3, 1.33, 3, 110)
        rect('slab', s * 14, t * 12, 6, 0.4, 1.2, 0, 8.6)
      }
      rect('container', s * 17, -s * 18, 7, 2.6, 2)
      rect('crate', s * 4, -s * 5, 3, 1.35, 3, 100)
    } else if (map === 3) {
      rect('canopy', s * 11, 0, 22, 0.5, 60, 0, 6)
      rect('glass', s * 11, 0, 0.18, 4, 10, 35)
      rect('desk', s * 5, 0, 4, 1.05, 1.6, 55)
      for (const t of [-1, 1]) {
        rect('hall', s * 14, t * 13, 1, 6, 10)
        rect('locker', s * 17, t * 17, 2, 2.45, 5)
        rect('desk', s * 18, t * 9, 5, 1.1, 1.5, 65)
        rect('desk', s * 6, t * 16, 7, 1.1, 1.5, 65)
        rect('glass', s * 6, t * 12, 7, 4, 0.2, 35)
        rect('desk', s * 6, t * 8, 3.5, 1.1, 1.5, 65)
      }
    } else {
      for (const t of [-1, 1]) {
        rect('shop', s * 15, t * 6, 7, 4, 7)
        rect('shop', s * 15, t * 16, 7, 5, 6)
        rect('crate', s * 5, t * 6, 2, 1.6, 2, 90)
      }
      for (let k = 1; k <= 5; k++) rect('stair', s * (4 + k * 1.35), -s * 4, 1.4, k * 0.8, 3.7)
      rect('kiosk', s * 6, -s * 16, 6, 2.78, 3)
      rect('glass', s * 15, 0, 0.18, 2.2, 5, 45)
    }
  }
  return blocks
}
export const layouts = maps.map((_, index) => build(index))
export const blocks = layouts[0]
// Handshake covers the whole installed map catalogue (including code joins).
export const colliderHash =
  Array.from(JSON.stringify([mapVersion, layouts])).reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619),
    2166136261,
  ) >>> 0
