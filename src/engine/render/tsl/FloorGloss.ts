import {
  abs,
  float,
  mix,
  normalView,
  positionViewDirection,
  reflector,
  texture,
  uv,
  vec2,
} from 'three/tsl'
import { Mesh, MeshBasicNodeMaterial, PlaneGeometry, type Scene, type Texture } from 'three/webgpu'

export interface FloorGlossHandle {
  mesh: Mesh
  setEnabled(enabled: boolean): void
}

/**
 * Diffuse sheen on sealed floors. A coarse mip softens reflected fixtures and window frames.
 */
export function createFloorGloss(
  scene: Scene,
  grainNormalMap: Texture | null,
  enabled = true,
): FloorGlossHandle {
  const reflection = reflector({ resolutionScale: 0.25, generateMipmaps: true, bounces: false })
  const material = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
  })

  if (grainNormalMap && reflection.uvNode) {
    const grain = texture(grainNormalMap, uv().mul(4.25))
    reflection.uvNode = reflection.uvNode.add(grain.rg.sub(0.5).mul(vec2(0.016, 0.068)))
  }
  reflection.levelNode = float(3.2)
  material.colorNode = reflection.rgb
  const incidence = abs(normalView.dot(positionViewDirection))
  material.opacityNode = mix(0.024, 0.004, incidence)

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
