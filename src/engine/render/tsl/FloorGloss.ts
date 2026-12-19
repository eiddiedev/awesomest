import { abs, float, reflector, texture, uv, vec2 } from 'three/tsl'
import { Mesh, MeshBasicNodeMaterial, PlaneGeometry, type Scene, type Texture } from 'three/webgpu'

export interface FloorGlossHandle {
  mesh: Mesh
  setEnabled(enabled: boolean): void
}

/**
 * WebGPU & WebGL 2 compatible glossy wood/stone floor reflection using TSL reflector().
 */
export function createFloorGloss(
  scene: Scene,
  grainNormalMap: Texture | null,
  enabled = true,
): FloorGlossHandle {
  const reflection = reflector({ resolutionScale: 0.45, bounces: false })
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  })

  if (grainNormalMap) {
    const grain = texture(grainNormalMap, uv().mul(4.25))
    const perturb = grain.rg.sub(0.5).mul(vec2(0.016, 0.068))
    if (reflection.uvNode) {
      reflection.uvNode = reflection.uvNode.add(perturb)
    }
    material.colorNode = reflection.rgb
    material.opacityNode = float(0.112).mul(float(0.87).add(abs(grain.g.sub(0.5)).mul(1.08)))
  } else {
    material.colorNode = reflection.rgb
    material.opacityNode = float(0.11)
  }

  const floorMesh = new Mesh(new PlaneGeometry(13.56, 13.55), material)
  floorMesh.renderOrder = -2
  floorMesh.rotation.x = -Math.PI / 2
  floorMesh.position.set(0, 0.001, -6.8)
  floorMesh.raycast = () => {}
  floorMesh.add(reflection.target)
  floorMesh.visible = enabled
  scene.add(floorMesh)

  return {
    mesh: floorMesh,
    setEnabled(next: boolean) {
      floorMesh.visible = next
    },
  }
}
