import { MathUtils, type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three/webgpu'
import type { FloorRoom } from '../world/types'
import type { PlayerController, Point2 } from '../world/walk'

const ACTION_NAMES: Readonly<Record<string, string>> = {
  desktop: '打开电脑',
  lamp: '开关台灯',
  sit: '坐下',
  papers: '查看论文',
  espresso: '冲一杯咖啡',
  lift: '开关电梯',
  'floor-36F': '36F · CEO 办公室',
  'floor-32F': '32F · 董事会议室',
  'floor-8F': '8F · 发布会场',
  'floor-B3': 'B3 · 算力中心',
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
  pane: HTMLElement
  bubble: HTMLElement
  camera: PerspectiveCamera
  player: PlayerController
  room: FloorRoom
  isSeated: () => boolean
  isOverlayActive: () => boolean
  onSelect: (key?: string) => void
  onCloseOverlay: () => void
  onStand: () => void
  onWalk: (point: Point2) => void
  onUnlockAudio: () => void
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
    return this.deps.isOverlayActive()
  }

  private pick(x: number, y: number): string | undefined {
    const { room } = this.deps
    this.pointerNdc.set((x * 2) / innerWidth - 1, 1 - (y * 2) / innerHeight)
    this.ray.setFromCamera(this.pointerNdc, this.deps.camera)
    const hits = this.ray.intersectObjects(room.targets ?? [], false)
    for (const { object } of hits) {
      if (!object.visible) continue
      const id = object.userData.pick
      if (id === 'sit' && this.deps.isSeated()) continue
      if (ACTION_NAMES[id]) return id
    }
    return undefined
  }

  private clickWorld(x: number, y: number): void {
    const { room } = this.deps
    const action = this.pick(x, y)
    if (action) {
      this.deps.onSelect(action)
      return
    }
    if (this.deps.isSeated()) return
    const { player: me } = this.deps
    this.ground.constant = 1.64 - me.y
    if (this.ray.ray.intersectPlane(this.ground, this.hitPoint)) {
      const [a, b, c] = room.bounds
      const X = MathUtils.clamp(this.hitPoint.x, a, b)
      const Z = MathUtils.clamp(this.hitPoint.z, c, -0.36)
      if (Math.hypot(X - me.x, Z - me.z) > 0.08) this.deps.onWalk([X, Z])
    }
  }

  private bindEvents(): void {
    const { canvas, nav, pane, bubble, player: me } = this.deps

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
        !this.deps.isSeated() &&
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
        if (this.deps.isSeated()) me.yaw = MathUtils.clamp(me.yaw, -1.53, 1.53)
        this.drag.x = x
        this.drag.y = y
      } else if (!this.drag && e.pointerType === 'mouse' && performance.now() - this.tipTime > 45) {
        this.tipTime = performance.now()
        const id = this.pick(x, y)
        bubble.textContent = id ? (ACTION_NAMES[id] ?? '') : ''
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
    this.on(pane, 'click', (e) => {
      if (e.target === pane) this.deps.onCloseOverlay()
    })
    this.on(document, 'pointerdown', () => this.deps.onUnlockAudio(), { capture: true })

    this.on(window, 'keydown', (ev) => {
      const e = ev as KeyboardEvent
      if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return
      this.deps.onUnlockAudio()
      const key = e.key.toLowerCase()
      if (key === 'e') {
        if (!e.repeat) this.deps.onSelect('advance')
        return
      }
      if (key === 'escape') {
        if (this.isBlocked()) this.deps.onCloseOverlay()
        else if (this.deps.isSeated()) this.deps.onStand()
        else me.stop()
        return
      }
      if (this.isBlocked()) return
      if (!e.repeat) {
        if (key === 'c') return this.deps.onSelect('desktop')
        if (key === 'f') return this.deps.onSelect('phone')
        if (key === '0') me.zoom = 1
      }
      if (MOVEMENT_KEYS.has(key)) {
        e.preventDefault()
        if (this.deps.isSeated()) this.deps.onStand()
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
