export const VERSION = 4,
  HZ = 64,
  STEP = 1 / HZ,
  SNAP_EVERY = 2,
  CAP = 20,
  ROOM_CAP = 10,
  GRACE = 60000,
  HP = 100
export const modes = ['tdm', 'dm', 'brawl', 'royale', 'device', 'control'] as const
export type Mode = (typeof modes)[number]
export const liveModes = modes
export type LiveMode = (typeof liveModes)[number]
export const defaults = { map: 0, seconds: 480, limit: 50, respawn: 3, weather: 0, mode: 'tdm' as LiveMode }
export const weather = ['맑은 낮', '노을', '야간', '비']
export * from './maps.ts'
export const vehicles = [
  '자동차',
  '사무용 의자',
  '쇼핑카트',
  '전동 킥보드',
  '자전거',
  '스케이트보드',
  '오토바이',
  '골프 카트',
  '지게차',
  '로켓 추진 의자',
]
export const chaos = ['', '거대 머리', '무한 탄약', '바닥은 용암', '반동 폭주', '정전']
function weapon(
  id: string,
  name: string,
  damage: number,
  coverDamage: number,
  ms: number,
  mag: number,
  seconds: number,
  color: number,
  range = 90,
  pellets = 1,
) {
  return {
    id,
    name,
    damage,
    coverDamage,
    delay: Math.ceil((ms * HZ) / 1000),
    mag,
    reload: Math.ceil(seconds * HZ),
    color,
    range,
    pellets,
  }
}
export const gear = [
  weapon('ar01', '돌격소총', 6, 15, 150, 30, 2, 0xff642a),
  weapon('smg01', '기관단총', 4, 10, 100, 35, 1.8, 0x25dac7),
  weapon('sr01', '저격총', 70, 100, 1100, 5, 2.8, 0x8f84ff),
  weapon('sg01', '산탄총', 13, 8, 800, 6, 2.5, 0xf8425d, 22, 9),
  weapon('hg01', '권총', 10, 25, 300, 12, 1.5, 0xffb515),
  weapon('mg01', '미니건', 3, 8, 80, 100, 4, 0x72a6ff),
  weapon('rl01', '로켓 발사기', 40, 100, 1500, 1, 2.5, 0xed4352),
  weapon('banana01', '바나나 발사기', 8, 20, 650, 6, 2, 0xffd22a),
  weapon('pan01', '프라이팬', 26, 65, 650, 0, 0, 0x687389, 2.8),
  weapon('bat01', '야구방망이', 22, 55, 550, 0, 0, 0xfa9620, 3.1),
]
export const Key = {
  W: 1,
  S: 2,
  A: 4,
  D: 8,
  Run: 16,
  Jump: 32,
  Crouch: 64,
  Prone: 128,
  Slow: 256,
  Fire: 512,
  Ads: 1024,
  Reload: 2048,
  Fake: 4096,
  Emote: 8192,
  Melee: 16384,
  Use: 32768,
  LeanL: 65536,
  LeanR: 131072,
  Grab: 262144,
  Throw: 524288,
}
export type Input = { seq: number; ack: number; keys: number; yaw: number; pitch: number; weapon: number }
export const idle = (): Input => ({ seq: 0, ack: 0, keys: 0, yaw: 0, pitch: 0, weapon: 0 })
// Gameplay values only. Distinct steering, acceleration, drag, and capsule radius.
export const handling = [
  [20, 9, 1.9, 0.78, 0.978],
  [9, 18, 4, 0.49, 0.965],
  [10, 10, 2.2, 0.55, 0.991],
  [12, 15, 3.3, 0.41, 0.966],
  [13, 7, 2.55, 0.44, 0.98],
  [11, 8, 2.9, 0.42, 0.996],
  [22, 16, 2.12, 0.5, 0.982],
  [12, 8, 1.95, 0.7, 0.979],
  [7, 7, 2.3, 0.71, 0.949],
  [18, 22, 3.43, 0.52, 0.97],
].map(([top, accel, turn, radius, drag]) => ({ top, accel, turn, radius, drag }))
// Half-width, half-length and parked height in world units. Order follows vehicles.
// A driven vehicle also needs clearance for the seated character.
export const hulls = [
  [0.74, 0.97, 1.69],
  [0.43, 0.45, 1.39],
  [0.37, 0.51, 1.1],
  [0.25, 0.67, 1.16],
  [0.29, 0.84, 1.17],
  [0.22, 0.56, 0.23],
  [0.36, 0.85, 1.2],
  [0.74, 0.94, 1.69],
  [0.74, 1.04, 2],
  [0.56, 0.71, 1.39],
].map(([width, length, height]) => ({ width, length, height }))
export function fleet(practice: boolean, mode: LiveMode, map = 0) {
  const spots = [
    [9, 24],
    [2, 23],
    [-6, 21],
    [6, 21],
    [-10, 12],
    [10, -12],
    [-9, -24],
    [6, -21],
    [-6, -21],
    [-2, -23],
  ]
  const types = practice
    ? spots.map((_, i) => i)
    : mode === 'brawl'
      ? [1, 2, 3, 5, 7, 9]
      : map === 2
        ? [1, 2, 3, 5, 7, 8]
        : map === 4
          ? [0, 2, 3, 4, 5, 6]
          : [1, 2, 3, 4, 5, 7]
  return types.map((i) => ({
    type: i + 1,
    x: spots[i][0],
    z: spots[i][1],
    y: 0,
    yaw: spots[i][1] < 0 ? Math.PI : 0,
    driver: 0,
  }))
}
export type Ride = ReturnType<typeof fleet>[number]
export const teamGame = (mode: Mode) => mode === 'tdm' || mode === 'device' || mode === 'control'
export const controlPoints = [
  [-10, -8],
  [0, 0],
  [10, 8],
]
export const station = [0, -12]
export const itemSpots = [
  [-3, 19],
  [3, -19],
  [9, 10],
  [-9, -10],
  [0, 0],
  [18, 0],
  [-18, 0],
  [9, -8],
  [-9, 8],
  [3, 14],
  [-3, -14],
]
export const modeNames = [
  '팀 데스매치',
  '개인 데스매치',
  '코믹 난투전',
  '배틀로얄',
  '폭탄 설치 / 해체',
  '점령전',
]
export type Objective = {
  owners: number[]
  radius: number
  installed: boolean
  progress: number
  actor: number
  items: number[]
  round: number
}
export function objectives(): Objective {
  return { owners: [-1, -1, -1], radius: 38, installed: false, progress: 0, actor: 0, items: [], round: 1 }
}

export const paintKeys = ['', 'blue', 'lime', 'cherry', 'violet', 'black', 'gold']
export const paints = [undefined, 0x187bff, 0x97e700, 0xff2461, 0x9961ff, 0x333647, 0xffcf10]

export const propNames = ['의자', '책상', '쓰레기통', '소화기']
export function props() {
  return [
    [-2, 22],
    [-13, 22],
    [13, 22],
    [4, 22],
    [2, -22],
    [13, -22],
    [-13, -22],
    [-4, -22],
  ].map(([x, z], id) => ({ id, kind: id % 4, x, y: 0.5, z, owner: 0, vx: 0, vy: 0, vz: 0, air: 0, from: 0 }))
}
export type Prop = ReturnType<typeof props>[number]
