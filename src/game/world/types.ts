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
  handsetScreen?: Mesh
  refreshPhone?: () => void
  toggle?: () => void
  coffee?: (time: number) => void
  setFloorReflection?: (enabled: boolean) => void
  update(clock: number, dt?: number, company?: string): void
  cinematic?: (t: number, summary?: RehearsalSummary) => CinematicShot | null
  promo?: (t: number) => CinematicShot
}
