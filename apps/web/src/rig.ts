import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { mascot } from './models.ts'

// Bake the local transforms and source palette once. Source buffers are shared.
export function mergeRigid(bone: T.Object3D, meshes: T.Mesh[]) {
  const inverse = bone.matrixWorld.clone().invert()
  const parts = meshes.map((m) => {
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
    g.applyMatrix4(inverse.clone().multiply(m.matrixWorld))
    const n = g.attributes.position.count,
      colors = new Float32Array(n * 3)
    const c = (m.material as T.MeshStandardMaterial).color
    for (let v = 0; v < n; v++) c.toArray(colors, v * 3)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    g.deleteAttribute('uv')
    return g
  })
  const geo = mergeGeometries(parts, false)!
  for (const g of parts) g.dispose()

  return geo
}

// Merge each rigid part in bone space. Leave the two eyelids as independent meshes.
export class RigCache {
  material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.53 })
  cache = new Map<string, T.BufferGeometry>()
  apply(model: ReturnType<typeof mascot>, key: string) {
    const bones = [model.torso, model.head, model.held, ...model.feet]
    model.root.updateMatrixWorld(true)
    for (const [i, bone] of bones.entries()) {
      const id = key + '-' + i,
        meshes: T.Mesh[] = []
      function gather(group: T.Object3D) {
        for (const child of group.children) {
          if (bones.includes(child as T.Group) || model.eyes.some((eye) => eye === child)) continue
          if (child instanceof T.Mesh) meshes.push(child)
          else gather(child)
        }
      }
      gather(bone)
      let geo = this.cache.get(id)
      if (!geo) {
        geo = mergeRigid(bone, meshes)
        this.cache.set(id, geo)
      }
      for (const m of meshes) m.removeFromParent()
      const merged = new T.Mesh(geo, this.material)
      merged.castShadow = merged.receiveShadow = true
      bone.add(merged)
    }
  }
  releaseExcept(active: Set<string>, reserve = 0) {
    // Bound the inactive LOD cache instead of rebuilding the same mesh at every crossing.
    const spare = new Set<string>()
    if (reserve) {
      for (const id of [...this.cache.keys()].reverse()) {
        const key = id.slice(0, -2)
        if (!active.has(key)) spare.add(key)
        if (spare.size === reserve) break
      }
    }
    for (const [id, geometry] of this.cache) {
      if (!active.has(id.slice(0, -2)) && !spare.has(id.slice(0, -2))) {
        geometry.dispose()
        this.cache.delete(id)
      }
    }
  }
  dispose() {
    this.releaseExcept(new Set())
    this.material.dispose()
  }
}
