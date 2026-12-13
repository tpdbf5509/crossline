export const routes = {
  lobby: true,
  loadout: true,
  settings: true,
  play: true,
  room: true,
  practice: true,
  results: true,
  login: false,
  party: false,
  friends: false,
  history: false,
  tutorial: false,
  shop: false,
  inventory: false,
  rewards: false,
  rank: false,
  season: false,
  achievements: false,
  profile: false,
  reports: false,
  patchNotes: false,
  replay: false,
  admin: false,
}
export interface Profile {
  id: string
  nickname: string
  level: number
  xp: number
  coins: number
  tokens: number
  items: string[]
  titles: string[]
  achievements: string[]
  tier: string
}
export interface Party {
  leader: string
  members: string[]
  invitations: string[]
}
export interface Account {
  authenticate(method: 'guest' | 'email' | 'social'): Promise<Profile>
  linkIdentity(): Promise<Profile>
  friends(): Promise<string[]>
  party(): Promise<Party>
}
export interface Settlement {
  matchId: string
  mode: string
  map: string
  participants: { id: string; kills: number; deaths: number; assists: number; won: boolean }[]
}
export interface Persistence {
  enqueue(result: Settlement): Promise<void>
  purchase(itemId: string, userId: string, requestId: string): Promise<void>
  openBox(userId: string, boxId: string): Promise<void>
}
export interface Moderation {
  report(matchId: string, target: string, reason: string): Promise<void>
  audit(actor: string, action: string, target: string): Promise<void>
}
export interface Vehicle {
  id: number
  type: string
  driver: number | null
  x: number
  z: number
  yaw: number
  speed: number
}
export interface Replay<T> {
  tick: number
  frame: T
  eventIds: number[]
}
