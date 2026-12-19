import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardNodeMaterial,
  RenderTarget,
  Texture,
} from 'three/webgpu'
import { describe, expect, it, vi } from 'vitest'
import { AssetManager, createPbrMaterialFactory, withVersion } from './AssetManager'
import { EventBus } from './EventBus'
import { FixedLoop } from './FixedLoop'
import { QualityManager } from './QualityManager'
import { computeViewport } from './Viewport'

describe('engine/core', () => {
  it('computeViewport clamps pixelRatio to dprCap and pixelBudget', () => {
    const standard = computeViewport(1280, 720, 2, { dprCap: 1.5, pixelBudget: 3_072_000 })
    expect(standard.cssWidth).toBe(1280)
    expect(standard.cssHeight).toBe(720)
    expect(standard.pixelRatio).toBe(1.5)
    expect(standard.renderWidth).toBe(1920)
    expect(standard.renderHeight).toBe(1080)

    const cappedByBudget = computeViewport(2560, 1440, 2, { dprCap: 2, pixelBudget: 1_000_000 })
    expect(cappedByBudget.renderWidth * cappedByBudget.renderHeight).toBeLessThanOrEqual(1_050_000)

    const zeroGuard = computeViewport(0, 0, 1)
    expect(zeroGuard.cssWidth).toBe(1)
    expect(zeroGuard.cssHeight).toBe(1)
  })

  it('FixedLoop steps deterministically and caps frame spikes', () => {
    let fixedCount = 0
    let renderCount = 0
    const loop = new FixedLoop(
      {
        onFixedUpdate: () => fixedCount++,
        onRender: () => renderCount++,
      },
      { fixedDt: 1 / 60, maxFrameDt: 0.1, maxSubSteps: 4 },
    )
    loop.start()
    loop.tick(1000)
    expect(fixedCount).toBe(0)
    expect(renderCount).toBe(1)

    // 50 ms frame => 3 fixed steps at 60 Hz
    loop.tick(1050)
    expect(fixedCount).toBe(3)
    expect(renderCount).toBe(2)

    // 2 second tab-switch spike => clamped to 100 ms & capped at maxSubSteps (4)
    loop.tick(3050)
    expect(fixedCount).toBe(7)
    expect(loop.metrics.droppedSteps).toBeGreaterThanOrEqual(1)
    loop.stop()
  })

  it('QualityManager notifies subscribers when switching tier', () => {
    const qm = new QualityManager('high')
    const changes: string[] = []
    const unsub = qm.onChange((p) => changes.push(p.tier))
    qm.setTier('low')
    expect(qm.preset.shadows).toBe(false)
    expect(qm.preset.postProcessing).toBe(false)
    qm.setTier('low')
    unsub()
    qm.setTier('ultra')
    expect(changes).toEqual(['low'])
  })

  it('EventBus emits and unsubscribes cleanly', () => {
    const bus = new EventBus<{ ping: number }>()
    const seen: number[] = []
    const off = bus.on('ping', (v) => seen.push(v))
    bus.emit('ping', 1)
    off()
    bus.emit('ping', 2)
    expect(seen).toEqual([1])
  })

  it('withVersion appends sha256 cache-busting query parameter', () => {
    expect(withVersion({ path: 'assets/textures/oak-color.webp', sha256: 'abc123def456' })).toBe(
      './assets/textures/oak-color.webp?v=abc123def456',
    )
    expect(withVersion({ path: 'assets/models/chair.glb?raw=1', sha256: '99ff00' })).toBe(
      './assets/models/chair.glb?raw=1&v=99ff00',
    )
    expect(withVersion({ path: 'assets/env/room.hdr', sha256: '' })).toBe('./assets/env/room.hdr')
  })

  it('createPbrMaterialFactory uses TSL UV tiling without cloning textures', () => {
    const map = new Texture()
    const norm = new Texture()
    const rough = new Texture()
    const cloneMap = vi.spyOn(map, 'clone')
    const cloneNorm = vi.spyOn(norm, 'clone')
    const cloneRough = vi.spyOn(rough, 'clone')

    const created: MeshStandardNodeMaterial[] = []
    const factory = createPbrMaterialFactory('oak', map, norm, rough, (m) => created.push(m))

    const floor = factory(4.25, 4.25, 0xd8c3a5)
    const wall = factory(1, 1, 0xffffff)

    expect(cloneMap).not.toHaveBeenCalled()
    expect(cloneNorm).not.toHaveBeenCalled()
    expect(cloneRough).not.toHaveBeenCalled()
    expect(created).toHaveLength(2)

    // Uncloned normalMap stays directly accessible while map/roughnessMap remain unset.
    expect(floor.normalMap).toBe(norm)
    expect(wall.normalMap).toBe(norm)
    expect(floor.map).toBeNull()
    expect(floor.roughnessMap).toBeNull()

    // TSL node graphs are attached for both tiled and 1x1 variants.
    expect(floor.colorNode).not.toBeNull()
    expect(floor.roughnessNode).not.toBeNull()
    expect(floor.normalNode).not.toBeNull()
    expect(wall.colorNode).not.toBeNull()
    expect(wall.roughnessNode).not.toBeNull()
    expect(wall.normalNode).not.toBeNull()

    // Callers can still mutate roughness and normalScale dynamically.
    floor.roughness = 0.54
    floor.normalScale.setScalar(0.32)
    expect(floor.roughness).toBe(0.54)
    expect(floor.normalScale.x).toBeCloseTo(0.32)
    expect(floor.normalScale.y).toBeCloseTo(0.32)

    floor.dispose()
    wall.dispose()
    map.dispose()
    norm.dispose()
    rough.dispose()
  })

  it('AssetManager updates anisotropy (skipping env) and disposes PMREM RenderTarget', () => {
    const assets = new AssetManager()
    const baseTex = new Texture()
    baseTex.anisotropy = 4
    const modelMap = new Texture()
    modelMap.anisotropy = 4
    const modelNorm = new Texture()
    modelNorm.anisotropy = 4

    const pmremRT = new RenderTarget(8, 8)
    pmremRT.texture.anisotropy = 1

    const pbrMat = new MeshStandardNodeMaterial()
    const modelMat = new MeshStandardNodeMaterial({ map: modelMap, normalMap: modelNorm })
    const modelGroup = new Group()
    modelGroup.add(new Mesh(new BoxGeometry(1, 1, 1), modelMat))

    const internal = assets as unknown as {
      textures: Set<Texture>
      createdMaterials: Set<MeshStandardNodeMaterial>
      models: Map<string, Group>
      pmremRenderTarget: RenderTarget | null
      environmentTexture: Texture | null
    }
    internal.textures.add(baseTex)
    internal.textures.add(pmremRT.texture)
    internal.createdMaterials.add(pbrMat)
    internal.models.set('chair', modelGroup)
    internal.pmremRenderTarget = pmremRT
    internal.environmentTexture = pmremRT.texture

    const baseVerBefore = baseTex.version
    const modelMapVerBefore = modelMap.version
    const modelNormVerBefore = modelNorm.version
    const envVerBefore = pmremRT.texture.version

    assets.setAnisotropy(8)

    expect(baseTex.anisotropy).toBe(8)
    expect(modelMap.anisotropy).toBe(8)
    expect(modelNorm.anisotropy).toBe(8)
    expect(baseTex.version).toBeGreaterThan(baseVerBefore)
    expect(modelMap.version).toBeGreaterThan(modelMapVerBefore)
    expect(modelNorm.version).toBeGreaterThan(modelNormVerBefore)
    expect(pmremRT.texture.anisotropy).toBe(1)
    expect(pmremRT.texture.version).toBe(envVerBefore)

    const disposeRT = vi.spyOn(pmremRT, 'dispose')
    const disposeEnvTex = vi.spyOn(pmremRT.texture, 'dispose')
    const disposeBaseTex = vi.spyOn(baseTex, 'dispose')
    const disposePbrMat = vi.spyOn(pbrMat, 'dispose')
    const disposeModelMat = vi.spyOn(modelMat, 'dispose')

    assets.dispose()

    expect(disposeRT).toHaveBeenCalledTimes(1)
    expect(disposeEnvTex).toHaveBeenCalledTimes(1)
    expect(disposeBaseTex).toHaveBeenCalledTimes(1)
    expect(disposePbrMat).toHaveBeenCalledTimes(1)
    expect(disposeModelMat).toHaveBeenCalledTimes(1)
    expect(assets.environment).toBeNull()
    expect(assets.trackedResourceCounts).toEqual({ textures: 0, materials: 0, models: 0 })
  })
})
