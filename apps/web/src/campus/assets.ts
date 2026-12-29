import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'

const furniture = [
  'bear',
  'chairModernCushion',
  'computerKeyboard',
  'computerScreen',
  'kitchenCoffeeMachine',
  'lampRoundFloor',
  'loungeChairRelax',
  'loungeSofa',
  'plantSmall2',
  'pottedPlant',
  'speaker',
] as const
export type Model = (typeof furniture)[number]
export const glbs = new Map<Model, T.Group>()
export const tiles: Record<string, T.Texture> = {}
let pending: Promise<void> | undefined

// Page cache, shared by re-entry, rematches and replays. Mesh buffers are copied
// into room batches instead of attaching a loaded object to multiple scenes.
async function load(renderer: T.WebGLRenderer) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const ktx = new KTX2Loader().setWorkerLimit(2).detectSupport(renderer)
  let timer: ReturnType<typeof setTimeout> | undefined
  let expired = false
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        expired = true
        reject(Error('Campus assets timed out'))
      }, 45000)
    })
    const results = await Promise.race([
      timeout,
      Promise.allSettled([
        ...furniture
          .filter((name) => !glbs.has(name))
          .map(async (name) => {
            const { scene } = await loader.loadAsync(import.meta.env.BASE_URL + name + '.glb')
            if (expired) return
            scene.updateMatrixWorld()
            glbs.set(name, scene)
          }),
        ...['maple', 'terrazzo', 'canvas', 'masonry', 'roughness', 'grain']
          .filter((name) => !tiles[name])
          .map(async (name) => {
            const map = await ktx.loadAsync(import.meta.env.BASE_URL + name + '.ktx2')
            if (expired) {
              map.dispose()
              return
            }
            map.colorSpace = ['grain', 'roughness'].includes(name) ? T.NoColorSpace : T.SRGBColorSpace
            map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
            map.wrapS = map.wrapT = T.RepeatWrapping
            tiles[name] = map
          }),
      ]),
    ])
    if (results.some((r) => r.status === 'rejected')) throw Error('Campus asset load failed')
  } finally {
    clearTimeout(timer)
    ktx.dispose()
  }
}
export function loadSchool(renderer: T.WebGLRenderer) {
  return (pending ??= load(renderer).catch((err) => {
    pending = undefined
    throw err
  }))
}
