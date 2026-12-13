import type { WebSocket } from 'ws'
import { message } from '../../../packages/protocol/index.ts'

export class Parties {
  entries = new Map<string, Map<WebSocket, { name: string; skin: number }>>()
  links = new Map<WebSocket, string>()
  get(socket: WebSocket) {
    return this.entries.get(this.links.get(socket) ?? '')
  }
  host(socket: WebSocket) {
    return this.get(socket)?.keys().next().value === socket
  }
  join(ws: WebSocket, code: string, name: string, skin: number, create: boolean) {
    if (this.links.has(ws) || (create && this.entries.has(code))) return false
    if (create) this.entries.set(code, new Map())
    const group = this.entries.get(code)
    if (!group || group.size >= 5) return false
    group.set(ws, { name, skin })
    this.links.set(ws, code)
    this.refresh(code)
    return true
  }
  refresh(code: string) {
    const group = this.entries.get(code)
    if (!group) return
    let index = 0
    for (const ws of group.keys())
      ws.send(message('party', { code, members: [...group.values()], index: index++ }))
  }
  remove(ws: WebSocket) {
    const code = this.links.get(ws)
    if (!code) return
    const group = this.entries.get(code)
    this.links.delete(ws)
    group?.delete(ws)
    if (group?.size) this.refresh(code)
    else this.entries.delete(code)
  }
  launch(ws: WebSocket, code: string) {
    const group = this.get(ws)
    if (!group || !this.host(ws)) return
    for (const client of group.keys()) {
      this.links.delete(client)
      if (client !== ws) client.send(message('launch', { code }))
    }
    for (const [id, g] of this.entries) if (group === g) this.entries.delete(id)
  }
}
