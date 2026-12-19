import {
  MathUtils,
  type PerspectiveCamera,
  Plane,
  type Quaternion,
  type Ray,
  Raycaster,
  Vector2,
  Vector3,
} from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { icon } from '../../ui/interface'
import type { StandingEntry } from '../simulation/impact'
import {
  type ElevatorHandle,
  elevatorTrip,
  type FloorId,
  floors,
  type TripStep,
} from '../world/lift'
import type { FloorRoom } from '../world/types'
import { type Point2, type Point3, player } from '../world/walk'
import { createBoard } from './rushBoard'
import { createGPU, createTrain } from './rushCluster'
import { type ConsoleSelection, createConsole } from './rushConsole'
import { createCooling } from './rushCooling'
import {
  advanceRush,
  beats,
  coolingFee,
  launchTarget,
  money,
  opponent,
  type RushBeatKey,
  type RushDeviceHandle,
  type RushReport,
  type RushState,
  rushBoard,
  settleCooling,
} from './rushModel'
import { createPhone } from './rushPhone'

type StationStep = Exclude<RushBeatKey, 'channel'> | 'cooling'

const names: Record<StationStep, string> = {
  cooling: '冷却区 · 压力表',
  pledge: '办公桌 · 手机',
  gpu: 'A1 · GPU 开关',
  train: 'B1 · 调度杆',
  board: '会议桌 · 合同',
  price: '导播台 · 发布',
}

const keys: Record<StationStep, string> = {
  cooling: '空格 / E 锁定压力',
  pledge: '← → 调整　E 发帖',
  gpu: '1 / 2 / 3 切换',
  train: '← → 调度　E 执行',
  board: '← → 选择　E 确认',
  price: '← → 调价　1 / 2 / 3 选台　E 确认',
}

const path: readonly FloorId[] = ['36F', 'B3', '32F', '8F']
const pad = (v: number): string => String(v).padStart(2, '0')
const { clamp, smoothstep, lerp } = MathUtils
const floorPoint: Point3 = [0, 1.42, 0]
const exitPoint: Point3 = [0, 1.51, -0.42]
const vec = new Vector3()
const ndc = new Vector2()
const plane = new Plane(new Vector3(0, 1, 0), 0)
const setText = (el: Element | null, text: string): void => {
  if (el && el.textContent !== text) el.textContent = text
}
const loc = (v: readonly [number, number], x: number, z: number): number =>
  Math.hypot(v[0] - x, v[1] - z)

export interface PlayTowerOptions {
  room: (id: FloorId) => FloorRoom
  camera: PerspectiveCamera
  lift: ElevatorHandle
  sound: SoundPlayer
  fan: (v: number) => void
  isMuted: () => boolean
  quiet: boolean
  state: RushState
  prior: RushReport | null
  finish: (locked: RushState, checkpoint: RushState) => void
  miss: (state: RushState) => void
}

export interface PlayTowerHandle {
  command(action: string): void
  frame(seconds: number): { space: FloorRoom; floor: FloorId } | undefined
  destroy(): void
  key(k: string): void
  back(): boolean
  pause(flag: boolean): void
}

interface PointerTrack {
  id: number
  x: number
  y: number
  moved?: boolean
}

interface BlendState {
  start: number
  eye: Vector3
  orientation: Quaternion
  fov: number
}

