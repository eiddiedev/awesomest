import {
  MathUtils,
  type Mesh,
  type Object3D,
  PerspectiveCamera,
  Plane,
  type Quaternion,
  Raycaster,
  Vector2,
  Vector3,
} from 'three/webgpu'
import { type AssetBundle, AssetManager, disposeObject3D } from '../engine/core/AssetManager'
import { createAudioEngine } from '../engine/core/AudioEngine'
import { FixedLoop } from '../engine/core/FixedLoop'
import { QualityManager } from '../engine/core/QualityManager'
import { DebugOverlay } from '../engine/debug/DebugOverlay'
import { GameRenderer } from '../engine/render/GameRenderer'
import { PostPipeline } from '../engine/render/PostPipeline'
import { type DeviceApi, mountDesktop } from '../ui/desktop'
import { headline, mountFrontier } from '../ui/frontierView'
import { mountImpact } from '../ui/impactView'
import { icon } from '../ui/interface'
import { mountPhone } from '../ui/phone'
import { mountRush, type RushHandle } from './rush/rush'
import { cue, scoreSound } from './simulation/cues'
import { act, info, initial } from './simulation/model'
import { board } from './world/board'
import { datacenter } from './world/datacenter'
import {
  type ElevatorHandle,
  elevator,
  elevatorTrip,
  type FloorId,
  floors,
  type TripStep,
} from './world/lift'
import { office } from './world/office'
import { theatre } from './world/theatre'
import type { FloorBuildDeps, FloorRoom, RoomSign } from './world/types'
import { type Point2, type Point3, player } from './world/walk'

const factories: Record<FloorId, (deps: FloorBuildDeps) => FloorRoom> = {
  '36F': office,
  '32F': board,
  '8F': theatre,
  B3: datacenter,
}

const chair: Point2 = [-0.18, -7.81]
const destinations: Record<FloorId, Point2> = {
  '36F': chair,
  '32F': [0, -5.44],
  '8F': [0.247, -4.625],
  B3: [0, -9.66],
}
const lookTargets: Record<FloorId, Point3> = {
  '36F': [-1.05, 1.22, -9.56],
  '32F': [0, 1.21, -9.51],
  '8F': [0, 2.3, -19],
  B3: [0, 2.15, -19],
}
const guides: Record<FloorId, string> = {
  '36F': '坐到工位',
  '32F': '走到会议桌',
  '8F': '走到导播台',
  B3: '走进机房',
}
const devices = ['lab', 'finance', 'price', 'rank', 'release', 'news', 'calendar', 'x'] as const
const names: Record<string, string> = {
  desktop: '打开电脑',
  phone: '查看 X',
  calendar: '查看日历',
  lamp: '开关台灯',
  lift: '去电梯',
  sit: '坐到工位',
  strategy: '查看战略白板',
  rank: '查看模型榜',
  espresso: '冲一杯咖啡',
}
const previewNotice = '场景预览中，经营数据保持不变'
const eyeIcon =
  '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 4l16 16M9 5Q16 3 22 12l-3.6 4M6 6Q4 8 2 12q7 10 15 6"/><path d="M9.3 10a3.4 3.4 0 0 0 4.5 4.5"/></svg>'

const ease = (t: number): number => MathUtils.smoothstep(t, 0, 1)
const clamp = MathUtils.clamp
const button = (id: string, text: string, title = '', style = ''): string =>
  `<button data-id="${id}" class="${style}" ${title ? `aria-label="${title}" title="${title}"` : ''}>${text}</button>`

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

interface ShowState {
  elapsed: number
  phase: string
  cue: number
  first: boolean
}

interface PointerTrack {
  x: number
  y: number
  a: number
  b: number
  id: number
  moved: boolean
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
  const rooms = new Map<FloorId, FloorRoom>()
  const ctrl = new AbortController()
  const on = (
    target: EventTarget,
    event: string,
    fn: (e: Event) => void,
    opts?: AddEventListenerOptions,
  ) => target.addEventListener(event, fn, { ...opts, signal: ctrl.signal })

