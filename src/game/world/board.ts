import { Scene } from 'three/webgpu'
import { film } from './boardFilm'
import { room } from './boardRoom'
import type { FloorBuildDeps, FloorRoom } from './types'

export function board({
  state,
  materials,
  units,
  floorReflection,
  shadowMapScale,
  anisotropy,
}: FloorBuildDeps): FloorRoom {
  const scene = new Scene()
  const { update, setFloorReflection, setShadowMapScale, setAnisotropy } = room(
    scene,
    materials,
    units,
    floorReflection,
    shadowMapScale,
    anisotropy,
  )
  return {
    scene,
    bounds: [-4.13, 4.12, -13.86, -0.3],
    obstacles: [
      [-4.68, -1.51, -4.09, 0.3],
      [1.51, 4.68, -4.09, 0.3],
      [-1.96, 1.96, -11.57, -6.17],
      [-0.71, 0.71, -12.69, -11.44],
      [-1.38, 1.38, -6.22, -5.89],
      [3.64, 4.71, -11.37, -6.49],
      [2.91, 4.67, -13.69, -12.04],
    ],
    action: { name: '开会', point: [0, 0.762, -6.61], range: 2.4 },
    update,
    setFloorReflection,
    setShadowMapScale,
    setAnisotropy,
    cinematic: film(scene, materials, state),
  }
}