export function playTower(host: HTMLElement, opts: PlayTowerOptions): PlayTowerHandle {
  const { room, camera, lift, sound, fan, isMuted, quiet, state, prior, finish, miss } = opts
  const me = player(camera)
  const ray = new Raycaster()
  const office = room('36F')
  const ctrl = new AbortController()
  const on = <K extends keyof HTMLElementEventMap>(
    node: EventTarget,
    type: K | string,
    fn: (e: Event) => void,
  ) => node.addEventListener(type, fn, { signal: ctrl.signal })
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => host.querySelector<T>(q)!

  const newStart = !prior
  let floor: FloorId = '36F'
  let space: FloorRoom = office
  let step: StationStep = 'pledge'
  let goal: FloorId = '36F'
  let station: RushDeviceHandle | null = null
  let leader: StandingEntry = launchTarget(state)
  let s: RushState = state
  let phase: 'walk' | 'focus' | 'ride' = 'walk'
  let trip: ((dt: number) => TripStep) | null = null
  let door = 0
  let atDoor = false
  let t = 0
  let time = prior ? 60 : 300
  let paused = false
  let closed = false
  let blend: BlendState | null = null
  let toastEnd = 0
  let lastSec = 0
  let drag: PointerTrack | null = null
  let stick: PointerTrack | null = null
  let press: number | null = null
  let coffeeTime = 0

  const inCab = (): boolean => me.z > 0.66
  const ready = (): boolean => phase === 'focus' && !blend
  const canCoffee = (): boolean => floor === '36F' && !s.coffee && !inCab() && !coffeeTime
  const canCool = (): boolean =>
    floor === 'B3' && s.step === 3 && !s.cooling && !inCab() && !station
  const hardware = new Map<StationStep, RushDeviceHandle>()
  const point = (): Point3 => (station ? station.point : floorPoint)
  const coffee = office.actions?.find((o) => o.id === 'espresso')
  const plate: Partial<Record<FloorId, Point3>> = {}
  for (const child of lift.root.children) {
    const action = child.userData.action as string | undefined
    if (action?.startsWith('floor-')) {
      plate[action.slice(6) as FloorId] = child.position.toArray() as Point3
    }
  }

  host.innerHTML = `<div class="rs-field">
   <div class="rs-top">
    <div class="rs-watch"><b></b><span></span></div>
    <div class="rs-track">${path.map((id) => `<span>${id}</span>`).join('')}</div>
    <div class="rs-bank"></div>
    <button data-r="mute" aria-label="${isMuted() ? '打开声音' : '静音'}">${icon(isMuted() ? 'silent' : 'volume')}</button>
    <button data-r="pause" aria-label="暂停">${icon('pause')}</button>
   </div>
   <div class="rs-signal" role="status" hidden></div>
   <div class="rs-objective"><b></b><span></span></div>
   <button data-r="target" class="rs-pin"><span></span><i></i></button>
   <button data-r="coffee" class="rs-coffee" hidden>☕　咖啡机　<span>抢卡时间 +50%</span></button>
   <button data-r="cold" class="rs-coffee" hidden>❄　去液冷区　<span>推理成本 $5 → $3</span></button>
   <div class="rs-bottom">
     <small class="rs-keys"></small>
     <div class="rs-guide"></div>
     <button data-r="act" class="rs-act"></button>
   </div>
   <div class="rs-stick" hidden><i></i></div>
 </div>`

  const field = $('.rs-field')
  const pin = $('.rs-pin')
  const guide = $('.rs-guide')
  const action = $('.rs-act')
  const watch = $('.rs-watch b')
  const locationEl = $('.rs-watch span')
  const task = $('.rs-objective b')
  const metrics = $('.rs-objective span')
  const signal = $('.rs-signal')
  const tip = $('.rs-keys')
  const drink = $('[data-r=coffee]')
  const cold = $('[data-r=cold]')
  const joystick = $('.rs-stick')
  const track = Array.from(host.querySelectorAll<HTMLElement>('.rs-track span'))

  function tell(text: string, duration = 4): void {
    setText(signal, text)
    signal.hidden = false
    toastEnd = t + duration
  }

  function mode(name: 'walk' | 'focus' | 'ride'): void {
    phase = name
    host.dataset.phase = name
    host.dataset.ready = 'false'
  }

  function createStation(kind: StationStep): RushDeviceHandle {
    switch (kind) {
      case 'pledge':
        return createPhone({ space, state: s, sound, done: (v) => accept(v) })
      case 'gpu':
        return createGPU({ space, state: s, sound, done: (v) => accept(v) })
      case 'train':
        return createTrain({ space, state: s, sound, done: (v) => accept(v) })
      case 'cooling':
        return createCooling({ space, state: s, sound, done: (v) => accept(v) })
      case 'board':
        return createBoard({ space, state: s, sound, done: (v) => accept(v) })
      case 'price':
        return createConsole({ space, state: s, sound, done: (v) => accept(v) })
    }
  }

  function mount(): void {
    if (floor !== goal) return
    if (floor === 'B3' && !hardware.has('cooling')) {
      hardware.set('cooling', createStation('cooling'))
      hardware.set('train', createStation('train'))
    }
    if (!hardware.has(step)) {
      hardware.set(step, createStation(step))
    }
    station = hardware.get(step) ?? null
  }

  function cleanupFloor(): void {
    for (const device of hardware.values()) device.destroy()
    hardware.clear()
    station = null
  }

  function dock(id: FloorId): void {
    cleanupFloor()
    floor = id
    space = room(id)
    space.scene.add(lift.root)
    lift.set(id)
    host.dataset.floor = id
    mount()
  }

  function mission(): void {
    const beat = beats[s.step]!
    step = beat[0] as StationStep
    goal = beat[1]
    host.dataset.beat = step
    leader = launchTarget(s)
    office.scene.userData.rushBoard = rushBoard(s)
    setText($('.rs-bank'), money(s.cash))
    const goalIndex = path.indexOf(goal)
    track.forEach((el, i) => {
      el.className = i === goalIndex ? 'active' : i < goalIndex ? 'complete' : ''
    })
    setText(
      metrics,
      `智能 ${s.intelligence}${s.pledge ? ` / 承诺 ${s.pledge}` : ''}　好评 ${s.sentiment}%　榜首 ${leader.index.toFixed(1)}`,
    )
    mount()
  }

  function transition(): void {
    if (quiet) return
    blend = {
      start: t,
      eye: camera.position.clone(),
      orientation: camera.quaternion.clone(),
      fov: camera.fov,
    }
  }

  function resetInput(): void {
    if (press != null) station?.pointer('cancel', ray.ray)
    press = null
    drag = null
    stick = null
    joystick.hidden = true
    me.strafe = 0
    me.forward = 0
    me.keys.clear()
  }

  function focus(): void {
    if (!station || phase !== 'walk' || loc(station.approach, me.x, me.z) > 1.14) return
    resetInput()
    me.stop()
    me.zoom = 1
    me.look(station.point)
    transition()
    mode('focus')
    sound('tap')
  }

  function leave(): void {
    resetInput()
    me.pitch = Math.max(-0.29, me.pitch)
    transition()
    mode('walk')
    if (step === 'cooling') {
      station = null
      mission()
    }
  }

  function accept(value: number | ConsoleSelection): void {
    if (closed || phase !== 'focus' || paused) return
    const id = step
    if (id === 'price' && typeof value === 'object') {
      const locked = advanceRush(advanceRush(s, value.price), value.channel)
      finish(locked, s)
      return
    }
    const numValue = typeof value === 'number' ? value : 0
    if (id === 'cooling') {
      s = settleCooling(s, numValue)
      leave()
      tell(
        `液冷合约 −2.4 亿美元　·　命中 ${numValue}/3　·　${numValue >= 2 ? '推理成本降至 $3' : '成本仍为 $5'}`,
        5,
      )
      sound(numValue >= 2 ? 'rank' : 'drop')
      return
    }
    const old = s
    s = advanceRush(s, numValue)
    leave()
    station = null
    mission()
    if (id === 'pledge') {
      tell(
        s.pledge
          ? `投资人已截图　·　授信到账 ${money(s.cash - old.cash)}　·　目标 ${s.pledge}`
          : '实测已发出　·　公信力 +8　好评 +4',
      )
    } else if (id === 'gpu') {
      tell(
        `接通 ${s.hits} / 3 组 GPU　·　智能 ${s.intelligence}${s.pledge > s.intelligence ? `　离承诺还差 ${s.pledge - s.intelligence} 分` : ''}`,
        3.5,
      )
    } else if (id === 'train') {
      const rival = opponent(s)
      const msg = s.pledge
        ? s.pledge <= s.intelligence
          ? '兑现预告，好评 +8'
          : `失约，将扣 ${Math.min(12, 2 * (s.pledge - s.intelligence))} 分`
        : `智能 ${s.intelligence}`
      tell(`${msg}　·　${rival.name} ${rival.tag}，榜首升至 ${leader.index.toFixed(1)}`, 6)
    } else if (id === 'board') {
      const msgs = [
        '到账 10 亿美元　·　未登顶退还 16 亿',
        '到账 4.5 亿美元　·　单价超过 $8 退还 7 亿',
        '保留控制权　·　公信力 +9　满意度 +5',
      ]
      tell(msgs[numValue] ?? '')
    }
    sound(id === 'train' ? 'drop' : 'rank')
  }

  function walkTo(dest: Point2, look?: Point3 | null, done?: (() => void) | null): void {
    me.stop()
    me.zoom = 1
    me.go(space, dest, look ?? null, done ?? null)
  }

  function useLift(): void {
    walkTo([0, 1.96], exitPoint, () =>
      me.look(camera.aspect < 1 ? [0.87, 1.48, -0.18] : [0.39, 1.48, -0.18]),
    )
  }

  function ride(id: FloorId): void {
    if (!inCab() || phase !== 'walk' || !floors[id]) return
    if (id === floor) {
      walkTo([0, -1.79], point())
      return
    }
    resetInput()
    trip = elevatorTrip(me, floor, id, lift, dock, sound)
    mode('ride')
  }

  function next(): void {
    if (phase !== 'walk' || coffeeTime) return
    if (!station) {
      if (inCab()) ride(goal)
      else useLift()
    } else if (loc(station.approach, me.x, me.z) < 0.92) {
      focus()
    } else {
      walkTo(station.approach, station.point, focus)
    }
  }

  function brew(): void {
    if (phase !== 'walk' || !canCoffee() || !coffee?.approach) return
    walkTo(coffee.approach, coffee.point, () => {
      me.look(coffee.point)
      me.pitch = -0.22
      me.stop()
      office.coffee?.(t)
      coffeeTime = t + 2.85
      sound('steam')
    })
  }

  function goCool(): void {
    if (!canCool() || phase !== 'walk') return
    const unit = hardware.get('cooling')
    if (!unit) return
    walkTo(unit.approach, unit.point, () => {
      step = 'cooling'
      host.dataset.beat = step
      station = unit
      focus()
    })
  }

  function command(id: string): void {
    if (paused || closed) return
    if (id === 'target') next()
    if (id === 'coffee') brew()
    if (id === 'cold') goCool()
    if (id === 'act') {
      if (ready() && !station?.running) leave()
      else if (phase === 'walk' && me.path.length) me.stop()
      else next()
    }
  }

  const getRay = (e: PointerEvent): Ray => {
    ndc.set((e.clientX * 2) / innerWidth - 1, 1 - (e.clientY * 2) / innerHeight)
    ray.setFromCamera(ndc, camera)
    return ray.ray
  }

  function click(e: PointerEvent): void {
    const line = getRay(e)
    if (inCab()) {
      for (const hit of ray.intersectObject(lift.root, true)) {
        const id = hit.object.parent?.userData.action as string | undefined
        if (id?.startsWith('floor-')) {
          const target = id.slice(6) as FloorId
          if (target === goal) ride(target)
          else tell(`发布专梯　·　下一站 ${goal} ${floors[goal]}`, 2.2)
          return
        }
      }
    }
    const coolingStation = hardware.get('cooling')
    if (
      canCool() &&
      coolingStation &&
      line.distanceToPoint(vec.set(...coolingStation.point)) < 0.72
    ) {
      goCool()
      return
    }
    if (canCoffee() && coffee && line.distanceToPoint(vec.set(...coffee.point)) < 0.55) {
      brew()
      return
    }
    if (
      line.distanceToPoint(vec.set(...point())) <
      (station?.approach ? (step === 'pledge' ? 0.52 : 0.82) : 1.17)
    ) {
      next()
      return
    }
    plane.constant = 1.64 - me.y
    if (line.intersectPlane(plane, vec)) {
      if (!station && vec.z > 0 && Math.abs(vec.x) < 1.4 && !inCab()) {
        useLift()
        return
      }
      const [left, right, back] = space.bounds
      walkTo([clamp(vec.x, left, right), clamp(vec.z, back, -0.36)])
    }
  }

  function key(k: string): void {
    if (phase === 'focus') {
      if (ready()) station?.key(k)
      return
    }
    if (phase !== 'walk' || coffeeTime) return
    if (k === 'e' || k === 'enter' || k === ' ') command('act')
    if (k === 'c') {
      if (canCool()) goCool()
      else brew()
    }
    if (k === '0') me.zoom = 1
    if (
      inCab() &&
      /^[1-4]$/.test(k) &&
      (Object.keys(floors) as FloorId[])[Number(k) - 1] === goal
    ) {
      ride(goal)
    }
    if (
      ['w', 'a', 's', 'd', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)
    ) {
      me.keys.add(k)
    }
  }

  on(window, 'keyup', (e) => me.keys.delete((e as KeyboardEvent).key.toLowerCase()))
  on(window, 'blur', resetInput)
  on(field, 'wheel', (e) => {
    if (phase === 'walk' && !paused) {
      me.zoom = clamp(me.zoom + (e as WheelEvent).deltaY * 0.0007, 0.53, 1.21)
    }
  })
  on(field, 'pointerdown', (ev) => {
    const e = ev as PointerEvent
    if (paused || coffeeTime || (e.target as Element | null)?.closest('button') || e.button !== 0)
      return
    if ((phase === 'focus' && (!ready() || press != null)) || phase === 'ride') return
    field.setPointerCapture(e.pointerId)
    if (ready()) {
      press = e.pointerId
      station?.pointer('down', getRay(e))
      return
    }
    const p: PointerTrack = { id: e.pointerId, x: e.clientX, y: e.clientY }
    if (e.pointerType === 'touch' && p.x < innerWidth * 0.39 && !stick) {
      stick = p
      joystick.style.left = `${p.x}px`
      joystick.style.top = `${p.y}px`
    } else if (!drag) {
      drag = p
    }
  })
  on(field, 'pointermove', (ev) => {
    const e = ev as PointerEvent
    if (paused || coffeeTime) return
    if (ready() && (press === e.pointerId || (press == null && e.pointerType === 'mouse'))) {
      station?.pointer('move', getRay(e))
      return
    }
    const p = stick?.id === e.pointerId ? stick : drag?.id === e.pointerId ? drag : null
    if (!p || phase !== 'walk') return
    const x = e.clientX - p.x
    const y = e.clientY - p.y
    const d = Math.hypot(x, y)
    if (!p.moved && d < 5) return
    p.moved = true
    if (me.path.length) me.stop()
    if (stick === p) {
      me.strafe = x / Math.max(38, d)
      me.forward = -y / Math.max(38, d)
      joystick.hidden = false
      const knob = joystick.firstElementChild as HTMLElement | null
      if (knob) knob.style.transform = `translate(${me.strafe * 38}px,${-me.forward * 38}px)`
    } else {
      const f = (2.58 * me.zoom) / Math.min(1040, innerHeight)
      me.turn(x * f, y * f)
      p.x = e.clientX
      p.y = e.clientY
    }
  })

  function up(ev: Event): void {
    const e = ev as PointerEvent
    const ok = e.type === 'pointerup' && !paused
    if (press === e.pointerId) {
      press = null
      if (ready()) station?.pointer(ok ? 'up' : 'cancel', getRay(e))
      return
    }
    const p = e.pointerId === stick?.id ? stick : e.pointerId === drag?.id ? drag : null
    if (!p) return
    if (p === stick) {
      stick = null
      me.strafe = 0
      me.forward = 0
      joystick.hidden = true
    } else {
      drag = null
    }
    if (ok && !p.moved && phase === 'walk' && !coffeeTime) click(e)
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    on(field, event, up)

  function waypoint(): void {
    const cabin = !station && inCab()
    const p = cabin ? (plate[goal] ?? floorPoint) : point()
    const d = Math.hypot(me.x - p[0], me.z - p[2])
    vec.set(p[0], p[1], p[2]).applyMatrix4(camera.matrixWorldInverse)
    const behind = vec.z >= -0.12
    const left = vec.x < 0
    vec.applyMatrix4(camera.projectionMatrix)
    const gutter = Math.min(105, innerWidth * 0.28)
    const x = behind ? (left ? 0 : innerWidth) : (1 + vec.x) * innerWidth * 0.5
    const y = behind ? innerHeight * 0.54 : (1 - vec.y) * innerHeight * 0.5
    const label = station ? names[step] : cabin ? `按 ${goal}` : `电梯 · ${goal}`
    const edge = x < gutter ? -1 : x > innerWidth - gutter ? 1 : 0
    pin.style.left = `${clamp(x, gutter, innerWidth - gutter)}px`
    pin.style.top = `${clamp(y, Math.min(193, innerHeight * 0.46), innerHeight - 101)}px`
    setText(
      pin.firstElementChild,
      `${edge < 0 ? '‹　' : ''}${label}${cabin ? '' : `　${d.toFixed(1)} m`}${edge > 0 ? '　›' : ''}`,
    )
  }

  function hud(): void {
    const seconds = Math.max(0, Math.ceil(time))
    const walking = phase === 'walk'
    const cabin = inCab()
    const moving = me.path.length > 0
    if (seconds !== lastSec) {
      lastSec = seconds
      setText(watch, `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`)
      watch.classList.toggle('low', seconds <= 30)
      if (seconds <= 10 && !paused) sound('tick')
    }
    host.dataset.walking = String(moving)
    host.dataset.cabin = String(cabin)
    host.dataset.ready = String(ready())
    setText(locationEl, phase === 'ride' ? '专梯' : `${floor}　${floors[floor]}`)
    signal.hidden = t >= toastEnd || phase === 'focus'
    pin.hidden = !walking || Boolean(coffeeTime) || moving
    cold.hidden = !walking || !canCool() || moving
    drink.hidden = !walking || !canCoffee() || moving
    if (!pin.hidden) waypoint()
    const title = station ? names[step] : `前往 ${goal}　${names[step]}`
    setText(task, title)
    const movingCab = phase === 'ride'
    setText(
      tip,
      phase === 'focus' ? keys[step] : movingCab ? '' : 'WASD 移动　拖动环视　点击地面行走',
    )
    const help =
      phase === 'focus'
        ? (station?.hint() ?? '')
        : movingCab
          ? `${goal}　${floors[goal]}　·　${beats[s.step]![2]}`
          : coffeeTime
            ? '正在萃取双份浓缩…'
            : moving
              ? '行走中　·　拖动视角可接管'
              : cabin && !station
                ? `按下轿厢内的 ${goal} 键`
                : station
                  ? '点击金色标记走近设备'
                  : `乘电梯去 ${goal} ${floors[goal]}`
    setText(guide, help)
    action.hidden = movingCab || Boolean(coffeeTime) || Boolean(station?.running)
    const act =
      phase === 'focus'
        ? '退后'
        : moving
          ? '停止'
          : station
            ? loc(station.approach, me.x, me.z) < 0.92
              ? '操作'
              : '走近'
            : cabin
              ? `按 ${goal}`
              : '去电梯'
    if (action.dataset.act !== act) {
      action.dataset.act = act
      action.innerHTML = `<kbd>${phase === 'focus' ? 'Esc' : 'E'}</kbd>${act}`
    }
  }

  function update(dt: number): void {
    t += dt
    if (phase === 'ride' && trip) {
      const progress = trip(dt)
      door = progress.door
      if (progress.arrived) {
        mode('walk')
        trip = null
        walkTo([0, -1.79], point())
      }
    } else if (phase === 'walk') {
      const near = me.z > -0.86 || (me.z > -2.87 && Math.abs(me.x) < 1.73)
      if (near !== atDoor) {
        atDoor = near
        if (door === 0 || door === 1) sound('slide')
      }
      door = clamp(door + (near ? 1 : -1) * dt * 1.24, 0, 1)
      me.tick(space, dt, door, () => sound('step', floor === 'B3' || inCab()))
      if (coffeeTime && t >= coffeeTime) {
        coffeeTime = 0
        s = { ...s, coffee: true }
        tell('双份浓缩　·　B3 每组 GPU 的抢卡时间延长 50%')
        sound('rank')
      }
    } else if (ready()) {
      station?.tick(t, dt)
    }
    if (closed) return
    lift.open(door)
    fan(floor === 'B3' ? (me.z > -0.8 ? door * 0.19 : 0.28 + Math.min(0.72, -me.z * 0.021)) : 0)
    space.update(t, dt, s.company)
  }

  function frame(seconds: number): { space: FloorRoom; floor: FloorId } | undefined {
    if (!paused) {
      time -= seconds
      if (time <= 0) {
        miss(station?.running ? { ...s, cash: s.cash - coolingFee } : s)
        return undefined
      }
      let left = Math.min(0.45, seconds)
      while (left > 0 && !closed) {
        const dt = Math.min(left, 0.085)
        update(dt)
        left -= dt
      }
    }
    if (closed) return undefined
    if (phase === 'focus' && station) {
      const shot = station.view(camera.aspect)
      camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2])
      camera.lookAt(shot.look[0], shot.look[1], shot.look[2])
      camera.fov = shot.fov
    } else {
      me.positionCamera(61 + 26 * clamp(1.33 - camera.aspect, 0, 1), phase !== 'walk')
    }
    if (blend) {
      const a = 1 - smoothstep(t - blend.start, 0, 0.49)
      camera.position.lerp(blend.eye, a)
      camera.quaternion.slerp(blend.orientation, a)
      camera.fov = lerp(camera.fov, blend.fov, a)
      if (a === 0) blend = null
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    hud()
    return { space, floor }
  }

  function destroy(): void {
    closed = true
    ctrl.abort()
    resetInput()
    me.stop()
    cleanupFloor()
    fan(0)
    delete office.scene.userData.rushBoard
  }

  mode('walk')
  mission()
  if (newStart) {
    dock('36F')
    Object.assign(me, { x: -2.842, y: 1.64, z: -5.195 })
    me.look([-1.47, 1.3, -9.6])
  } else {
    dock('8F')
    const activeStation = hardware.get(step)
    if (activeStation) {
      const [x, z] = activeStation.approach
      Object.assign(me, { x, z, y: 1.64 + (space.height?.(x, z) ?? 0) })
      me.look(activeStation.point)
      focus()
      blend = null
    }
  }

  return {
    command,
    frame,
    destroy,
    key,
    back() {
      if (phase !== 'focus' || station?.running) return false
      leave()
      return true
    },
    pause(flag: boolean) {
      paused = flag
      resetInput()
      if (flag) fan(0)
    },
  }
}
