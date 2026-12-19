import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {
  materialColor,
  materialReference,
  materialRoughness,
  normalMap,
  texture,
  uniform,
  uv,
} from 'three/tsl'
import {
  type ColorRepresentation,
  EquirectangularReflectionMapping,
  type Group,
  type Material,
  Mesh,
  MeshStandardNodeMaterial,
  type Object3D,
  PMREMGenerator,
  type RenderTarget,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector2,
  type WebGPURenderer,
} from 'three/webgpu'

export const PBR_KEYS = [
  'oak',
  'walnut',
  'stone',
  'marble',
  'metal',
  'fabric',
  'leather',
  'plaster',
] as const

export type PbrMaterialKey = (typeof PBR_KEYS)[number]

export const MODEL_KEYS = ['chair', 'sofa', 'plant', 'table', 'whale'] as const
export type ModelKey = (typeof MODEL_KEYS)[number]

export type MaterialFactory = (
  repeatX?: number,
  repeatY?: number,
  color?: ColorRepresentation,
) => MeshStandardNodeMaterial

export type MaterialLibrary = Record<PbrMaterialKey, MaterialFactory>
export type ModelLibrary = Record<ModelKey, Group>

export interface AssetBundle {
  materials: MaterialLibrary
  units: ModelLibrary
  environment: Texture
  setAnisotropy(anisotropy: number): void
  dispose(): void
}

export interface ManifestEntry {
  path: string
  bytes: number
  sha256: string
}

interface AssetManifest {
  environment: ManifestEntry
  materials: Record<
    PbrMaterialKey,
    { color: ManifestEntry; normal: ManifestEntry; rough: ManifestEntry }
  >
  models: Record<ModelKey, ManifestEntry>
}

