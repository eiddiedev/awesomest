// B3 / compute hall. All textures are generated in memory. The grating, cable
// looms, blade housings, heat exchangers and service stairs are actual geometry.
import {
  type ColorRepresentation,
  DirectionalLight,
  HemisphereLight,
  PointLight,
} from 'three/webgpu'
import { buildCeilingAndBridges, buildHallShell, buildServiceDeck } from './datacenter/architecture'
import { createDatacenterContext, palette, v } from './datacenter/context'
import { buildCoolingFanAndRearDoors, buildSideInfrastructure } from './datacenter/cooling'
import { buildDiagnosticCart, buildRacksAndOverhead } from './datacenter/racks'
import { atmosphere, type VolumeSlice } from './datacenterMats'
import { applySceneAnisotropy, applyShadowScale, setDefaultAnisotropy } from './geo'
import type { FloorBuildDeps, FloorRoom } from './types'

export function datacenter({
  materials,
  shadowMapScale = 1,
  anisotropy = 4,
}: Partial<FloorBuildDeps> = {}): FloorRoom {
  setDefaultAnisotropy(anisotropy)
  const ctx = createDatacenterContext(materials)
  const { scene, obstacles, time, updates, rand, box, light, finish, colors } = ctx
  const { dark, iron } = palette

  buildHallShell(ctx)
  const height = buildServiceDeck(ctx)
  buildRacksAndOverhead(ctx)
  buildCeilingAndBridges(ctx)
  buildSideInfrastructure(ctx)
  buildCoolingFanAndRearDoors(ctx)
  buildDiagnosticCart(ctx)

  const slices: VolumeSlice[] = []
  for (const z of [-7.332, -17.744, -28.22] as const) {
    if (z > -27) {
      slices.push([11.571, 5.885, z + 1.254, -9.98, -6.16, 4.793, 0xffab57, 0.512])
      slices.push([-10.639, 6.039, z + 0.792, 6.123, -5.86, 1.591, 0x44a4ff, 0.326])
    }
    for (const s of [-1, 1] as const) {
      const X = s * 2.361
      box(X, 7.475, z, 2.608, 0.199, 3.612, iron)
      for (let i = 0; i < 5; i++) {
        const Z = z + (i - 2) * 0.691
        light(X, 7.365, Z, 2.367, 0.044, 0.567, s < 0 ? colors.yellow : colors.white)
        box(X, 7.298, Z - 0.316, 2.603, 0.132, 0.069, dark)
      }
      for (const dx of [-1, 0, 1] as const) box(X + dx * 1.205, 7.294, z, 0.068, 0.151, 3.572, dark)
      if (s < 0 || z < -12) {
        slices.push([
          X,
          7.289,
          z,
          5.28,
          -7.1,
          2.586,
          s === -1 ? 0xffac55 : 0x83c9f5,
          s === -1 ? 1.028 : 0.329,
        ])
      }
    }
  }

  scene.add(atmosphere(slices, time, rand))
  scene.add(new HemisphereLight(0x78bdea, 0x556986, 0.332))
  const key = new DirectionalLight(0xffb975, 1.737)
  key.target.position.set(0.193, 0.172, -15.971)
  key.position.copy(key.target.position).add(v(-12, 17.5, -6.32))
  key.castShadow = true
  Object.assign(key.shadow.camera, {
    left: -21,
    right: 21,
    bottom: -15,
    top: 15,
    near: 0.5,
    far: 46,
  })
  key.shadow.camera.updateProjectionMatrix()
  applyShadowScale(key, 2048, 2048, shadowMapScale)
  key.shadow.bias = -0.0003
  key.shadow.normalBias = 0.012
  key.shadow.autoUpdate = false
  key.shadow.needsUpdate = true
  scene.add(key, key.target)

  function bulb(
    c: ColorRepresentation,
    x: number,
    y: number,
    z: number,
    power: number,
    reach = 13,
  ): void {
    const l = new PointLight(c, power, reach, 2)
    l.position.set(x, y, z)
    scene.add(l)
  }
  bulb(0x389cf1, -1.517, 2.683, -3.146, 8.66)
  bulb(0xff8433, 4.511, 2.724, -3.211, 10.9)
  bulb(0x4ea7ef, 0.276, 2.923, -10.973, 12.8)
  bulb(0x4991ce, -2.291, 3.494, -21.694, 15.4, 21)
  bulb(0xff932e, 1.34, 3.504, -6.523, 9.07, 6.913)
  bulb(0x389fe4, -8.702, 3.583, -12.87, 14, 17)
  bulb(0xff6925, -0.22, 2.734, -32.974, 14.89)
  finish()
  applySceneAnisotropy(scene, anisotropy)

  return {
    scene,
    obstacles,
    height,
    bounds: [-12.028, 12.028, -33.606, -0.3],
    setShadowMapScale(scale: number) {
      applyShadowScale(key, 2048, 2048, scale)
    },
    setAnisotropy(value: number) {
      setDefaultAnisotropy(value)
      applySceneAnisotropy(scene, value)
    },
    update(t: number, dt?: number) {
      time.value = t
      for (const cb of updates) cb(t, dt)
    },
  }
}