  let lib: AssetBundle
  let lift: ElevatorHandle
  let room!: FloorRoom
  let level: FloorId = '36F'
  let mode: 'walk' | 'seat' | 'focus' | 'ride' | 'film' = 'walk'
  let door = 0
  let hidden = false
  let muted = false
  let travel: ((dt: number) => TripStep) | null = null
  let seat: Pose | null = null
  let show: ShowState | null = null
  let focusPose: Pose | null = null
  let app: string | null = null
  let cleanup: (() => void) | null = null
  let noticeTimer: number | undefined
  let clock = 0
  let lastUI = ''
  let approaching = false
  let paperRead = false
  let rush: RushHandle | null = null
  let chairMove: ChairMove | null = null
  let postPipeline: PostPipeline | null = null
  let debugOverlay: DebugOverlay | null = null

  const inside = (): boolean => me.z > 0.66
  const distance = (p: readonly [number, number, number]): number =>
    Math.hypot(me.x - p[0], me.z - p[2])
  const near = (): RoomSign | undefined =>
    (room.signs ?? [])
      .filter((a) => distance(a.point) < a.range)
      .sort((a, b) => distance(a.point) - distance(b.point))[0]

  function hint(text: string, ms = 2050): void {
    clearTimeout(noticeTimer)
    notice.textContent = text
    noticeTimer = window.setTimeout(() => {
      notice.textContent = ''
    }, ms)
  }

  gameRenderer.onDeviceLost((infoLost) => {
    console.error('[GameRenderer] Device lost:', infoLost.reason, infoLost.message)
    hint('图形设备已重置，请刷新页面恢复 3D 渲染', 8000)
  })

  gameRenderer.onResize((vp) => {
    camera.aspect = vp.aspect
    camera.updateProjectionMatrix()
  })

  function roomFor(id: FloorId): FloorRoom {
    let existing = rooms.get(id)
    if (!existing) {
      const space = factories[id]({
        state,
        materials: lib.materials,
        units: lib.units,
        floorReflection: quality.preset.floorReflection,
      })
      space.signs = space.actions ?? (space.action ? [{ ...space.action, id: 'play' }] : [])
      space.scene.environment = lib.environment
      rooms.set(id, space)
      existing = space
    }
    return existing
  }

  function dock(id: FloorId): void {
    room = roomFor(id)
    level = id
    room.scene.add(lift.root)
    lift.set(id)
    const targets: Mesh[] = []
    room.scene.traverse((o) => {
      const candidate = o as Object3D & { isMesh?: boolean }
      if (!candidate.isMesh) return
      let a: Object3D | null = o
      while (a && !a.userData.action) a = a.parent
      if (a) {
        o.userData.pick = a.userData.action
        targets.push(o as Mesh)
      }
    })
    room.targets = targets
    document.body.dataset.floor = id
  }

