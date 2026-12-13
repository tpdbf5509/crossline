export interface Asset {
  id: string
  sourceURL: string
  license: string
  attribution: string
  author: string
  fileHash: string
  version: string
  triangleCount?: number
  textureSize?: number
}
