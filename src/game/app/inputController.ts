import { MathUtils, type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three/webgpu'
import { type FloorId, floors } from '../world/lift'
import type { FloorRoom, RoomSign } from '../world/types'
import type { PlayerController, Point2 } from '../world/walk'

const DEVICES = ['lab', 'finance', 'price', 'rank', 'release', 'news', 'calendar', 'x'] as const

const ACTION_NAMES: Readonly<Record<string, string>> = {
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

// Module-level hover label map to avoid allocating a fresh object on every pointermove.
const HOVER_LABELS: Readonly<Record<string, string>> = {
  lab: '训练中心',
  news: '邮件',
  price: '定价',
  finance: '财务',
  release: '发布',
  x: '查看 X',
}

const MOVEMENT_KEYS = new Set([
  'w',
  'a',
  's',
  'd',
  'shift',
  'arrowup',
  'arrowdown',
  'arrowleft',
  'arrowright',
])

const FLOOR_KEYS = Object.keys(floors) as FloorId[]

interface PointerTrack {
  x: number
  y: number
  a: number
  b: number
  id: number
  moved: boolean
}

export interface InputControllerDeps {
  canvas: HTMLCanvasElement
  nav: HTMLElement
  film: HTMLElement
  pane: HTMLElement
  bubble: HTMLElement
  camera: PerspectiveCamera
  player: PlayerController
  getRoom: () => FloorRoom | null
  getLevel: () => FloorId
  getMode: () => 'walk' | 'seat' | 'focus' | 'ride' | 'film'
  isHidden: () => boolean
  isOverlayActive: () => boolean
  inside: () => boolean
  near: () => RoomSign | undefined
  onSelect: (key?: string, view?: string) => void
  onCloseOverlay: () => void
  onEndFilm: () => void
  onStand: () => void
  onUnhide: () => void
  onWalk: (point: Point2) => void
  onGoLift: () => void
  onInteract: () => void
  onUnlockAudio: () => void
  onPreviewNotice: () => void
}

export class InputController {
  private readonly deps: InputControllerDeps
  private readonly ctrl = new AbortController()
  private readonly stick: HTMLDivElement
  private readonly ray = new Raycaster()
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0)
  private readonly hitPoint = new Vector3()
  private readonly pointerNdc = new Vector2()

  private touch: PointerTrack | null = null
  private drag: PointerTrack | null = null
  private tipTime = 0

  constructor(deps: InputControllerDeps) {
    this.deps = deps
    this.stick = document.createElement('div')
    this.stick.id = 'stick'
    this.stick.innerHTML = '<i></i>'
    this.stick.hidden = true
    document.body.append(this.stick)

    this.bindEvents()
  }

  private on(
    target: EventTarget,
    event: string,
    fn: (e: Event) => void,
    opts?: AddEventListenerOptions,
  ): void {
    target.addEventListener(event, fn, { ...opts, signal: this.ctrl.signal })
  }

  private isBlocked(): boolean {
    const mode = this.deps.getMode()
    return !this.deps.getRoom() || this.deps.isOverlayActive() || mode === 'film' || mode === 'ride'
  }

  private pick(x: number, y: number): string | undefined {
    const room = this.deps.getRoom()
    if (!room) return undefined
    const { player: me } = this.deps
    const inside = this.deps.inside()
    this.pointerNdc.set((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight)
    this.ray.setFromCamera(this.pointerNdc, this.deps.camera)
    const hits = this.ray.intersectObjects(room.targets ?? [], false)
    for (const { object, uv } of hits) {
      const id = String(object.userData.pick ?? '')
      if (id.startsWith('floor-')) {
        if (inside) return id.slice(6)
        continue
      }
      if (id === 'lift' && inside) continue
      if (object.userData.wide && uv && uv.y >= 0.062 && uv.y <= 0.193) {
        const key = DEVICES[Math.floor((uv.x * 2432 - 713) / 125)]
        if (key) return key
      }
      if (ACTION_NAMES[id]) return id
    }
    if (this.deps.getMode() !== 'walk') return undefined
    const a = this.deps.near()
    if (a?.id === 'play') {
      const d = this.ray.ray.distanceToPoint(this.hitPoint.set(a.point[0], a.point[1], a.point[2]))
      if (
        (this.deps.getLevel() === '32F' &&
          this.ray.ray.direction.z < -0.37 &&
          this.ray.ray.direction.y < 0.32) ||
        d < 0.94
      ) {
        return 'play'
      }
    }
    if (!inside && this.ray.ray.direction.z > 0) {
      const t = -me.z / this.ray.ray.direction.z
      if (
        Math.abs(me.x + t * this.ray.ray.direction.x) < 1.02 &&
        Math.abs(me.y + t * this.ray.ray.direction.y - 1.29) < 1.29
      ) {
        return 'lift'
      }
    }
    return undefined
  }

  private clickWorld(x: number, y: number): void {
    const room = this.deps.getRoom()
    if (!room) return
    if (this.deps.isHidden()) {
      this.deps.onUnhide()
      return
    }
    const action = this.pick(x, y)
    if (action) {
      this.deps.onSelect(action)
      return
    }
    const mode = this.deps.getMode()
    if (mode === 'focus') {
      this.deps.onStand()
      return
    }
    if (mode !== 'walk') return
    const { player: me } = this.deps
    this.ground.constant = 1.64 - me.y
    if (this.ray.ray.intersectPlane(this.ground, this.hitPoint)) {
      const [a, b, c] = room.bounds
      const X = MathUtils.clamp(this.hitPoint.x, a, b)
      const Z = MathUtils.clamp(this.hitPoint.z, c, -0.36)
      if (this.hitPoint.z > 0 && Math.abs(this.hitPoint.x) < 1.45 && !this.deps.inside()) {
        this.deps.onGoLift()
        return
      }
      if (Math.hypot(X - me.x, Z - me.z) > 0.08) this.deps.onWalk([X, Z])
    }
  }

  private bindEvents(): void {
    const { canvas, nav, film, pane, bubble, player: me } = this.deps

    this.on(canvas, 'pointerdown', (ev) => {
      const e = ev as PointerEvent
      if (this.isBlocked()) return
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
      if (
        e.pointerType === 'touch' &&
        p.x < innerWidth * 0.39 &&
        this.deps.getMode() === 'walk' &&
        !this.touch
      ) {
        this.touch = p
        this.stick.style.left = `${p.x}px`
        this.stick.style.top = `${p.y}px`
      } else if (!this.drag) {
        this.drag = p
      }
    })

    this.on(canvas, 'pointermove', (ev) => {
      const e = ev as PointerEvent
      if (this.isBlocked()) return
      const x = e.clientX
      const y = e.clientY
      if (this.touch?.id === e.pointerId) {
        const a = x - this.touch.x
        const b = y - this.touch.y
        const d = Math.max(38, Math.hypot(a, b))
        if (!this.touch.moved && Math.hypot(a, b) < 6) return
        this.touch.moved = true
        me.strafe = a / d
        me.forward = -b / d
        this.stick.hidden = false
        const knob = this.stick.firstElementChild as HTMLElement | null
        if (knob) knob.style.transform = `translate(${(38 * a) / d}px,${(38 * b) / d}px)`
      } else if (this.drag?.id === e.pointerId) {
        if (!this.drag.moved && Math.hypot(this.drag.a - x, this.drag.b - y) < 4) return
        if (me.path.length) me.stop()
        this.drag.moved = true
        const f =
          ((e.pointerType === 'touch' ? 2.42 : 2.59) * me.zoom) / Math.min(1040, innerHeight)
        me.turn((x - this.drag.x) * f, (y - this.drag.y) * f)
        if (this.deps.getMode() === 'seat') me.yaw = MathUtils.clamp(me.yaw, -1.53, 1.53)
        this.drag.x = x
        this.drag.y = y
      } else if (
        !this.drag &&
        !this.deps.isHidden() &&
        e.pointerType === 'mouse' &&
        performance.now() - this.tipTime > 45
      ) {
        this.tipTime = performance.now()
        const id = this.pick(x, y)
        const room = this.deps.getRoom()
        bubble.textContent = id
          ? id === 'play'
            ? (room?.action?.name ?? '')
            : ACTION_NAMES[id] || floors[id as FloorId] || HOVER_LABELS[id] || ''
          : ''
        bubble.style.left = `${Math.min(x + 15, innerWidth - 115)}px`
        bubble.style.top = `${Math.min(y + 15, innerHeight - 53)}px`
        canvas.style.cursor = id ? 'pointer' : 'grab'
      }
    })

    this.on(canvas, 'pointerleave', () => {
      bubble.textContent = ''
    })

    const release = (ev: Event) => {
      const e = ev as PointerEvent
      const p =
        e.pointerId === this.touch?.id
          ? this.touch
          : e.pointerId === this.drag?.id
            ? this.drag
            : null
      if (!p) return
      if (p === this.touch) {
        this.touch = null
        me.forward = me.strafe = 0
        this.stick.hidden = true
      } else {
        this.drag = null
      }
      if (e.type === 'pointerup' && !this.isBlocked() && !p.moved) {
        this.clickWorld(e.clientX, e.clientY)
      }
    }
    for (const event of ['pointercancel', 'pointerup', 'lostpointercapture']) {
      this.on(canvas, event, release)
    }

    this.on(
      canvas,
      'wheel',
      (ev) => {
        const e = ev as WheelEvent
        if (!this.isBlocked()) {
          e.preventDefault()
          me.zoom = MathUtils.clamp(me.zoom + e.deltaY * 0.00072, 0.437, 1.28)
        }
      },
      { passive: false },
    )

    const onButton = (e: Event) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-id]')
      this.deps.onSelect(el?.dataset.id)
    }
    this.on(nav, 'click', onButton)
    this.on(film, 'click', onButton)
    this.on(pane, 'click', (e) => {
      if (e.target === pane) this.deps.onCloseOverlay()
    })
    this.on(
      pane,
      'click',
      (e) => {
        const b = (e.target as Element | null)?.closest<HTMLElement>('[data-do],[data-xp]')
        if (!b) return
        if (
          /^(ask:|confirm:|plan:|adjust:|open:advance|price$)/.test(b.dataset.do || '') ||
          ['publish', 'send'].includes(b.dataset.xp || '')
        ) {
          e.stopPropagation()
          this.deps.onPreviewNotice()
        }
      },
      { capture: true },
    )
    this.on(document, 'pointerdown', () => this.deps.onUnlockAudio(), { capture: true })

    this.on(window, 'keydown', (ev) => {
      const e = ev as KeyboardEvent
      if (!this.deps.getRoom() || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      this.deps.onUnlockAudio()
      const key = e.key.toLowerCase()
      const mode = this.deps.getMode()
      if (key === 'escape') {
        if (this.deps.isOverlayActive()) this.deps.onCloseOverlay()
        else if (mode === 'film') this.deps.onEndFilm()
        else if (this.deps.isHidden()) this.deps.onSelect('hide')
        else if (mode === 'seat' || mode === 'focus') this.deps.onStand()
        else if (mode === 'walk') me.stop()
        return
      }
      if (this.isBlocked()) return
      const level = this.deps.getLevel()
      const inside = this.deps.inside()
      if (!e.repeat) {
        if (key === 'i' && (level === '36F' || level === '8F') && !inside) {
          return this.deps.onSelect('impact')
        }
        if (key === 'n' && level === '36F' && !inside) return this.deps.onSelect('press')
        if (key === 'h') return this.deps.onSelect('hide')
        if (key === 'e') return this.deps.onInteract()
        if (key === '0') {
          me.zoom = 1
          return
        }
        if (level === '36F' && !inside && (key === 'c' || key === 'x')) {
          return this.deps.onSelect(key === 'c' ? 'desktop' : 'phone')
        }
        if (inside && /^[1-4]$/.test(key)) {
          return this.deps.onSelect(FLOOR_KEYS[Number(key) - 1])
        }
      }
      if (MOVEMENT_KEYS.has(key)) {
        e.preventDefault()
        if (mode === 'seat' || mode === 'focus') this.deps.onStand()
        me.keys.add(key)
      }
    })

    this.on(window, 'keyup', (ev) => me.keys.delete((ev as KeyboardEvent).key.toLowerCase()))
    this.on(window, 'blur', () => {
      me.keys.clear()
      me.strafe = me.forward = 0
      this.drag = this.touch = null
      this.stick.hidden = true
    })
  }

  dispose(): void {
    this.ctrl.abort()
    this.touch = null
    this.drag = null
    this.stick.remove()
  }
}
