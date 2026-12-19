import type { Mesh, Object3D, Scene } from 'three/webgpu'
import type { MaterialLibrary, ModelLibrary } from '../../engine/core/AssetManager'
import type { RehearsalSummary } from '../simulation/impact'
import type { GameState } from '../simulation/model'
import type { Point2, Point3, RectBounds, WalkableRoom } from './walk'

export interface RoomAction {
  id?: string
  name: string
  point: Point3
  range: number
  approach?: Point2
}

export interface RoomSign extends RoomAction {
  id: string
}

export interface CinematicShot {
  eye: Point3
  look: Point3
  fov: number
  caption: string
  summary?: RehearsalSummary
}

export interface FloorBuildDeps {
  state: GameState
  materials: MaterialLibrary
  units: ModelLibrary
  floorReflection?: boolean
  shadowMapScale?: number
  anisotropy?: number
}

export interface FloorRoom extends WalkableRoom {
  scene: Scene
  bounds: RectBounds
  obstacles: RectBounds[]
  actions?: RoomSign[]
  action?: RoomAction
  signs?: RoomSign[]
  targets?: Mesh[]
  chair?: Object3D
  toggle?: () => void
  coffee?: (time: number) => void
  setFloorReflection?: (enabled: boolean) => void
  setShadowMapScale?: (scale: number) => void
  setAnisotropy?: (anisotropy: number) => void
  update(clock: number, dt?: number): void
  cinematic?: (t: number) => CinematicShot | null
}
