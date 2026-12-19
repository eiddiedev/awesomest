import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  AdditiveBlending,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  type DirectionalLight,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  type MeshBasicNodeMaterialParameters,
  MeshStandardNodeMaterial,
  Object3D,
  PlaneGeometry,
  SphereGeometry,
  type SpotLight,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three/webgpu'
import { disposeObject3D } from '../../engine/core/AssetManager'

export const half = Math.PI / 2

export const seed = (n: number): (() => number) => {
  let state = n
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export const solid = (
  color: ColorRepresentation,
  roughness = 0.46,
  metalness = 0.08,
): MeshStandardNodeMaterial => new MeshStandardNodeMaterial({ color, roughness, metalness })

export const flat = (
  color: ColorRepresentation,
  extra?: MeshBasicNodeMaterialParameters,
): MeshBasicNodeMaterial => new MeshBasicNodeMaterial({ color, ...extra })

export function add<T extends Object3D>(
  root: Object3D,
  o: T,
  x = 0,
  y = 0,
  z = 0,
  action?: string,
): T {
  o.position.set(x, y, z)
  root.add(o)
  if (action) o.userData.action = action
  return o
}

export const group = (root: Object3D, x = 0, y = 0, z = 0, action?: string): Group =>
  add(root, new Group(), x, y, z, action)

export const mesh = (
  root: Object3D,
  g: BufferGeometry,
  m: Material | ColorRepresentation,
  x = 0,
  y = 0,
  z = 0,
  action?: string,
): Mesh =>
  add(
    root,
    new Mesh(g, typeof m === 'object' && m !== null && 'isMaterial' in m ? m : solid(m)),
    x,
    y,
    z,
    action,
  )

export function box(
  root: Object3D,
  m: Material | ColorRepresentation,
  w: number,
  h: number,
  d: number,
  x = 0,
  y = 0,
  z = 0,
  r = 0,
  action?: string,
): Mesh {
  return mesh(
    root,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
    action,
  )
}

export const cyl = (
  root: Object3D,
  m: Material | ColorRepresentation,
  r: number,
  h: number,
  x = 0,
  y = 0,
  z = 0,
  rr = r,
  n = 24,
): Mesh => mesh(root, new CylinderGeometry(r, rr, h, n), m, x, y, z)

export const panel = (
  root: Object3D,
  m: Material | ColorRepresentation,
  w: number,
  h: number,
  x = 0,
  y = 0,
  z = 0,
  action?: string,
): Mesh => mesh(root, new PlaneGeometry(w, h), m, x, y, z, action)

export const ball = (
  root: Object3D,
  m: Material | ColorRepresentation,
  w: number,
  h: number,
  d: number,
  x = 0,
  y = 0,
  z = 0,
  action?: string,
): Mesh => {
  const o = mesh(root, new SphereGeometry(1, 28, 16), m, x, y, z, action)
  o.scale.set(w, h, d)
  return o
}

const UP_AXIS = new Vector3(0, 1, 0)

export function rod(
  root: Object3D,
  m: Material | ColorRepresentation,
  r: number,
  p: readonly [number, number, number],
  q: readonly [number, number, number],
  n = 10,
): Mesh {
  const a = new Vector3(p[0], p[1], p[2])
  const b = new Vector3(q[0], q[1], q[2])
  const o = cyl(root, m, r, a.distanceTo(b), 0, 0, 0, r, n)
  o.position.lerpVectors(a, b, 0.5)
  o.quaternion.setFromUnitVectors(UP_AXIS, b.sub(a).normalize())
  return o
}

export type CanvasDrawer = (ctx: CanvasRenderingContext2D, w: number, h: number) => void

export interface DrawableCanvasTexture extends CanvasTexture {
  draw(fn: CanvasDrawer): void
}

let defaultAnisotropy = 4

export function getDefaultAnisotropy(): number {
  return defaultAnisotropy
}

export function setDefaultAnisotropy(anisotropy: number): void {
  if (Number.isFinite(anisotropy) && anisotropy >= 1) {
    defaultAnisotropy = Math.round(anisotropy)
  }
}

export function tex(w: number, h: number, draw?: CanvasDrawer): DrawableCanvasTexture {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new CanvasTexture(c) as DrawableCanvasTexture
  t.colorSpace = SRGBColorSpace
  t.anisotropy = defaultAnisotropy
  const p = c.getContext('2d')!
  t.draw = (fn: CanvasDrawer) => {
    p.save()
    fn(p, w, h)
    p.restore()
    t.needsUpdate = true
  }
  if (draw) t.draw(draw)
  return t
}

export function gradient(
  p: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x: number,
  y: number,
  ...colors: string[]
): CanvasGradient {
  const g = p.createLinearGradient(x0, y0, x, y)
  colors.forEach((c, i) => {
    g.addColorStop(i / (colors.length - 1), c)
  })
  return g
}

export function radial(
  p: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  ...colors: string[]
): CanvasGradient {
  const g = p.createRadialGradient(x, y, 0, x, y, r)
  colors.forEach((c, i) => {
    g.addColorStop(i / (colors.length - 1), c)
  })
  return g
}

export function halo(): DrawableCanvasTexture {
  return tex(128, 128, (p, w, h) => {
    p.fillStyle = radial(
      p,
      64,
      64,
      64,
      '#ffffff',
      '#ffffff77',
      '#ffffff25',
      '#ffffff09',
      '#ffffff00',
    )
    p.fillRect(0, 0, w, h)
  })
}

export function shine(
  root: Object3D,
  map: Texture,
  color: ColorRepresentation,
  opacity: number,
  w: number,
  h: number,
  x = 0,
  y = 0,
  z = 0,
): Sprite {
  const o = add(
    root,
    new Sprite(
      new SpriteMaterial({
        map,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  )
  o.scale.set(w, h, 1)
  return o
}

export function contact(
  root: Object3D,
  map: Texture,
  x: number,
  z: number,
  w: number,
  d: number,
  opacity = 1,
  y = 0.002,
): Mesh {
  const o = panel(
    root,
    flat(0x000001, { map, transparent: true, opacity, depthWrite: false }),
    w,
    d,
    x,
    y,
    z,
  )
  o.rotation.x = -half
  return o
}

export interface BatchBuilder {
  put(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c?: ColorRepresentation | null,
    rx?: number,
    ry?: number,
    rz?: number,
    extraVec3?: readonly [number, number, number],
  ): void
  end(): InstancedMesh | undefined
}

export interface BatchOptions {
  storeDimensions?: boolean
  extraAttributeName?: string
}

export function batch(
  root: Object3D,
  geo: BufferGeometry,
  material: Material,
  options: BatchOptions = {},
): BatchBuilder {
  const obj = new Object3D()
  const pieces: Matrix4[] = []
  const colors: (Color | null)[] = []
  const dims: number[] = []
  const extras: number[] = []

  return {
    put(x, y, z, w, h, d, c = null, rx = 0, ry = 0, rz = 0, extraVec3) {
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.set(rx, ry, rz)
      obj.updateMatrix()
      pieces.push(obj.matrix.clone())
      colors.push(c != null ? new Color(c) : null)
      if (options.storeDimensions) dims.push(w, h, d)
      if (options.extraAttributeName) {
        extras.push(extraVec3?.[0] ?? x, extraVec3?.[1] ?? y, extraVec3?.[2] ?? z)
      }
    },
    end() {
      if (!pieces.length) return undefined
      const finalGeo = options.storeDimensions || options.extraAttributeName ? geo.clone() : geo
      if (options.storeDimensions) {
        finalGeo.setAttribute('aDimen', new InstancedBufferAttribute(new Float32Array(dims), 3))
      }
      if (options.extraAttributeName) {
        finalGeo.setAttribute(
          options.extraAttributeName,
          new InstancedBufferAttribute(new Float32Array(extras), 3),
        )
      }
      const o = new InstancedMesh(finalGeo, material, pieces.length)
      pieces.forEach((m, i) => {
        o.setMatrixAt(i, m)
        const col = colors[i]
        if (col) o.setColorAt(i, col)
      })
      o.instanceMatrix.needsUpdate = true
      if (o.instanceColor) o.instanceColor.needsUpdate = true
      root.add(o)
      return o
    },
  }
}

export interface ModelPlacement {
  x: number
  y: number
  z: number
  ry?: number
  rx?: number
  rz?: number
  scale?: number | readonly [number, number, number]
}

export interface InstanceModelOptions {
  castShadow?: boolean
  receiveShadow?: boolean
  name?: string
}

/**
 * Create one InstancedMesh per Mesh inside `template` and place all instances in a single draw call
 * per sub-mesh. Reads `template` without mutating it.
 *
 * Ownership note: the returned InstancedMeshes share geometry and material references owned by
 * `AssetManager`'s template model (`units[key]`). Disposing both the scene and `AssetBundle`
 * during shutdown is safe, but avoid disposing a single room scene if the shared template will be
 * reused afterwards.
 */
export function instanceModel(
  root: Object3D,
  template: Object3D,
  placements: readonly ModelPlacement[],
  options: InstanceModelOptions = {},
): InstancedMesh[] {
  if (!placements.length) return []
  template.updateMatrixWorld(true)
  const invRoot = template.matrixWorld.clone().invert()
  const parts: { mesh: Mesh; localMatrix: Matrix4 }[] = []
  template.traverse((child) => {
    if (!(child instanceof Mesh)) return
    const localMatrix = new Matrix4().multiplyMatrices(invRoot, child.matrixWorld)
    parts.push({ mesh: child, localMatrix })
  })
  if (!parts.length) return []

  const helper = new Object3D()
  const instanceMatrix = new Matrix4()
  const placementMatrices = placements.map((p) => {
    helper.position.set(p.x, p.y, p.z)
    helper.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0)
    if (p.scale === undefined || typeof p.scale === 'number') {
      helper.scale.setScalar(p.scale ?? 1)
    } else {
      helper.scale.set(p.scale[0], p.scale[1], p.scale[2])
    }
    helper.updateMatrix()
    return helper.matrix.clone()
  })

  const created: InstancedMesh[] = []
  for (const part of parts) {
    const inst = new InstancedMesh(part.mesh.geometry, part.mesh.material, placements.length)
    for (let i = 0; i < placementMatrices.length; i++) {
      instanceMatrix.multiplyMatrices(placementMatrices[i]!, part.localMatrix)
      inst.setMatrixAt(i, instanceMatrix)
    }
    inst.instanceMatrix.needsUpdate = true
    inst.computeBoundingSphere()
    inst.castShadow = options.castShadow ?? part.mesh.castShadow
    inst.receiveShadow = options.receiveShadow ?? part.mesh.receiveShadow
    if (options.name) inst.name = options.name
    root.add(inst)
    created.push(inst)
  }
  return created
}

const MIN_SHADOW_SIZE = 512

/**
 * Scale a directional/spot light shadow map relative to its baseline resolution, aligned to 64px
 * and clamped to at least 512px per axis. Properly disposes the previous shadow map so static
 * (`autoUpdate = false`) shadow maps re-bake on the next frame at the new size.
 */
export function applyShadowScale(
  light: DirectionalLight | SpotLight,
  baseWidth: number,
  baseHeight: number,
  scale = 1,
): void {
  const s = Number.isFinite(scale) && scale > 0 ? scale : 1
  const w = Math.max(MIN_SHADOW_SIZE, Math.round((baseWidth * s) / 64) * 64)
  const h = Math.max(MIN_SHADOW_SIZE, Math.round((baseHeight * s) / 64) * 64)
  const shadow = light.shadow
  if (shadow.mapSize.x === w && shadow.mapSize.y === h) {
    if (!shadow.autoUpdate && !shadow.map) shadow.needsUpdate = true
    return
  }
  if (shadow.map) {
    shadow.map.dispose()
    shadow.map = null
  }
  shadow.mapSize.set(w, h)
  shadow.needsUpdate = true
}

/**
 * Update anisotropy on all standard/canvas textures referenced by meshes and sprites under `root`.
 * Skips render target, cube, and depth textures.
 */
export function applySceneAnisotropy(root: Object3D, anisotropy: number): void {
  if (!Number.isFinite(anisotropy) || anisotropy < 1) return
  const next = Math.round(anisotropy)
  const seen = new Set<Texture>()
  root.traverse((obj) => {
    const candidate = obj as Object3D & { material?: Material | Material[] }
    if (!candidate.material) return
    const list = Array.isArray(candidate.material) ? candidate.material : [candidate.material]
    for (const mat of list) {
      for (const value of Object.values(mat as unknown as Record<string, unknown>)) {
        if (!value || typeof value !== 'object' || !('isTexture' in value)) continue
        const t = value as Texture & {
          isRenderTargetTexture?: boolean
          isCubeTexture?: boolean
          isDepthTexture?: boolean
        }
        if (seen.has(t) || t.isRenderTargetTexture || t.isCubeTexture || t.isDepthTexture) continue
        seen.add(t)
        if (t.anisotropy !== next) {
          t.anisotropy = next
          t.needsUpdate = true
        }
      }
    }
  })
}

export function dispose(scene: Object3D): void {
  disposeObject3D(scene)
}