export function withVersion(entry: Pick<ManifestEntry, 'path' | 'sha256'>): string {
  const url = `./${entry.path}`
  if (!entry.sha256) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}v=${encodeURIComponent(entry.sha256)}`
}

const MATERIAL_FACTORS: Record<PbrMaterialKey, readonly [number, number, number]> = {
  oak: [0.72, 0.04, 0.42],
  walnut: [0.77, 0.03, 0.29],
  metal: [0.72, 0.81, 0.36],
  marble: [0.53, 0.07, 0.21],
  stone: [0.96, 0.02, 0.64],
  fabric: [1, 0.01, 0.72],
  leather: [0.84, 0.02, 0.49],
  plaster: [0.99, 0, 0.38],
}

export function createPbrMaterialFactory(
  key: PbrMaterialKey,
  map: Texture,
  norm: Texture,
  rough: Texture,
  onCreate?: (mat: MeshStandardNodeMaterial) => void,
): MaterialFactory {
  const [roughness, metalness, bump] = MATERIAL_FACTORS[key]
  return (x = 1, y = 1, color: ColorRepresentation = 0xffffff) => {
    const mat = new MeshStandardNodeMaterial({
      color,
      roughness,
      metalness,
      // Keep the uncloned normalMap reference so floor gloss readers can access it directly.
      // Leave map/roughnessMap unset so materialColor/materialRoughness only read scalar/color uniforms.
      normalMap: norm,
      normalScale: new Vector2(bump, bump),
    })
    const tiledUv = x === 1 && y === 1 ? uv() : uv().mul(uniform(new Vector2(x, y)))
    mat.colorNode = materialColor.mul(texture(map, tiledUv).rgb)
    mat.roughnessNode = materialRoughness.mul(texture(rough, tiledUv).g)
    mat.normalNode = normalMap(texture(norm, tiledUv), materialReference('normalScale', 'vec2'))
    onCreate?.(mat)
    return mat
  }
}

function forEachMaterialTexture(mat: Material, visitor: (tex: Texture) => void): void {
  for (const value of Object.values(mat as unknown as Record<string, unknown>)) {
    if (value && typeof value === 'object' && 'isTexture' in value) {
      visitor(value as Texture)
    }
  }
}

export function disposeObject3D(root: Object3D): void {
  const seen = new Set<unknown>()
  const drop = (resource: { dispose?: () => void } | null | undefined) => {
    if (!resource || seen.has(resource)) return
    seen.add(resource)
    resource.dispose?.()
  }
  root.traverse((obj) => {
    const candidate = obj as Object3D & {
      isInstancedMesh?: boolean
      dispose?: () => void
      geometry?: { dispose?: () => void }
      material?: Material | Material[]
    }
    if (candidate.isInstancedMesh) drop(candidate)
    drop(candidate.geometry)
    if (candidate.material) {
      const list = Array.isArray(candidate.material) ? candidate.material : [candidate.material]
      for (const mat of list) {
        for (const value of Object.values(mat as unknown as Record<string, unknown>)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            drop(value as { dispose?: () => void })
          }
        }
        drop(mat)
      }
    }
  })
}

export class AssetManager {
  private readonly textures = new Set<Texture>()
  private readonly createdMaterials = new Set<Material>()
  private readonly models = new Map<ModelKey, Group>()
  private pmremRenderTarget: RenderTarget | null = null
  private environmentTexture: Texture | null = null

  async loadBundle(
    renderer: WebGPURenderer,
    options: { anisotropy?: number; onProgress?: (fraction: number) => void } = {},
  ): Promise<AssetBundle> {
    const anisotropy = options.anisotropy ?? 4
    const onProgress = options.onProgress ?? (() => {})

    const manifestResp = await fetch('./assets/manifest.json')
    if (!manifestResp.ok) {
      throw new Error(`Failed to fetch asset manifest (${manifestResp.status})`)
    }
    const manifest = (await manifestResp.json()) as AssetManifest

    const imageLoader = new TextureLoader()
    const gltfLoader = new GLTFLoader()
    const hdrLoader = new HDRLoader()

    await MeshoptDecoder.ready
    gltfLoader.setMeshoptDecoder(MeshoptDecoder)

    const materials = {} as MaterialLibrary
    const units = {} as ModelLibrary

    let completed = 0
    const totalTasks = PBR_KEYS.length + MODEL_KEYS.length + 1
    const tick = () => onProgress(++completed / totalTasks)

    const pbrTasks = PBR_KEYS.map(async (key) => {
      const entry = manifest.materials[key]
      const [map, norm, rough] = await Promise.all([
        imageLoader.loadAsync(withVersion(entry.color)),
        imageLoader.loadAsync(withVersion(entry.normal)),
        imageLoader.loadAsync(withVersion(entry.rough)),
      ])
      for (const tex of [map, norm, rough]) {
        tex.wrapS = tex.wrapT = RepeatWrapping
        tex.anisotropy = anisotropy
        this.textures.add(tex)
      }
      map.colorSpace = SRGBColorSpace

      materials[key] = createPbrMaterialFactory(key, map, norm, rough, (mat) => {
        this.createdMaterials.add(mat)
      })
      tick()
    })

    const modelTasks = MODEL_KEYS.map(async (key) => {
      const entry = manifest.models[key]
      const { scene } = await gltfLoader.loadAsync(withVersion(entry))
      scene.traverse((obj) => {
        if (!(obj instanceof Mesh)) return
        obj.castShadow = true
        obj.receiveShadow = true
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const m of mats) {
          forEachMaterialTexture(m, (tex) => {
            if (tex !== this.environmentTexture) {
              tex.anisotropy = anisotropy
            }
          })
          if ('envMapIntensity' in m) {
            ;(m as { envMapIntensity: number }).envMapIntensity = 0.57
          }
        }
      })
      units[key] = scene
      this.models.set(key, scene)
      tick()
    })

    const envTask = hdrLoader.loadAsync(withVersion(manifest.environment)).then((equirect) => {
      equirect.mapping = EquirectangularReflectionMapping
      const pmrem = new PMREMGenerator(renderer)
      const renderTarget = pmrem.fromEquirectangular(equirect)
      equirect.dispose()
      pmrem.dispose()
      this.pmremRenderTarget = renderTarget
      this.environmentTexture = renderTarget.texture
      this.textures.add(renderTarget.texture)
      tick()
      return renderTarget.texture
    })

    await Promise.all([...pbrTasks, ...modelTasks, envTask])
    const environment = await envTask

    return {
      materials,
      units,
      environment,
      setAnisotropy: (next: number) => this.setAnisotropy(next),
      dispose: () => this.dispose(),
    }
  }

  setAnisotropy(anisotropy: number): void {
    const seen = new Set<Texture>()
    const update = (tex: Texture) => {
      if (tex === this.environmentTexture || seen.has(tex)) return
      seen.add(tex)
      if (tex.anisotropy !== anisotropy) {
        tex.anisotropy = anisotropy
        tex.needsUpdate = true
      }
    }
    for (const tex of this.textures) {
      update(tex)
    }
    for (const model of this.models.values()) {
      model.traverse((obj) => {
        if (!(obj instanceof Mesh)) return
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const m of mats) {
          forEachMaterialTexture(m, update)
        }
      })
    }
  }

  dispose(): void {
    for (const model of this.models.values()) {
      disposeObject3D(model)
    }
    this.models.clear()
    for (const mat of this.createdMaterials) {
      mat.dispose()
    }
    this.createdMaterials.clear()
    if (this.pmremRenderTarget) {
      this.pmremRenderTarget.dispose()
      this.pmremRenderTarget = null
    }
    for (const tex of this.textures) {
      tex.dispose()
    }
    this.textures.clear()
    this.environmentTexture = null
  }

  get trackedResourceCounts(): { textures: number; materials: number; models: number } {
    return {
      textures: this.textures.size,
      materials: this.createdMaterials.size,
      models: this.models.size,
    }
  }

  get environment(): Texture | null {
    return this.environmentTexture
  }
}
