import {
  MathUtils,
  Mesh,
  type Object3D,
  PerspectiveCamera,
  type Quaternion,
  type Vector3,
} from 'three/webgpu'
import { AssetManager, disposeObject3D } from '../engine/core/AssetManager'
import { createAudioEngine } from '../engine/core/AudioEngine'
import { FixedLoop } from '../engine/core/FixedLoop'
import { QualityManager } from '../engine/core/QualityManager'
import { DebugOverlay } from '../engine/debug/DebugOverlay'
import { GameRenderer } from '../engine/render/GameRenderer'
import { PostPipeline } from '../engine/render/PostPipeline'
import { buildWebGLReloadUrl, showDeviceLostBanner } from '../ui/deviceLostBanner'
import { HudController } from '../ui/hudController'
import { mountPhone } from '../ui/phone'
import { ensureSocialDb } from '../ui/phone/types'
import { renderStartup, type View } from '../ui/startupView'
import { InputController } from './app/inputController'
import { createCityMap } from './harbor/cityMap'
import { burn, dollars, foundCompany, monthLabel, nextMonth, study } from './simulation/startup'
import { elevator, type FloorId, floors } from './world/lift'
import { office } from './world/office'
import { player } from './world/walk'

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

export async function startGameApp(company: string): Promise<GameAppHandle> {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const canvas = $<HTMLCanvasElement>('world')
  const nav = $('hud')
  const pane = $('surface')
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
  const hud = new HudController(nav, company)
  const gameRenderer = new GameRenderer({
    canvas,
    forceWebGL,
    trackTimestamp: debugMode,
    quality: quality.preset,
  })

  await gameRenderer.init()

  const state = foundCompany(company)
  const camera = new PerspectiveCamera(61, gameRenderer.viewport.aspect, 0.034, 850)
  const me = player(camera)
  const social = ensureSocialDb()
  let unmountPhone: (() => void) | null = null
  let view: View | 'phone' | null = null
  let app = ''
  let seat: Pose | null = null
  let noticeTimer: number | undefined
  let clock = 0
  let chairMove: ChairMove | null = null
  let postPipeline: PostPipeline | null = null
  let debugOverlay: DebugOverlay | null = null
  let dismissDeviceLost: (() => void) | null = null
  function hint(text: string, ms = 2050): void {
    clearTimeout(noticeTimer)
    notice.textContent = text
    noticeTimer = window.setTimeout(() => {
      notice.textContent = ''
    }, ms)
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

  // Load GLB models, PBR maps, and HDRI environment from compiled assets manifest.
  const bundle = await assets.loadBundle(gameRenderer.renderer, {
    anisotropy: quality.preset.anisotropy,
    onProgress: (k) => {
      progress.value = k * 0.85
      loading.textContent = `载入总部　${Math.floor(k * 85)}%`
    },
  })

  const room = office({
    state,
    materials: bundle.materials,
    units: bundle.units,
    shadowMapScale: quality.preset.shadowMapScale,
    anisotropy: quality.preset.anisotropy,
  })
  room.scene.environment = bundle.environment
  const lift = elevator(bundle.materials)
  room.scene.add(lift.root)
  lift.set('36F')
  let door = 0
  let doorTarget = 0
  lift.open(door)
  lift.root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    let parent: Object3D | null = o
    while (parent && !parent.userData.action) parent = parent.parent
    if (!parent) return
    o.userData.pick = parent.userData.action
    room.targets?.push(o)
  })
  document.body.dataset.floor = '36F'
  Object.assign(me, { x: -2.842, y: 1.64, z: -5.195 })
  me.look([-2.14, 1.345, -9.77])

  const city = createCityMap(state, (research) => {
    pane.inert = nav.inert = false
    if (research) {
      view = 'desktop'
      app = 'research'
    }
    updateView()
  })
  function updateView(achievement = false) {
    bubble.textContent = ''
    me.stop()
    me.keys.clear()
    unmountPhone?.()
    unmountPhone = null
    if (view) {
      clearTimeout(noticeTimer)
      notice.textContent = ''
      if (view === 'phone') {
        pane.hidden = false
        pane.className = 'phone'
        unmountPhone = mountPhone(pane, {
          s: state,
          db: social,
          close,
          open: (_, tab) => {
            view = 'desktop'
            app = tab ?? ''
            updateView()
          },
          sound: audio.play,
        })
      } else {
        renderStartup(pane, state, view, app, achievement)
      }
    } else {
      pane.hidden = true
      pane.replaceChildren()
      pane.className = ''
    }
    hud.update(state, Boolean(seat), view ?? '')
  }

  function close() {
    if (view === 'bankrupt') return
    if (!app) view = null
    app = ''
    updateView()
  }

  function slide(): void {
    chairMove = {
      start: clock,
      point: camera.position.clone(),
      q: camera.quaternion.clone(),
      angle: camera.fov,
    }
  }

  function stand() {
    if (!seat) return
    me.stop()
    slide()
    Object.assign(me, seat)
    seat = null
    hud.update(state, false, '')
  }

  function select(key?: string) {
    if (!key) return
    if (view === 'bankrupt') {
      if (key === 'restart') location.reload()
      return
    }
    audio.play('tap')
    switch (key) {
      case 'city':
      case 'supplier':
        bubble.textContent = ''
        me.stop()
        me.keys.clear()
        pane.inert = nav.inert = true
        city.open(key === 'supplier')
        return
      case 'advance':
        nextMonth(state)
        if (!state.cash) {
          app = ''
          view = 'bankrupt'
        }
        if (!view) hint(`${monthLabel(state.date)}　·　支出 ${dollars(burn)}`)
        break
      case 'close':
        app = ''
        return close()
      case 'home':
        app = ''
        break
      case 'phone':
      case 'desktop':
      case 'papers':
        view = key
        break
      case 'finance':
      case 'mail':
      case 'research':
        app = key
        break
      case 'lamp':
        return room.toggle?.()
      case 'espresso':
        room.coffee?.(clock)
        audio.play('steam')
        return
      case 'lift':
        doorTarget = doorTarget > 0.5 ? 0 : 1
        audio.play('slide')
        return
      case 'stand':
        return stand()
      case 'sit':
        if (seat) return
        slide()
        seat = { x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch, zoom: me.zoom }
        if (room.chair) room.chair.visible = false
        Object.assign(me, { x: -1.05, y: 1.365, z: -8.023, yaw: 0.066, pitch: -0.211, zoom: 1 })
        audio.play('step')
        break
      default:
        if (key.startsWith('floor-')) {
          const id = key.slice(6) as FloorId
          if (id === '36F') {
            hint('36F · 当前楼层')
          } else if (floors[id]) {
            hint(`${id} · ${floors[id]}暂未开放`)
          }
          return
        }
        if (key.startsWith('study-') && study(state, key.slice(6))) {
          audio.play('rank')
          updateView(state.researched.length === 1)
        }
        return
    }
    updateView()
  }

  loading.textContent = '正在预热 WebGPU 管线'
  progress.value = 0.94
  postPipeline = new PostPipeline(gameRenderer.renderer, room.scene, camera, quality.preset)
  await gameRenderer.warmup(room.scene, camera)
  progress.value = 1

  pane.onclick = (e) =>
    select((e.target as Element).closest<HTMLElement>('[data-office]')?.dataset.office)
  const input = new InputController({
    canvas,
    nav,
    pane,
    bubble,
    camera,
    player: me,
    room,
    isSeated: () => !!seat,
    isOverlayActive: () => !!view || city.visible(),
    onSelect: select,
    onCloseOverlay: close,
    onStand: stand,
    onWalk: (point) => {
      me.stop()
      me.go(room, point)
    },
    onUnlockAudio: () => audio.unlock(),
  })
  updateView()

  const unsubQuality = quality.onChange((preset) => {
    gameRenderer.applyQuality(preset)
    postPipeline?.applyQuality(preset)
    assets.setAnisotropy(preset.anisotropy)
    room.setShadowMapScale?.(preset.shadowMapScale)
    room.setAnisotropy?.(preset.anisotropy)
  })

  const foot = () => audio.play('step')
  const loop = new FixedLoop(
    {
      onFixedUpdate: (fixedDt) => {
        if (view || city.visible()) return
        clock += fixedDt
        if (door !== doorTarget) {
          const step = fixedDt / 0.85
          door =
            door < doorTarget
              ? Math.min(doorTarget, door + step)
              : Math.max(doorTarget, door - step)
          lift.open(door)
        }
        if (!seat) me.tick(room, fixedDt, door, foot)
        room.update(clock, fixedDt)
      },
      onRender: () => {
        if (city.visible() || view) return
        const portrait = MathUtils.clamp(1.33 - camera.aspect, 0, 1)
        me.positionCamera(seat ? 54 + 43 * portrait : 61 + 26 * portrait, !!seat)
        if (chairMove) {
          const alpha = 1 - MathUtils.smoothstep((clock - chairMove.start) / 0.548, 0, 1)
          camera.position.lerp(chairMove.point, alpha)
          camera.quaternion.slerp(chairMove.q, alpha)
          camera.fov = MathUtils.lerp(camera.fov, chairMove.angle, alpha)
          camera.updateProjectionMatrix()
          if (alpha < 0.002) {
            if (room.chair) room.chair.visible = !seat
            chairMove = null
          }
        }
        postPipeline?.render(room.scene, camera, '36F')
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
      getFloor: () => '36F',
    })
  }

  loop.start()
  loop.tick(performance.now())
  boot.hidden = true
  hint(`中关谷欢迎你，${company}总裁`, 3500)
  gameRenderer.setAnimationLoop((timeMs) => loop.tick(timeMs))

  return {
    dispose() {
      loop.stop()
      unsubQuality()
      dismissDeviceLost?.()
      dismissDeviceLost = null
      clearTimeout(noticeTimer)
      unmountPhone?.()
      pane.onclick = null
      pane.replaceChildren()
      city.dispose()
      input.dispose()
      debugOverlay?.dispose()
      hud.dispose()
      postPipeline?.dispose()
      disposeObject3D(room.scene)
      assets.dispose()
      audio.dispose()
      gameRenderer.dispose()
    },
  }
}