  function hud(): void {
    const inLift = inside()
    const action = near()
    const id = [
      level,
      mode,
      inLift,
      action?.id,
      app,
      hidden,
      muted,
      Boolean(me.path.length),
      me.z < -8,
      me.z < -20,
    ].join('.')
    if (lastUI === id) return
    lastUI = id
    document.body.dataset.mode = app || mode
    document.body.dataset.cabin = String(inLift)
    document.body.dataset.walking = String(Boolean(me.path.length))
    bubble.textContent = ''
    nav.hidden = Boolean(app) || hidden || mode === 'ride' || mode === 'film'
    if (nav.hidden) return

    const sitting = mode === 'seat'
    const reading = mode === 'focus'
    const place = inLift
      ? button('exit', `${icon('lift')}<strong>${level}</strong>　走出电梯`, '', 'place')
      : button(
          'lift',
          `${icon('lift')}<strong>${level}</strong><span>${floors[level]}</span><b>去电梯</b>`,
          '',
          'place',
        )

    let actions = ''
    if (inLift) {
      actions = (Object.entries(floors) as [FloorId, string][])
        .map(([fid, name]) =>
          button(fid, `<b>${fid}</b>${name}`, '', fid === level ? 'selected' : ''),
        )
        .join('')
    } else if (sitting) {
      actions =
        button('phone', `${icon('x')} 手机`) +
        button('desktop', `${icon('desktop')} 电脑`) +
        button('stand', '起身', '', 'active')
    } else if (reading) {
      actions = button('stand', '返回', '', 'active')
    } else if (me.path.length) {
      actions = button('stop', '停止行走')
    } else if (action) {
      actions =
        (level === '8F' && action.id === 'play'
          ? button('impact', '<kbd>I</kbd>试算瘫坐指数')
          : '') + button(action.id, `<kbd>E</kbd>${action.name}`, '', 'active')
    } else if (level === 'B3' && me.z < -8) {
      actions = button(me.z < -20 ? 'return' : 'far', me.z < -20 ? '回到楼梯' : '前往冷却区')
    } else {
      actions = button('guide', guides[level] + icon('arrow'))
    }

    const bulletin =
      !inLift && level === '36F' && !reading
        ? button(
            'press',
            `<b>前沿日报</b>${paperRead ? '' : `<span>${headline(state.date)}</span>`}<kbd>N</kbd>`,
            '查看新闻与研究院',
            'paper-entry',
          )
        : ''
    const fast = bulletin
      ? button('rush', '<span>极速模式</span><kbd>Q</kbd>', '进入极速模式', 'rush-entry')
      : ''

    nav.innerHTML = `<header>${place}${fast}${bulletin}<div>${button('mute', icon(muted ? 'silent' : 'volume'), muted ? '打开声音' : '静音')}${button('hide', eyeIcon, '隐藏界面 · H')}</div></header>
 <footer class="${inLift ? 'floors' : ''}">${!inLift ? `<aside><span class="pc">${sitting || reading ? '拖动环视　·　滚轮缩放　·　Esc 返回' : 'WASD 移动　·　拖动环视　·　点击地面行走'}</span><span class="touch">${sitting || reading ? '拖动环视' : '左侧移动　·　右侧环视'}</span></aside>` : ''}<div>${actions}</div></footer>`
  }

  function close(): void {
    cleanup?.()
    if (app === 'phone') room.refreshPhone?.()
    cleanup = null
    app = null
    pane.hidden = true
    pane.replaceChildren()
    hud()
  }

  const soundPlayer = (id: string, n?: number | boolean) => audio.play(id, n)
  const api: DeviceApi = {
    hasPress: true,
    hasImpact: true,
    s: state,
    info: () => info(state),
    open: (key, view) => select(key, view),
    close,
    save() {},
    act: () => ({ ok: false, message: previewNotice }),
    sound: soundPlayer,
  }

  function device(id: string, view?: string): void {
    if (app) close()
    me.stop()
    app = id
    hud()
    pane.hidden = false
    pane.className = id
    if (id === 'rush') {
      me.keys.clear()
      me.strafe = me.forward = 0
      audio.ventilation(0)
      const chairVisible = room.chair?.visible ?? true
      if (room.chair) room.chair.visible = true
      rush = mountRush(pane, {
        close,
        camera,
        lift,
        fan: (v) => audio.ventilation(v),
        sound: soundPlayer,
        room: roomFor,
        isMuted: () => muted,
        mute: (v) => {
          muted = v
          audio.mute(v)
        },
      })
      cleanup = () => {
        rush?.destroy()
        rush = null
        camera.near = 0.034
        if (room.chair) room.chair.visible = chairVisible
        room.scene.add(lift.root)
        lift.set(level)
        lift.open(door)
        lastUI = ''
      }
      return
    }
    if (id === 'impact') {
      const stage = level === '8F' && near()?.id === 'play'
      cleanup = mountImpact(pane, {
        state,
        stage,
        close,
        sound: soundPlayer,
        apply: () => {
          close()
          if (stage) play()
          else
            hint(
              level === '8F' ? '方案已就绪，走到导播台开场' : '方案已就绪，乘电梯去 8F 导播台彩排',
              3400,
            )
        },
      })
      return
    }
    if (id === 'press') {
      paperRead = true
      cleanup = mountFrontier(pane, { day: state.date, close, sound: api.sound })
      return
    }
    if (id === 'phone') {
      cleanup = mountPhone(
        pane,
        {
          ...api,
          act: (key, value) =>
            key === 'post' || key === 'pledge' ? act(state, key, value) : api.act(key, value),
        },
        view,
      )
    } else {
      cleanup = mountDesktop(pane, api, view || 'lab')
    }
  }

