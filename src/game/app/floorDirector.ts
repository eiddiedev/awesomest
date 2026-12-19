import type { PerspectiveCamera } from 'three/webgpu'
import { type AssetBundle, disposeObject3D } from '../../engine/core/AssetManager'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import type { QualityManager, QualityPreset } from '../../engine/core/QualityManager'
import type { GameRenderer } from '../../engine/render/GameRenderer'
import { icon } from '../../ui/interface'
import { cue, scoreSound } from '../simulation/cues'
import type { GameState } from '../simulation/model'
import {
  type ElevatorHandle,
  elevator,
  elevatorTrip,
  type FloorId,
  floors,
  type TripStep,
} from '../world/lift'
import { office } from '../world/office'
import type { FloorBuildDeps, FloorRoom, RoomSign } from '../world/types'
import type { PlayerController, Point2, Point3 } from '../world/walk'

export const CHAIR_POINT: Point2 = [-0.18, -7.81]
export const FLOOR_DESTINATIONS: Readonly<Record<FloorId, Point2>> = {
  '36F': CHAIR_POINT,
  '32F': [0, -5.44],
  '8F': [0.247, -4.625],
  B3: [0, -9.66],
}
export const FLOOR_LOOK_TARGETS: Readonly<Record<FloorId, Point3>> = {
  '36F': [-1.05, 1.22, -9.56],
  '32F': [0, 1.21, -9.51],
  '8F': [0, 2.3, -19],
  B3: [0, 2.15, -19],
}
export const FLOOR_GUIDES: Readonly<Record<FloorId, string>> = {
  '36F': '坐到工位',
  '32F': '走到会议桌',
  '8F': '走到导播台',
  B3: '走进机房',
}

type FloorFactory = (deps: FloorBuildDeps) => FloorRoom

const DYNAMIC_LOADERS: Partial<Record<FloorId, () => Promise<FloorFactory>>> = {
  '32F': () => import('../world/board').then((m) => m.board),
  '8F': () => import('../world/theatre').then((m) => m.theatre),
  B3: () => import('../world/datacenter').then((m) => m.datacenter),
}

interface ShowState {
  elapsed: number
  phase: string
  cue: number
  first: boolean
}

export interface FloorDirectorDeps {
  state: GameState
  camera: PerspectiveCamera
  renderer: GameRenderer
  quality: QualityManager
  player: PlayerController
  sound: SoundPlayer
}

const PREFETCH_FLOORS: readonly FloorId[] = ['32F', '8F', 'B3']
const FILM_CUES = [2.28, 5.13, 7.91, 9.37, 10.76, 11.37, 12.26, 13.71] as const
const FILM_SOUNDS = ['paper', 'tap', 'paper', 'tap', 'paper', 'paper', 'paper', 'rank'] as const

export class FloorDirector {
  private readonly deps: FloorDirectorDeps
  private readonly rooms = new Map<FloorId, FloorRoom>()
  private readonly pending = new Map<FloorId, Promise<FloorRoom>>()
  private readonly loaderCache = new Map<FloorId, Promise<FloorFactory>>()

  private bundle: AssetBundle | null = null
  private elevatorHandle: ElevatorHandle | null = null
  private activeRoom: FloorRoom | null = null
  private activeLevel: FloorId = '36F'
  private travel: ((dt: number) => TripStep) | null = null
  private show: ShowState | null = null
  private idleHandle: number | null = null
  private idleUsesRaf = false
  private disposed = false

  door = 0

  constructor(deps: FloorDirectorDeps) {
    this.deps = deps
  }

  get room(): FloorRoom {
    if (!this.activeRoom) {
      throw new Error('FloorDirector is not initialized yet')
    }
    return this.activeRoom
  }

  get hasActiveRoom(): boolean {
    return this.activeRoom !== null
  }

  get level(): FloorId {
    return this.activeLevel
  }

  get lift(): ElevatorHandle {
    if (!this.elevatorHandle) {
      throw new Error('Elevator is not initialized yet')
    }
    return this.elevatorHandle
  }

  init(bundle: AssetBundle): FloorRoom {
    this.bundle = bundle
    this.elevatorHandle = elevator(bundle.materials)
    const initialRoom = this.instantiateRoom(office)
    this.rooms.set('36F', initialRoom)
    return this.dock('36F')
  }

