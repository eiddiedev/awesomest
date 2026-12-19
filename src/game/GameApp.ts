import { MathUtils, PerspectiveCamera, type Quaternion, type Vector3 } from 'three/webgpu'
import { AssetManager } from '../engine/core/AssetManager'
import { createAudioEngine } from '../engine/core/AudioEngine'
import { FixedLoop } from '../engine/core/FixedLoop'
import { QualityManager } from '../engine/core/QualityManager'
import { DebugOverlay } from '../engine/debug/DebugOverlay'
import { GameRenderer } from '../engine/render/GameRenderer'
import { PostPipeline } from '../engine/render/PostPipeline'
import type { DeviceApi } from '../ui/desktop'
import { buildWebGLReloadUrl, showDeviceLostBanner } from '../ui/deviceLostBanner'
import { HudController } from '../ui/hudController'
import {
  CHAIR_POINT,
  FLOOR_DESTINATIONS,
  FLOOR_GUIDES,
  FLOOR_LOOK_TARGETS,
  FloorDirector,
} from './app/floorDirector'
import { InputController } from './app/inputController'
import { headline } from './frontier/news'
import { info, initial } from './simulation/model'
import { type FloorId, floors } from './world/lift'
import { type Point2, type Point3, player } from './world/walk'

const PREVIEW_NOTICE = '场景预览中，经营数据保持不变'

interface Pose {
  x: number
  z: number
  y: number
  yaw: number
  pitch: number
  zoom: number
}

interface ChairMove {
  start: number
  point: Vector3
  q: Quaternion
  angle: number
}

export interface GameAppHandle {
  dispose(): void
}