  function slide(): void {
    chairMove = {
      start: clock,
      point: camera.position.clone(),
      q: camera.quaternion.clone(),
      angle: camera.fov,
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
    if (room.chair) room.chair.visible = false
    Object.assign(me, { x: -1.05, y: 1.365, z: -8.023, yaw: 0.066, pitch: -0.211, zoom: 1 })
    audio.play('step')
  }

  function atDesk(id: string, view?: string): void {
    if (id === 'sit') return
    if (id === 'lamp') room.toggle?.()
    else if (id === 'phone' || id === 'x') device('phone', view)
    else device('desktop', id === 'desktop' ? view : id)
  }

  function walk(point: Point2, target?: Point3 | null, then?: (() => void) | null): void {
    if (mode !== 'walk') stand()
    me.stop()
    me.zoom = 1
    me.go(room, point, target ?? null, then ?? null)
  }

  function goLift(): void {
    if (inside()) return
    walk([0, 1.96], [0, 1.51, -0.42], () => {
      me.look([0, 1.51, -0.42])
    })
  }

  function leave(): void {
    walk([0, -1.79], lookTargets[level])
  }

  function ride(dest: FloorId): void {
    if (!inside()) return
    if (dest === level) {
      leave()
      return
    }
    mode = 'ride'
    travel = elevatorTrip(me, level, dest, lift, dock, soundPlayer)
  }

  function transit(dt: number): void {
    if (!travel) return
    const step = travel(dt)
    door = step.door
    if (step.arrived) {
      mode = 'walk'
      travel = null
      leave()
    }
  }

  function play(): void {
    if (!room.cinematic || near()?.id !== 'play') return
    me.stop()
    show = { elapsed: 0, phase: '', cue: -1, first: true }
    mode = 'film'
    film.hidden = false
    film.innerHTML = `<span></span>${button('skip', `跳过 ${icon('advance')}`)}`
    audio.play(level === '8F' ? 'launch' : 'paper')
  }

  function endFilm(): void {
    room.cinematic?.(-1)
    film.hidden = true
    mode = 'walk'
    show = null
    camera.near = 0.034
    me.zoom = 1
  }

  function filmFrame(dt: number): void {
    const s = show
    if (!s || !room.cinematic) return
    if (!s.first) s.elapsed += dt
    s.first = false
    const t = s.elapsed
    const shot = room.cinematic(t)
    if (!shot) {
      endFilm()
      return
    }
    camera.near = 0.011
    camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2])
    camera.lookAt(shot.look[0], shot.look[1], shot.look[2])
    camera.fov = shot.fov
    camera.updateProjectionMatrix()
    const label = film.firstElementChild
    film.dataset.second = String(Math.floor(t))
    if (label && label.textContent !== shot.caption) label.textContent = shot.caption
    if (level === '8F' && shot.summary) {
      const [phase, rawN] = cue(t, shot.summary)
      const n = Number(rawN ?? -1)
      if (phase !== s.phase || n !== s.cue) {
        if (phase === 'count') audio.play('tick')
        if (phase === 'score') {
          const [kind, arg] = scoreSound(n, shot.summary, s.cue)
          audio.play(kind, arg)
        }
        if (phase === 'result')
          audio.play(shot.summary.index < shot.summary.leader ? 'flop' : 'rank')
        if (phase === 'burst') {
          audio.play('boom')
          audio.play('applause')
        }
        s.phase = phase
        s.cue = n
      }
    } else {
      const cues = [2.28, 5.13, 7.91, 9.37, 10.76, 11.37, 12.26, 13.71]
      const next = cues.filter((v) => v <= t).length - 1
      if (next > s.cue) {
        s.cue = next
        const sounds = ['paper', 'tap', 'paper', 'tap', 'paper', 'paper', 'paper', 'rank'] as const
        audio.play(sounds[next] ?? 'tap')
      }
    }
  }

  function select(key?: string, view?: string): void {
    if (!key || !room || mode === 'ride') return
    if (mode === 'film') {
      if (key === 'skip') endFilm()
      return
    }
    if (key === 'hide') {
      hidden = !hidden
      hud()
      return
    }
    if (key === 'mute') {
      muted = !muted
      audio.mute(muted)
      hud()
      return
    }
    if (app) close()
    audio.play('tap')
    if (key === 'rush') {
      device('rush')
      return
    }
    if (key === 'impact') {
      device('impact')
      return
    }
    if (key === 'press') {
      device('press')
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
    if (Object.hasOwn(floors, key)) {
      ride(key as FloorId)
      return
    }
    if (key === 'play') {
      play()
      return
    }
    if (key === 'guide') {
      if (level === '36F') key = 'sit'
      else {
        walk(destinations[level], lookTargets[level])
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
    if (level !== '36F') return
    if (mode === 'focus') stand()
    if (key === 'rank' && mode === 'seat') {
      device('desktop', 'rank')
      return
    }
    if (key === 'espresso' || key === 'strategy' || key === 'rank') {
      const a = room.signs?.find((x) => x.id === key)
      if (!a?.approach) return
      walk(a.approach, a.point, () => {
        me.look(a.point)
        if (key === 'espresso') {
          me.pitch = -0.22
          room.coffee?.(clock)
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
      room.toggle?.()
      return
    }
    walk(chair, lookTargets[level], () => {
      sit()
      atDesk(key, view)
    })
  }

  // Zero-GC reusable raycast scratch objects.
  const ray = new Raycaster()
  const ground = new Plane(new Vector3(0, 1, 0), 0)
  const hitPoint = new Vector3()
  const pointerNdc = new Vector2()

  function pick(x: number, y: number): string | undefined {
    pointerNdc.set((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight)
    ray.setFromCamera(pointerNdc, camera)
    const hits = ray.intersectObjects(room.targets ?? [], false)
    for (const { object, uv } of hits) {
      const id = String(object.userData.pick ?? '')
      if (id.startsWith('floor-')) {
        if (inside()) return id.slice(6)
        continue
      }
      if (id === 'lift' && inside()) continue
      if (object.userData.wide && uv && uv.y >= 0.062 && uv.y <= 0.193) {
        const key = devices[Math.floor((uv.x * 2432 - 713) / 125)]
        if (key) return key
      }
      if (names[id]) return id
    }
    if (mode !== 'walk') return undefined
    const a = near()
    if (a?.id === 'play') {
      const d = ray.ray.distanceToPoint(hitPoint.set(a.point[0], a.point[1], a.point[2]))
      if (
        (level === '32F' && ray.ray.direction.z < -0.37 && ray.ray.direction.y < 0.32) ||
        d < 0.94
      ) {
        return 'play'
      }
    }
    if (!inside() && ray.ray.direction.z > 0) {
      const t = -me.z / ray.ray.direction.z
      if (
        Math.abs(me.x + t * ray.ray.direction.x) < 1.02 &&
        Math.abs(me.y + t * ray.ray.direction.y - 1.29) < 1.29
      ) {
        return 'lift'
      }
    }
    return undefined
  }

  function clickWorld(x: number, y: number): void {
    if (hidden) {
      hidden = false
      hud()
      return
    }
    const action = pick(x, y)
    if (action) {
      select(action)
      return
    }
    if (mode === 'focus') {
      stand()
      return
    }
    if (mode !== 'walk') return
    ground.constant = 1.64 - me.y
    if (ray.ray.intersectPlane(ground, hitPoint)) {
      const [a, b, c] = room.bounds
      const X = clamp(hitPoint.x, a, b)
      const Z = clamp(hitPoint.z, c, -0.36)
      if (hitPoint.z > 0 && Math.abs(hitPoint.x) < 1.45 && !inside()) {
        goLift()
        return
      }
      if (Math.hypot(X - me.x, Z - me.z) > 0.08) walk([X, Z])
    }
  }

  function interact(): void {
    if (!room || app) return
    if (mode === 'seat' || mode === 'focus') {
      select('stand')
      return
    }
    if (mode !== 'walk') return
    if (me.path.length) {
      me.stop()
      return
    }
    select(inside() ? 'exit' : near()?.id || (me.z > -2.5 ? 'lift' : 'guide'))
  }

  const stick = document.createElement('div')
  stick.id = 'stick'
  stick.innerHTML = '<i></i>'
  stick.hidden = true
  document.body.append(stick)

  let touch: PointerTrack | null = null
  let drag: PointerTrack | null = null
  let tipTime = 0
  const block = (): boolean => !room || Boolean(app) || mode === 'film' || mode === 'ride'

  on(canvas, 'pointerdown', (ev) => {
    const e = ev as PointerEvent
    if (block()) return
    const p: PointerTrack = {
      x: e.clientX,
      y: e.clientY,
      a: e.clientX,
      b: e.clientY,
      id: e.pointerId,
      moved: false,
    }
    canvas.setPointerCapture(e.pointerId)
    bubble.textContent = ''
    if (e.pointerType === 'touch' && p.x < innerWidth * 0.39 && mode === 'walk' && !touch) {
      touch = p
      stick.style.left = `${p.x}px`
      stick.style.top = `${p.y}px`
    } else if (!drag) {
      drag = p
    }
  })

  on(canvas, 'pointermove', (ev) => {
    const e = ev as PointerEvent
    if (block()) return
    const x = e.clientX
    const y = e.clientY
    if (touch?.id === e.pointerId) {
      const a = x - touch.x
      const b = y - touch.y
      const d = Math.max(38, Math.hypot(a, b))
      if (!touch.moved && Math.hypot(a, b) < 6) return
      touch.moved = true
      me.strafe = a / d
      me.forward = -b / d
      stick.hidden = false
      const knob = stick.firstElementChild as HTMLElement | null
      if (knob) knob.style.transform = `translate(${(38 * a) / d}px,${(38 * b) / d}px)`
    } else if (drag?.id === e.pointerId) {
      if (!drag.moved && Math.hypot(drag.a - x, drag.b - y) < 4) return
      if (me.path.length) me.stop()
      drag.moved = true
      const f = ((e.pointerType === 'touch' ? 2.42 : 2.59) * me.zoom) / Math.min(1040, innerHeight)
      me.turn((x - drag.x) * f, (y - drag.y) * f)
      if (mode === 'seat') me.yaw = clamp(me.yaw, -1.53, 1.53)
      drag.x = x
      drag.y = y
    } else if (!drag && !hidden && e.pointerType === 'mouse' && performance.now() - tipTime > 45) {
      tipTime = performance.now()
      const id = pick(x, y)
      const hoverLabels: Record<string, string> = {
        play: room.action?.name ?? '',
        lab: '训练中心',
        news: '邮件',
        price: '定价',
        finance: '财务',
        release: '发布',
        x: '查看 X',
      }
      bubble.textContent = (id && (names[id] || floors[id as FloorId] || hoverLabels[id])) || ''
      bubble.style.left = `${Math.min(x + 15, innerWidth - 115)}px`
      bubble.style.top = `${Math.min(y + 15, innerHeight - 53)}px`
      canvas.style.cursor = id ? 'pointer' : 'grab'
    }
  })

  on(canvas, 'pointerleave', () => {
    bubble.textContent = ''
  })

  function release(ev: Event): void {
    const e = ev as PointerEvent
    const p = e.pointerId === touch?.id ? touch : e.pointerId === drag?.id ? drag : null
    if (!p) return
    if (p === touch) {
      touch = null
      me.forward = me.strafe = 0
      stick.hidden = true
    } else {
      drag = null
    }
    if (e.type === 'pointerup' && !block() && !p.moved) clickWorld(e.clientX, e.clientY)
  }
  for (const event of ['pointercancel', 'pointerup', 'lostpointercapture'])
    on(canvas, event, release)

  on(
    canvas,
    'wheel',
    (ev) => {
      const e = ev as WheelEvent
      if (!block()) {
        e.preventDefault()
        me.zoom = clamp(me.zoom + e.deltaY * 0.00072, 0.437, 1.28)
      }
    },
    { passive: false },
  )

  const onButton = (e: Event) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-id]')
    select(el?.dataset.id)
  }
  on(nav, 'click', onButton)
  on(film, 'click', onButton)
  on(pane, 'click', (e) => {
    if (e.target === pane) close()
  })
  on(
    pane,
    'click',
    (e) => {
      const b = (e.target as Element | null)?.closest<HTMLElement>('[data-do]')
      if (!b) return
      if (/^(ask:|confirm:|plan:|adjust:|open:advance|price$)/.test(b.dataset.do || '')) {
        e.stopPropagation()
        hint(previewNotice)
      }
    },
    { capture: true },
  )
  on(document, 'pointerdown', () => audio.unlock(), { capture: true })
  on(window, 'keydown', (ev) => {
    const e = ev as KeyboardEvent
    if (!room || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    audio.unlock()
    if (rush) return
    const key = e.key.toLowerCase()
    if (key === 'escape') {
      if (app) close()
      else if (mode === 'film') endFilm()
      else if (hidden) select('hide')
      else if (mode === 'seat' || mode === 'focus') stand()
      else if (mode === 'walk') me.stop()
      return
    }
    if (block()) return
    if (!e.repeat) {
      if (key === 'q' && level === '36F' && !inside()) return select('rush')
      if (key === 'i' && (level === '36F' || level === '8F') && !inside()) return select('impact')
      if (key === 'n' && level === '36F' && !inside()) return select('press')
      if (key === 'h') return select('hide')
      if (key === 'e') return interact()
      if (key === '0') {
        me.zoom = 1
        return
      }
      if (level === '36F' && !inside() && (key === 'c' || key === 'x')) {
        return select(key === 'c' ? 'desktop' : 'phone')
      }
      if (inside() && /^[1-4]$/.test(key)) {
        return select((Object.keys(floors) as FloorId[])[Number(key) - 1])
      }
    }
    if (
      ['w', 'a', 's', 'd', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)
    ) {
      e.preventDefault()
      if (mode === 'seat' || mode === 'focus') stand()
      me.keys.add(key)
    }
  })
  on(window, 'keyup', (ev) => me.keys.delete((ev as KeyboardEvent).key.toLowerCase()))
  on(window, 'blur', () => {
    me.keys.clear()
    me.strafe = me.forward = 0
    drag = touch = null
    stick.hidden = true
  })

  // Load GLB models, PBR maps, and HDRI environment from compiled assets manifest.
  lib = await assets.loadBundle(gameRenderer.renderer, {
    anisotropy: quality.preset.anisotropy,
    onProgress: (k) => {
      progress.value = k * 0.85
      loading.textContent = `载入总部　${Math.floor(k * 85)}%`
    },
  })

  lift = elevator(lib.materials)
  dock('36F')
  Object.assign(me, { x: -2.842, y: 1.64, z: -5.195 })
  me.look([innerWidth / innerHeight < 1.1 ? -1.384 : -1.749, 1.345, -9.77])

  loading.textContent = '正在预热 WebGPU 管线'
  progress.value = 0.94
  postPipeline = new PostPipeline(gameRenderer.renderer, room.scene, camera, quality.preset)
  await gameRenderer.warmup(room.scene, camera)
  progress.value = 1

  const unsubQuality = quality.onChange((preset) => {
    gameRenderer.applyQuality(preset)
    postPipeline?.applyQuality(preset)
    for (const r of rooms.values()) {
      r.setFloorReflection?.(preset.floorReflection)
    }
  })

  if (
    document.body.dataset.start === 'rush' ||
    location.hash === '#rush' ||
    params.get('mode') === 'rush'
  ) {
    device('rush')
  }

  const foot = () => audio.play('step', level === 'B3' || inside())

  const loop = new FixedLoop(
    {
      onFixedUpdate: (fixedDt) => {
        if (rush || app) return
        clock += fixedDt
        if (mode === 'walk') {
          const nearDoor = me.z > -0.86 || (me.z > -2.87 && Math.abs(me.x) < 1.73)
          if (nearDoor !== approaching) {
            approaching = nearDoor
            if (door === 0 || door === 1) audio.play('slide')
          }
          door = clamp(door + (nearDoor ? 1 : -1) * fixedDt * 1.24, 0, 1)
          me.tick(room, fixedDt, door, foot)
        } else if (mode === 'ride') {
          transit(fixedDt)
        }
        const volume =
          level === 'B3' ? (me.z > -0.8 ? door * 0.19 : 0.266 + Math.min(0.734, -me.z * 0.021)) : 0
        audio.ventilation(volume)
        lift.open(door)
        room.update(clock, fixedDt)
        if (mode === 'film') filmFrame(fixedDt)
      },
      onRender: (_frameDt, _alpha, nowMs) => {
        if (rush) {
          camera.near = 0.011
          const { shot, space, floor } = rush.frame(nowMs)
          if (shot) {
            camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2])
            camera.lookAt(shot.look[0], shot.look[1], shot.look[2])
            camera.fov = shot.fov
            camera.updateProjectionMatrix()
          }
          postPipeline?.render(space.scene, camera, floor)
        } else if (!app) {
          if (mode !== 'film') {
            const portrait = clamp(1.33 - camera.aspect, 0, 1)
            const fov =
              mode === 'seat'
                ? 54 + 43 * portrait
                : mode === 'focus'
                  ? 49 + 42 * portrait
                  : 61 + 26 * portrait
            me.positionCamera(fov, mode !== 'walk')
            if (chairMove) {
              const alpha = 1 - ease((clock - chairMove.start) / 0.548)
              camera.position.lerp(chairMove.point, alpha)
              camera.quaternion.slerp(chairMove.q, alpha)
              camera.fov = MathUtils.lerp(camera.fov, chairMove.angle, alpha)
              camera.updateProjectionMatrix()
              if (alpha < 0.002) {
                if (room.chair) room.chair.visible = mode !== 'seat'
                chairMove = null
              }
            }
          }
          hud()
          postPipeline?.render(room.scene, camera, level)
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
      getFloor: () => level,
      onSelectFloor: (fid) => {
        if (Object.hasOwn(floors, fid)) {
          dock(fid as FloorId)
          Object.assign(me, { x: 0, y: 1.64, z: -1.8 })
          me.look(lookTargets[fid as FloorId])
          lastUI = ''
          hud()
        }
      },
    })
  }

  loop.start()
  loop.tick(performance.now())
  if (!app && params.get('mode') === 'x') device('phone')
  boot.hidden = true
  gameRenderer.setAnimationLoop((timeMs) => loop.tick(timeMs))

  return {
    dispose() {
      loop.stop()
      unsubQuality()
      ctrl.abort()
      clearTimeout(noticeTimer)
      close()
      debugOverlay?.dispose()
      postPipeline?.dispose()
      for (const r of rooms.values()) disposeObject3D(r.scene)
      rooms.clear()
      disposeObject3D(lift.root)
      assets.dispose()
      audio.dispose()
      stick.remove()
      gameRenderer.dispose()
    },
  }
}