  private collectTargets(space: FloorRoom): void {
    const targets: NonNullable<FloorRoom['targets']> = []
    space.scene.traverse((o) => {
      const candidate = o as typeof o & { isMesh?: boolean }
      if (!candidate.isMesh) return
      let a: typeof o | null = o
      while (a && !a.userData.action) a = a.parent
      if (a) {
        o.userData.pick = a.userData.action
        targets.push(o as NonNullable<FloorRoom['targets']>[number])
      }
    })
    space.targets = targets
  }

  private instantiateRoom(factory: FloorFactory): FloorRoom {
    if (!this.bundle) throw new Error('Asset bundle not loaded')
    const preset = this.deps.quality.preset
    const space = factory({
      state: this.deps.state,
      materials: this.bundle.materials,
      units: this.bundle.units,
      floorReflection: preset.floorReflection,
      shadowMapScale: preset.shadowMapScale,
      anisotropy: preset.anisotropy,
    })
    space.signs = space.actions ?? (space.action ? [{ ...space.action, id: 'play' }] : [])
    space.scene.environment = this.bundle.environment
    this.collectTargets(space)
    return space
  }

  private loadFactory(id: FloorId): Promise<FloorFactory> {
    if (id === '36F') return Promise.resolve(office)
    const cached = this.loaderCache.get(id)
    if (cached) return cached
    const loader = DYNAMIC_LOADERS[id]
    if (!loader) return Promise.reject(new Error(`Unknown floor: ${id}`))
    const promise = loader().catch((err) => {
      this.loaderCache.delete(id)
      throw err
    })
    this.loaderCache.set(id, promise)
    return promise
  }

  hasRoom(id: FloorId): boolean {
    return this.rooms.has(id)
  }

  getLoadedRoom(id: FloorId): FloorRoom {
    const existing = this.rooms.get(id)
    if (!existing) {
      throw new Error(`Floor ${id} is not loaded yet`)
    }
    return existing
  }

  ensureFloor(id: FloorId): Promise<FloorRoom> {
    const existing = this.rooms.get(id)
    if (existing) return Promise.resolve(existing)
    const inflight = this.pending.get(id)
    if (inflight) return inflight

    const task = (async () => {
      try {
        const factory = await this.loadFactory(id)
        if (this.disposed) {
          throw new Error('FloorDirector disposed')
        }
        const space = this.instantiateRoom(factory)
        await this.deps.renderer.warmup(space.scene, this.deps.camera)
        if (this.disposed) {
          disposeObject3D(space.scene)
          throw new Error('FloorDirector disposed')
        }
        const current = this.deps.quality.preset
        space.setFloorReflection?.(current.floorReflection)
        space.setShadowMapScale?.(current.shadowMapScale)
        space.setAnisotropy?.(current.anisotropy)
        this.rooms.set(id, space)
        return space
      } finally {
        this.pending.delete(id)
      }
    })()

    this.pending.set(id, task)
    return task
  }

  dock(id: FloorId): FloorRoom {
    const space = this.getLoadedRoom(id)
    this.activeRoom = space
    this.activeLevel = id
    space.scene.add(this.lift.root)
    this.lift.set(id)
    // Rebuild targets after attaching lift.root so floor buttons inside the cabin are always pickable.
    this.collectTargets(space)
    document.body.dataset.floor = id
    return space
  }

  async dockAsync(id: FloorId): Promise<FloorRoom> {
    await this.ensureFloor(id)
    return this.dock(id)
  }

  ride(dest: FloorId, onError: (err: unknown) => void): void {
    const fromLevel = this.activeLevel
    // Kick off async dynamic import + build + compileAsync warmup immediately as doors close.
    void this.ensureFloor(dest).catch((err) => {
      if (this.disposed) return
      this.travel = null
      this.door = 1
      this.lift.set(fromLevel)
      this.lift.open(1)
      onError(err)
    })
    this.travel = elevatorTrip(
      this.deps.player,
      fromLevel,
      dest,
      this.lift,
      (target) => {
        this.dock(target)
      },
      this.deps.sound,
      () => this.hasRoom(dest),
    )
  }

  transit(dt: number, onArrived: () => void): void {
    if (!this.travel) return
    const step = this.travel(dt)
    this.door = step.door
    if (step.arrived) {
      this.travel = null
      onArrived()
    }
  }