export async function startGameApp(): Promise<GameAppHandle> {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const canvas = $<HTMLCanvasElement>('world')
  const nav = $('hud')
  const pane = $('surface')
  const film = $('film')
  const bubble = $('hover')
  const notice = $('notice')
  const boot = $('boot')
  const loading = $('loading')
  const progress = document.querySelector<HTMLProgressElement>('progress')!

  const params = new URLSearchParams(location.search)
  const debugMode = params.get('debug') === '1'
  const forceWebGL = GameRenderer.shouldForceWebGL(location.search)

  const quality = new QualityManager()
  const assets = new AssetManager()
  const audio = createAudioEngine()
  const hud = new HudController(nav, bubble)
  const gameRenderer = new GameRenderer({
    canvas,
    forceWebGL,
    trackTimestamp: debugMode,
    quality: quality.preset,
  })

  await gameRenderer.init()

  const state = initial()
  const camera = new PerspectiveCamera(61, gameRenderer.viewport.aspect, 0.034, 850)
  const me = player(camera)
  const soundPlayer = (id: string, n?: number | boolean) => audio.play(id, n)

  const director = new FloorDirector({
    state,
    camera,
    renderer: gameRenderer,
    quality,
    player: me,
    sound: soundPlayer,
  })

  let mode: 'walk' | 'seat' | 'focus' | 'ride' | 'film' = 'walk'
  let hidden = false
  let muted = false
  let seat: Pose | null = null
  let focusPose: Pose | null = null
  let app: string | null = null
  let pendingApp: string | null = null
  let overlayRequestToken = 0
  let dockRequestToken = 0
  let cleanup: (() => void) | null = null
  let noticeTimer: number | undefined
  let clock = 0
  let approaching = false
  let paperRead = false
  let chairMove: ChairMove | null = null
  let postPipeline: PostPipeline | null = null
  let debugOverlay: DebugOverlay | null = null
  let dismissDeviceLost: (() => void) | null = null
  let disposed = false

  const inside = (): boolean => me.z > 0.66
  const distance = (p: readonly [number, number, number]): number =>
    Math.hypot(me.x - p[0], me.z - p[2])

  function hint(text: string, ms = 2050): void {
    clearTimeout(noticeTimer)
    notice.textContent = text
    noticeTimer = window.setTimeout(() => {
      notice.textContent = ''
    }, ms)
  }

  function clearHint(): void {
    clearTimeout(noticeTimer)
    notice.textContent = ''
  }

  gameRenderer.onDeviceLost((lost) => {
    console.error('[GameRenderer] Device lost:', lost.reason, lost.message)
    dismissDeviceLost?.()
    dismissDeviceLost = showDeviceLostBanner({
      reason: lost.reason,
      message: lost.message,
      isWebGPU: gameRenderer.isWebGPU,
      onReloadWebGL: () => location.assign(buildWebGLReloadUrl()),
      onReload: () => location.reload(),
    })
  })

  gameRenderer.onResize((vp) => {
    camera.aspect = vp.aspect
    camera.updateProjectionMatrix()
  })

  const currentHeadline = headline(state.date)
  function syncHud(): void {
    if (!director.hasActiveRoom) return
    const action = director.near()
    const level = director.level
    hud.update({
      level,
      floorName: floors[level],
      mode,
      inLift: inside(),
      action: action ? { id: action.id, name: action.name } : null,
      app: app || pendingApp,
      hidden,
      muted,
      walking: Boolean(me.path.length),
      z: me.z,
      paperRead,
      headline: currentHeadline,
      guide: FLOOR_GUIDES[level],
      floors,
    })
  }

  function teardownOverlay(): void {
    cleanup?.()
    cleanup = null
    app = null
    pendingApp = null
    pane.hidden = true
    pane.replaceChildren()
  }

  function close(): void {
    overlayRequestToken++
    clearHint()
    teardownOverlay()
    syncHud()
  }

  const api: DeviceApi = {
    hasPress: true,
    hasImpact: true,
    s: state,
    info: () => info(state),
    open: (key, view) => select(key, view),
    close,
    save() {},
    act: () => ({ ok: false, message: PREVIEW_NOTICE }),
    sound: soundPlayer,
  }

  function device(id: string, view?: string): void {
    const token = ++overlayRequestToken
    if (app) teardownOverlay()
    me.stop()
    pendingApp = id
    syncHud()
    void mountOverlayAsync(id, view, token)
  }

  async function mountOverlayAsync(
    id: string,
    view: string | undefined,
    token: number,
  ): Promise<void> {
    const isStale = () => disposed || token !== overlayRequestToken
    try {
      if (id === 'impact') {
        const { mountImpact } = await import('../ui/impactView')
        if (isStale()) return
        pendingApp = null
        app = id
        pane.hidden = false
        pane.className = id
        syncHud()
        const stage = director.level === '8F' && director.near()?.id === 'play'
        cleanup = mountImpact(pane, {
          state,
          stage,
          close,
          sound: soundPlayer,
          apply: () => {
            close()
            if (stage) play()
            else {
              hint(
                director.level === '8F'
                  ? '方案已就绪，走到导播台开场'
                  : '方案已就绪，乘电梯去 8F 导播台彩排',
                3400,
              )
            }
          },
        })
        return
      }

      if (id === 'press') {
        const { mountFrontier } = await import('../ui/frontierView')
        if (isStale()) return
        pendingApp = null
        app = id
        paperRead = true
        pane.hidden = false
        pane.className = id
        syncHud()
        cleanup = mountFrontier(pane, { day: state.date, close, sound: api.sound })
        return
      }

      if (id === 'phone') {
        const { mountPhone } = await import('../ui/phone')
        if (isStale()) return
        pendingApp = null
        app = id
        pane.hidden = false
        pane.className = id
        syncHud()
        cleanup = mountPhone(pane, api, view)
        return
      }

      const { mountDesktop } = await import('../ui/desktop')
      if (isStale()) return
      pendingApp = null
      app = id
      pane.hidden = false
      pane.className = id
      syncHud()
      cleanup = mountDesktop(pane, api, view || 'lab')
    } catch (err) {
      if (isStale()) return
      console.error(`[GameApp] Failed to open overlay "${id}":`, err)
      pendingApp = null
      app = null
      pane.hidden = true
      hint('界面加载失败，请重试')
      syncHud()
    }
  }

  const pose = (): Pose => ({
    x: me.x,
    z: me.z,
    y: me.y,
    yaw: me.yaw,
    pitch: me.pitch,
    zoom: me.zoom,
  })

  function slide(): void {
    chairMove = {
      start: clock,
      point: camera.position.clone(),
      q: camera.quaternion.clone(),
      angle: camera.fov,
    }
  }

  function stand(): void {
    me.stop()
    if (mode === 'seat' && seat) {
      slide()
      Object.assign(me, seat)
      seat = null
    } else if (mode === 'focus' && focusPose) {
      Object.assign(me, focusPose)
      focusPose = null
    }
    mode = 'walk'
    me.zoom = 1
  }

  function sit(): void {
    me.stop()
    slide()
    seat = pose()
    mode = 'seat'
    if (director.room.chair) director.room.chair.visible = false
    Object.assign(me, { x: -1.05, y: 1.365, z: -8.023, yaw: 0.066, pitch: -0.211, zoom: 1 })
    audio.play('step')
  }

  function atDesk(id: string, view?: string): void {
    if (id === 'sit') return
    if (id === 'lamp') director.room.toggle?.()
    else if (id === 'phone' || id === 'x') device('phone', view)
    else device('desktop', id === 'desktop' ? view : id)
  }

  function walk(point: Point2, target?: Point3 | null, then?: (() => void) | null): void {
    if (mode !== 'walk') stand()
    me.stop()
    me.zoom = 1
    me.go(director.room, point, target ?? null, then ?? null)
  }

  function goLift(): void {
    if (inside()) return
    walk([0, 1.96], [0, 1.51, -0.42], () => me.look([0, 1.51, -0.42]))
  }

  function leave(): void {
    walk([0, -1.79], FLOOR_LOOK_TARGETS[director.level])
  }

  function ride(dest: FloorId): void {
    if (!inside()) return
    if (dest === director.level) {
      leave()
      return
    }
    mode = 'ride'
    director.ride(dest, (err) => {
      console.error(`[GameApp] Failed to load floor ${dest}:`, err)
      mode = 'walk'
      hint(`${dest} 楼层加载失败，请重试`)
      syncHud()
    })
  }

  function play(): void {
    if (director.startFilm(film)) mode = 'film'
  }

  function endFilm(): void {
    director.endFilm(film)
    mode = 'walk'
  }

  function select(key?: string, view?: string): void {
    if (!key || !director.hasActiveRoom || mode === 'ride') return
    if (mode === 'film') {
      if (key === 'skip') endFilm()
      return
    }
    if (key === 'hide') {
      hidden = !hidden
      syncHud()
      return
    }
    if (key === 'mute') {
      muted = !muted
      audio.mute(muted)
      syncHud()
      return
    }
    if (app || pendingApp) close()
    audio.play('tap')
    if (key === 'impact' || key === 'press') {
      device(key)
      return
    }
    if (key === 'stop') {
      me.stop()
      return
    }
    if (key === 'lift' || key === 'board' || key === 'compute') {
      goLift()
      return
    }
    if (key === 'exit') {
      leave()
      return
    }
    if (key === 'stand') {
      stand()
      return
    }
    if (director.isValidFloor(key)) {
      ride(key)
      return
    }
    if (key === 'play') {
      play()
      return
    }
    if (key === 'guide') {
      if (director.level === '36F') key = 'sit'
      else {
        walk(FLOOR_DESTINATIONS[director.level], FLOOR_LOOK_TARGETS[director.level])
        return
      }
    }
    if (key === 'far') {
      walk([0, -29.69], [0, 2.6, -34])
      return
    }
    if (key === 'return') {
      walk([0, -8.14], [0, 1.64, 0])
      return
    }
    if (director.level !== '36F') return
    if (mode === 'focus') stand()
    if (key === 'rank' && mode === 'seat') {
      device('desktop', 'rank')
      return
    }
    if (key === 'espresso' || key === 'strategy' || key === 'rank') {
      const a = director.room.signs?.find((x) => x.id === key)
      if (!a?.approach) return
      walk(a.approach, a.point, () => {
        me.look(a.point)
        if (key === 'espresso') {
          me.pitch = -0.22
          director.room.coffee?.(clock)
          audio.play('steam')
        } else if (key === 'rank') {
          device('desktop', 'rank')
        } else {
          focusPose = pose()
          mode = 'focus'
          me.zoom = 1
        }
      })
      return
    }
    if (mode === 'seat') {
      atDesk(key, view)
      return
    }
    if (key === 'lamp' && distance([-1.88, 1, -9.42]) < 2.4) {
      director.room.toggle?.()
      return
    }
    walk(CHAIR_POINT, FLOOR_LOOK_TARGETS[director.level], () => {
      sit()
      atDesk(key, view)
    })
  }

  function interact(): void {
    if (!director.hasActiveRoom || app || pendingApp) return
    if (mode === 'seat' || mode === 'focus') {
      select('stand')
      return
    }
    if (mode !== 'walk') return
    if (me.path.length) {
      me.stop()
      return
    }
    select(inside() ? 'exit' : director.near()?.id || (me.z > -2.5 ? 'lift' : 'guide'))
  }

  const input = new InputController({
    canvas,
    nav,
    film,
    pane,
    bubble,
    camera,
    player: me,
    getRoom: () => (director.hasActiveRoom ? director.room : null),
    getLevel: () => director.level,
    getMode: () => mode,
    isHidden: () => hidden,
    isOverlayActive: () => Boolean(app || pendingApp),
    inside,
    near: () => director.near(),
    onSelect: select,
    onCloseOverlay: close,
    onEndFilm: endFilm,
    onStand: stand,
    onUnhide: () => {
      hidden = false
      syncHud()
    },
    onWalk: (pt) => walk(pt),
    onGoLift: goLift,
    onInteract: interact,
    onUnlockAudio: () => audio.unlock(),
    onPreviewNotice: () => hint(PREVIEW_NOTICE),
  })

  // Load GLB models, PBR maps, and HDRI environment from compiled assets manifest.
  const bundle = await assets.loadBundle(gameRenderer.renderer, {
    anisotropy: quality.preset.anisotropy,
    onProgress: (k) => {
      progress.value = k * 0.85
      loading.textContent = `载入总部　${Math.floor(k * 85)}%`
    },
  })

  director.init(bundle)
  Object.assign(me, { x: -2.842, y: 1.64, z: -5.195 })
  me.look([innerWidth / innerHeight < 1.1 ? -1.384 : -1.749, 1.345, -9.77])

  loading.textContent = '正在预热 WebGPU 管线'
  progress.value = 0.94
  postPipeline = new PostPipeline(
    gameRenderer.renderer,
    director.room.scene,
    camera,
    quality.preset,
  )
  await gameRenderer.warmup(director.room.scene, camera)
  progress.value = 1

  const unsubQuality = quality.onChange((preset) => {
    gameRenderer.applyQuality(preset)
    postPipeline?.applyQuality(preset)
    assets.setAnisotropy(preset.anisotropy)
    director.applyQualityToRooms(preset)
  })

  const foot = () => audio.play('step', director.level === 'B3' || inside())

  const loop = new FixedLoop(
    {
      onFixedUpdate: (fixedDt) => {
        if (app || pendingApp) return
        clock += fixedDt
        if (mode === 'walk') {
          const nearDoor = me.z > -0.86 || (me.z > -2.87 && Math.abs(me.x) < 1.73)
          if (nearDoor !== approaching) {
            approaching = nearDoor
            if (director.door === 0 || director.door === 1) audio.play('slide')
          }
          director.door = MathUtils.clamp(
            director.door + (nearDoor ? 1 : -1) * fixedDt * 1.24,
            0,
            1,
          )
          me.tick(director.room, fixedDt, director.door, foot)
        } else if (mode === 'ride') {
          director.transit(fixedDt, () => {
            mode = 'walk'
            leave()
          })
        }
        const volume =
          director.level === 'B3'
            ? me.z > -0.8
              ? director.door * 0.19
              : 0.266 + Math.min(0.734, -me.z * 0.021)
            : 0
        audio.ventilation(volume)
        director.lift.open(director.door)
        director.room.update(clock, fixedDt)
        if (mode === 'film') {
          director.filmFrame(fixedDt, film, () => {
            mode = 'walk'
          })
        }
      },
      onRender: () => {
        if (!app && !pendingApp) {
          if (mode !== 'film') {
            const portrait = MathUtils.clamp(1.33 - camera.aspect, 0, 1)
            const fov =
              mode === 'seat'
                ? 54 + 43 * portrait
                : mode === 'focus'
                  ? 49 + 42 * portrait
                  : 61 + 26 * portrait
            me.positionCamera(fov, mode !== 'walk')
            if (chairMove) {
              const alpha = 1 - MathUtils.smoothstep((clock - chairMove.start) / 0.548, 0, 1)
              camera.position.lerp(chairMove.point, alpha)
              camera.quaternion.slerp(chairMove.q, alpha)
              camera.fov = MathUtils.lerp(camera.fov, chairMove.angle, alpha)
              camera.updateProjectionMatrix()
              if (alpha < 0.002) {
                if (director.room.chair) director.room.chair.visible = mode !== 'seat'
                chairMove = null
              }
            }
          }
          syncHud()
          postPipeline?.render(director.room.scene, camera, director.level)
        }
      },
      onVisibilityChange: (isHidden) => {
        if (isHidden) audio.ventilation(0)
      },
    },
    { fixedDt: 1 / 60, maxFrameDt: 0.1, maxSubSteps: 4 },
  )

  if (debugMode) {
    debugOverlay = new DebugOverlay({
      renderer: gameRenderer,
      loop,
      quality,
      assets,
      getFloor: () => director.level,
      onSelectFloor: async (fid) => {
        if (!director.isValidFloor(fid)) return
        const token = ++dockRequestToken
        try {
          await director.dockAsync(fid)
          if (disposed || token !== dockRequestToken) return
          Object.assign(me, { x: 0, y: 1.64, z: -1.8 })
          me.look(FLOOR_LOOK_TARGETS[fid])
          syncHud()
        } catch (err) {
          if (disposed || token !== dockRequestToken) return
          console.error(`[GameApp] Debug jump to ${fid} failed:`, err)
          hint(`${fid} 楼层加载失败`)
        }
      },
    })
  }

  loop.start()
  loop.tick(performance.now())
  boot.hidden = true
  gameRenderer.setAnimationLoop((timeMs) => loop.tick(timeMs))
  director.scheduleIdlePrefetch()

  return {
    dispose() {
      disposed = true
      overlayRequestToken++
      dockRequestToken++
      loop.stop()
      unsubQuality()
      dismissDeviceLost?.()
      dismissDeviceLost = null
      clearTimeout(noticeTimer)
      teardownOverlay()
      input.dispose()
      debugOverlay?.dispose()
      hud.dispose()
      postPipeline?.dispose()
      director.dispose()
      assets.dispose()
      audio.dispose()
      gameRenderer.dispose()
    },
  }
}