  near(): RoomSign | undefined {
    const current = this.activeRoom
    if (!current) return undefined
    const me = this.deps.player
    const dist = (p: readonly [number, number, number]) => Math.hypot(me.x - p[0], me.z - p[2])
    return (current.signs ?? [])
      .filter((a) => dist(a.point) < a.range)
      .sort((a, b) => dist(a.point) - dist(b.point))[0]
  }

  startFilm(filmEl: HTMLElement): boolean {
    const current = this.activeRoom
    if (!current?.cinematic || this.near()?.id !== 'play') return false
    this.deps.player.stop()
    this.show = { elapsed: 0, phase: '', cue: -1, first: true }
    filmEl.hidden = false
    filmEl.innerHTML = `<span></span><button data-id="skip" class="">跳过 ${icon('advance')}</button>`
    this.deps.sound(this.activeLevel === '8F' ? 'launch' : 'paper')
    return true
  }

  endFilm(filmEl: HTMLElement): void {
    this.activeRoom?.cinematic?.(-1)
    filmEl.hidden = true
    this.show = null
    this.deps.camera.near = 0.034
    this.deps.player.zoom = 1
  }

  filmFrame(dt: number, filmEl: HTMLElement, onComplete: () => void): void {
    const s = this.show
    const current = this.activeRoom
    if (!s || !current?.cinematic) return
    if (!s.first) s.elapsed += dt
    s.first = false
    const t = s.elapsed
    const shot = current.cinematic(t)
    if (!shot) {
      this.endFilm(filmEl)
      onComplete()
      return
    }
    const { camera } = this.deps
    camera.near = 0.011
    camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2])
    camera.lookAt(shot.look[0], shot.look[1], shot.look[2])
    camera.fov = shot.fov
    camera.updateProjectionMatrix()
    const label = filmEl.firstElementChild
    filmEl.dataset.second = String(Math.floor(t))
    if (label && label.textContent !== shot.caption) label.textContent = shot.caption
    if (this.activeLevel === '8F' && shot.summary) {
      const [phase, rawN] = cue(t, shot.summary)
      const n = Number(rawN ?? -1)
      if (phase !== s.phase || n !== s.cue) {
        if (phase === 'count') this.deps.sound('tick')
        if (phase === 'score') {
          const [kind, arg] = scoreSound(n, shot.summary, s.cue)
          this.deps.sound(kind, arg)
        }
        if (phase === 'result') {
          this.deps.sound(shot.summary.index < shot.summary.leader ? 'flop' : 'rank')
        }
        if (phase === 'burst') {
          this.deps.sound('boom')
          this.deps.sound('applause')
        }
        s.phase = phase
        s.cue = n
      }
    } else {
      const next = FILM_CUES.filter((v) => v <= t).length - 1
      if (next > s.cue) {
        s.cue = next
        this.deps.sound(FILM_SOUNDS[next] ?? 'tap')
      }
    }
  }

  scheduleIdlePrefetch(): void {
    if (this.disposed || this.idleHandle !== null) return
    const run = () => {
      this.idleHandle = null
      if (this.disposed) return
      // Prefetch JS chunks only; shader warmup happens when loading a floor.
      for (const id of PREFETCH_FLOORS) {
        void this.loadFactory(id).catch(() => {})
      }
    }
    if (typeof window.requestIdleCallback === 'function') {
      this.idleUsesRaf = true
      this.idleHandle = window.requestIdleCallback(run, { timeout: 2500 })
    } else {
      this.idleUsesRaf = false
      this.idleHandle = window.setTimeout(run, 1500)
    }
  }

  applyQualityToRooms(preset: QualityPreset): void {
    for (const r of this.rooms.values()) {
      r.setFloorReflection?.(preset.floorReflection)
      r.setShadowMapScale?.(preset.shadowMapScale)
      r.setAnisotropy?.(preset.anisotropy)
    }
  }

  isValidFloor(key: string): key is FloorId {
    return Object.hasOwn(floors, key)
  }

  dispose(): void {
    this.disposed = true
    if (this.idleHandle !== null) {
      if (this.idleUsesRaf && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(this.idleHandle)
      } else {
        clearTimeout(this.idleHandle)
      }
      this.idleHandle = null
    }
    this.travel = null
    this.show = null
    for (const r of this.rooms.values()) disposeObject3D(r.scene)
    this.rooms.clear()
    this.pending.clear()
    if (this.elevatorHandle) {
      disposeObject3D(this.elevatorHandle.root)
      this.elevatorHandle = null
    }
    this.activeRoom = null
  }
}
