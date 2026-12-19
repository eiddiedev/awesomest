// Two rack-mounted instruments. Dimensions and pointer coordinates are in metres.
// +Z in each instrument faces the centre aisle. Only the LCD and legends use ink.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  type ColorRepresentation,
  CylinderGeometry,
  Euler,
  Group,
  type Material,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  type Object3D,
  Plane,
  PlaneGeometry,
  PointLight,
  Ray,
  type Scene,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { halo } from '../world/datacenterMats'
import type { Point2, Point3 } from '../world/walk'
import type { RushDeviceHandle, RushDeviceView, RushPointerEventType, RushState } from './rushModel'

const amber = 0xffaf43
const mint = 0x49ffc4
const blue = 0x72caff
const fault = 0xff513a
const gold = '#ffc676'
const green = '#89ffda'
const white = '#f4fbff'
const red = '#ff8262'
const clamp = MathUtils.clamp
const vector = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
const led = (c: ColorRepresentation): MeshBasicNodeMaterial =>
  new MeshBasicNodeMaterial({ color: c })
const light = (m: MeshBasicNodeMaterial, color: number, gain = 1): void => {
  m.color.setHex(color).multiplyScalar(gain)
}
const plain = (
  color: ColorRepresentation,
  metalness = 0.35,
  roughness = 0.37,
): MeshStandardNodeMaterial => new MeshStandardNodeMaterial({ color, metalness, roughness })
const font = '"PingFang SC","Microsoft YaHei",Arial,sans-serif'

type DisplayTxt = (
  str: string,
  x: number,
  y: number,
  size: number,
  color?: string,
  align?: CanvasTextAlign,
  weight?: number,
) => void

function instrument(space: { scene: Scene }, side: -1 | 1, z: number) {
  const root = new Group()
  root.name = side < 0 ? 'A1 / GPU link' : 'B1 / load balancer'
  root.position.set(side * 2.174, 2.216, z)
  root.rotation.y = (-side * Math.PI) / 2
  space.scene.add(root)
  const body = plain(0x455566, 0.39, 0.43)
  const black = plain(0x0a121a, 0.14, 0.5)
  const alloy = plain(0xaabcc8, 0.71, 0.27)
  const rubber = plain(0x1d2935, 0.13, 0.46)
  const orange = plain(0xe7882e, 0.28, 0.32)
  const brass = plain(0xcf8746, 0.68, 0.32)
  const frost = led(0xb6deef)
  const status = led(amber)
  const dims = new Matrix4()
  const sections = new Map<string, { parent: Object3D; m: Material; parts: BufferGeometry[] }>()

  function group(x: number, y: number, zPos: number): Group {
    const g = new Group()
    root.add(g)
    g.position.set(x, y, zPos)
    return g
  }

  // Merge hardware that shares a finish and moves together, including the bolts.
  function add(
    g: BufferGeometry,
    m: Material,
    x: number,
    y: number,
    zPos: number,
    parent: Object3D = root,
    rx = 0,
    ry = 0,
    rz = 0,
  ): void {
    dims.makeRotationFromEuler(new Euler(rx, ry, rz))
    dims.setPosition(x, y, zPos)
    g.applyMatrix4(dims)
    const key = `${parent.id}:${m.id}`
    let entry = sections.get(key)
    if (!entry) {
      entry = { parent, m, parts: [] }
      sections.set(key, entry)
    }
    entry.parts.push(g)
  }

  function box(
    x: number,
    y: number,
    zPos: number,
    w: number,
    h: number,
    d: number,
    m: Material,
    r = 0,
    parent: Object3D = root,
    rz = 0,
  ): void {
    add(
      r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d),
      m,
      x,
      y,
      zPos,
      parent,
      0,
      0,
      rz,
    )
  }

  function disk(
    x: number,
    y: number,
    zPos: number,
    r: number,
    h: number,
    m: Material,
    parent: Object3D = root,
    n = 36,
  ): void {
    add(new CylinderGeometry(r, r, h, n), m, x, y, zPos, parent, Math.PI / 2)
  }

  function ring(
    x: number,
    y: number,
    zPos: number,
    r: number,
    t: number,
    m: Material,
    parent: Object3D = root,
  ): void {
    add(new TorusGeometry(r, t, 8, 54), m, x, y, zPos, parent)
  }

  function bolt(x: number, y: number, zPos: number): void {
    disk(x, y, zPos, 0.013, 0.008, black, root, 12)
    disk(x, y, zPos + 0.005, 0.009, 0.007, alloy, root, 6)
    box(x, y, zPos + 0.009, 0.011, 0.002, 0.001, black, 0, root, 0.7)
  }

  function panel(
    x: number,
    y: number,
    zPos: number,
    w: number,
    h: number,
    W: number,
    H: number,
    parent: Object3D = root,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    const p = canvas.getContext('2d')!
    const map = new CanvasTexture(canvas)
    map.colorSpace = SRGBColorSpace
    map.anisotropy = 4
    const mat = new MeshBasicNodeMaterial({ map, transparent: true, depthWrite: false })
    add(new PlaneGeometry(w, h), mat, x, y, zPos, parent)
    const txt: DisplayTxt = (str, tx, ty, size, color = white, align = 'center', weight = 660) => {
      p.fillStyle = color
      p.font = `${weight} ${size}px ${font}`
      p.textAlign = align
      p.textBaseline = 'middle'
      p.fillText(str, tx, ty)
    }
    return {
      p,
      txt,
      mat,
      update(): void {
        map.needsUpdate = true
      },
    }
  }

  function glow(
    x: number,
    y: number,
    zPos: number,
    w: number,
    h: number,
    color: number,
  ): MeshBasicNodeMaterial {
    const m = halo()
    m.color.setHex(color)
    add(new PlaneGeometry(w, h), m, x, y, zPos)
    return m
  }

  function finish(): void {
    for (const { parent, m, parts } of sections.values()) {
      const g =
        parts.length === 1
          ? parts[0]!
          : mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)))
      const mesh = new Mesh(g, m)
      mesh.name = parent.name || root.name
      parent.add(mesh)
    }
    sections.clear()
    root.updateMatrixWorld(true)
  }

  function destroy(): void {
    root.removeFromParent()
    const materials = new Set<Material>()
    root.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose()
        if (Array.isArray(o.material)) {
          for (const m of o.material) materials.add(m)
        } else {
          materials.add(o.material)
        }
      }
    })
    for (const m of materials) {
      if ('map' in m && m.map && typeof (m.map as Texture).dispose === 'function') {
        ;(m.map as Texture).dispose()
      }
      m.dispose()
    }
  }

  const point = root.position.toArray() as Point3
  const approach: Point2 = [side * 0.94, z]
  const world = (x: number, y: number, zPos: number): Point3 =>
    root.localToWorld(vector(x, y, zPos)).toArray() as Point3

  function view(aspect: number): RushDeviceView {
    // Keep the switch faces clear of the raised handrail, even in portrait.
    const h = Math.max(1.145, 1.68 / aspect, Math.min(1.51, aspect - 0.815))
    const d = Math.max(1.218, h * 0.699)
    const e = 0.27 + Math.min(0.23, (d - 1.218) * 0.21)
    const eye = world(-0.055, e, d)
    const look = world(0, -0.032, 0.05)
    return { eye, look, fov: MathUtils.radToDeg(2 * Math.atan(h / 2 / Math.hypot(d - 0.075, e))) }
  }

  const input = new Ray()
  const hit = new Vector3()
  const plane = new Plane(vector(0, 0, 1))
  const inverse = new Matrix4()

  function locate(ray: Ray | null, depth: number): Vector3 | null {
    if (!ray) return null
    root.updateWorldMatrix(true, false)
    plane.constant = -depth
    input.copy(ray).applyMatrix4(inverse.copy(root.matrixWorld).invert())
    return input.intersectPlane(plane, hit)
  }

  // Stacked gasket, folded metal case and inset cast face.
  box(0, 0, -0.099, 1.461, 0.732, 0.181, black, 0.036)
  box(0, 0, -0.048, 1.439, 0.704, 0.183, body, 0.029)
  box(0, 0, 0.035, 1.387, 0.663, 0.031, black, 0.013)
  box(0, 0, 0.046, 1.366, 0.645, 0.022, rubber, 0.009)
  const cableMats = [black, brass, black] as const
  for (const a of [-1, 1] as const) {
    box(a * 0.693, 0, 0.045, 0.037, 0.616, 0.032, alloy, 0.008)
    for (const b of [-1, 1] as const) {
      bolt(a * 0.693, b * 0.276, 0.063)
      box(a * 0.705, b * 0.315, -0.038, 0.048, 0.081, 0.21, orange, 0.009)
    }
    for (let i = 0; i < 10; i++) {
      box(a * 0.646, 0.09 + i * 0.022, 0.058, 0.034, 0.009, 0.005, black, 0.002)
    }
    // Looped, armoured power feeds disappear into the underlying rack rails.
    for (let i = 0; i < 3; i++) {
      const x = a * (0.43 + 0.069 * i)
      add(new CylinderGeometry(0.029, 0.029, 0.066, 12), alloy, x, -0.369, -0.047)
      for (let k = 0; k < 3; k++) {
        add(new CylinderGeometry(0.03, 0.03, 0.009, 12), black, x, -0.359 - k * 0.017, -0.047)
      }
      const spline = new CatmullRomCurve3([
        vector(x, -0.395, -0.047),
        vector(x, -0.534, -0.047),
        vector(x + a * 0.063, -0.69 - i * 0.035, -0.071),
        vector(x + a * 0.067, -0.856 - i * 0.061, -0.2),
      ])
      add(new TubeGeometry(spline, 16, 0.02, 9), cableMats[i]!, 0, 0, 0)
    }
  }
  box(0, 0.192, 0.06, 1.208, 0.232, 0.038, body, 0.014)
  box(0, 0.192, 0.077, 1.183, 0.212, 0.02, black, 0.009)
  const screen = panel(0, 0.192, 0.088, 1.153, 0.187, 1400, 228)
  const { p, txt } = screen

  function display(draw: (ctx: CanvasRenderingContext2D, txtFn: DisplayTxt) => void): void {
    p.fillStyle = '#06151f'
    p.fillRect(0, 0, 1400, 228)
    const gradient = p.createLinearGradient(0, 0, 0, 228)
    gradient.addColorStop(0, '#58859448')
    gradient.addColorStop(0.44, '#0b41621f')
    gradient.addColorStop(1, '#19517540')
    p.fillStyle = gradient
    p.fillRect(0, 0, 1400, 228)
    draw(p, txt)
    p.fillStyle = '#0c162919'
    for (let y = 3; y < 228; y += 5) p.fillRect(0, y, 1400, 1)
    screen.update()
  }

  box(0, 0.35, -0.018, 1.184, 0.042, 0.16, black, 0.01)
  box(0, 0.358, 0.064, 1.122, 0.016, 0.009, status, 0.003)
  const rim = glow(0, 0.353, 0.08, 1.67, 0.165, amber)
  const spill = new PointLight(0xc7e4ff, 1.17, 2.2, 2)
  spill.position.set(-0.22, 0.45, 0.72)
  const flash = new PointLight(amber, 0.11, 1.56, 2)
  flash.position.set(0, 0.18, 0.38)
  root.add(spill, flash)

  function signal(color: number, intensity: number, x = 0): void {
    light(status, color, 2.2)
    rim.color.setHex(color)
    flash.color.setHex(color)
    flash.position.x = x
    flash.intensity = intensity
  }

  return {
    point,
    approach,
    view,
    locate,
    destroy,
    finish,
    group,
    add,
    box,
    bolt,
    disk,
    ring,
    glow,
    panel,
    display,
    signal,
    black,
    body,
    alloy,
    rubber,
    orange,
    brass,
    frost,
  }
}

const groups = ['A', 'B', 'C'] as const
const pitch = 0.414
const gpuOrder: readonly (readonly [number, number, number])[] = [
  [1, 0, 2],
  [2, 1, 0],
  [0, 2, 1],
]

type SlotState = 'open' | 'on' | 'lost'
type GpuOutcome = '' | 'hit' | 'wrong' | 'timeout'

interface GpuSlot {
  x: number
  lamp: MeshBasicNodeMaterial
  plastic: MeshStandardNodeMaterial
  focus: MeshBasicNodeMaterial
  bloom: MeshBasicNodeMaterial
  axis: Group
  grip: Group
  face: MeshBasicNodeMaterial
  angle: number
  state: SlotState
}

export interface CreateGPUOptions {
  space: { scene: Scene }
  state?: Partial<Pick<RushState, 'rival' | 'coffee'>>
  sound?: SoundPlayer
  done: (hits: number) => void
}

export function createGPU({
  space,
  state = {},
  sound = () => {},
  done,
}: CreateGPUOptions): RushDeviceHandle {
  const unit = instrument(space, -1, -5.98)
  const { box, group, panel, disk, bolt, glow, black, body, alloy, rubber } = unit
  const slots: GpuSlot[] = groups.map((name, i) => {
    const x = (i - 1) * pitch
    const lamp = led(0x18313d)
    const plastic = plain(0x394958, 0.12, 0.3)
    const focus = led(0x193040)
    const axis = group(x, -0.127, 0.097)
    const grip = group(x, -0.195, 0.2)
    const bloom = glow(x, 0.026, 0.104, 0.384, 0.11, amber)
    box(x, -0.12, 0.06, 0.383, 0.36, 0.033, body, 0.012)
    box(x, -0.12, 0.076, 0.354, 0.343, 0.021, black, 0.008)
    box(x, -0.125, 0.087, 0.275, 0.289, 0.009, rubber, 0.004)
    for (const side of [-1, 1] as const) {
      const u = x + side * 0.155
      box(u, -0.12, 0.112, 0.036, 0.257, 0.079, alloy, 0.013)
      box(u, -0.12, 0.15, 0.032, 0.222, 0.021, body, 0.007)
      bolt(u, 0.029, 0.094)
      bolt(u, -0.269, 0.094)
      box(x + side * 0.081, -0.127, 0.095, 0.049, 0.215, 0.023, black, 0.009)
      disk(x + side * 0.081, -0.127, 0.116, 0.034, 0.032, alloy)
      box(side * 0.081, 0, 0.062, 0.032, 0.036, 0.128, alloy, 0.009, axis)
      for (let j = 0; j < 3; j++) {
        box(side * (0.092 - 0.01 * j), 0, 0.037, 0.004, 0.056, 0.006, black, 0.001, grip)
      }
    }
    box(x, 0.029, 0.096, 0.218, 0.022, 0.011, lamp, 0.004)
    box(x, -0.272, 0.094, 0.114, 0.009, 0.006, focus)
    box(0, 0, 0, 0.249, 0.103, 0.076, black, 0.016, grip)
    box(0, 0, 0.018, 0.232, 0.093, 0.054, plastic, 0.012, grip)
    for (const a of [-1, 1] as const) {
      for (let k = 0; k < 3; k++) {
        box(a * (0.068 + 0.011 * k), 0, 0.046, 0.003, 0.049, 0.004, black, 0, grip)
      }
    }
    const face = panel(0, 0, 0.047, 0.125, 0.08, 240, 154, grip)
    face.txt(name, 120, 82, 126, 'white', 'center', 760)
    face.update()
    return {
      x,
      lamp,
      plastic,
      focus,
      bloom,
      axis,
      grip,
      face: face.mat,
      angle: 0.623,
      state: 'open',
    }
  })
  unit.finish()

  const order = gpuOrder[state.rival ?? 0] ?? gpuOrder[0]!
  const limits = [5, 4.4, 3.8].map((t) => (state.coffee ? t * 1.5 : t))
  let round = 0
  let hits = 0
  let selected = -1
  let clock = 0
  let delay = 0
  let outcome: GpuOutcome = ''
  let ended = false
  let lastTime = -1
  const target = (): number => order[round]!

  function sync(): void {
    const current = target()
    for (const [i, s] of slots.entries()) {
      const active = i === current && !outcome
      const color = active ? amber : s.state === 'on' ? mint : s.state === 'lost' ? fault : 0x344556
      const on = active || s.state !== 'open'
      light(s.lamp, color, on ? 2.4 : 0.39)
      light(s.focus, i === selected ? 0xf5ffff : 0x314456, i === selected ? 1.7 : 0.8)
      s.plastic.color.setHex(color)
      s.plastic.emissive
        .setHex(color)
        .multiplyScalar(active ? 0.86 : s.state === 'on' ? 0.27 : 0.065)
      s.face.color.setHex(on ? 0x0d1d24 : 0xa7c2d6)
      s.bloom.color.setHex(color)
      s.bloom.opacity = on ? 0.48 : 0
    }
    unit.signal(outcome ? (outcome === 'hit' ? mint : fault) : amber, 0.19, slots[current]!.x)
    lastTime = -1
  }

  function paint(): void {
    const limit = limits[round]!
    const remaining = Math.ceil(Math.max(0, limit - clock) * 10)
    if (remaining === lastTime) return
    lastTime = remaining
    const win = outcome === 'hit'
    const name = groups[target()]!
    const color = !outcome ? gold : win ? green : red
    const text = !outcome
      ? `接通 ${name} 组`
      : win
        ? '已接通   智能 +2'
        : outcome === 'timeout'
          ? `超时   ${name} 组离线`
          : `接错   ${name} 组离线`
    unit.display((p, txt) => {
      txt(`GPU  /  ${round + 1} OF 3`, 50, 56, 39, '#9db6c7', 'left')
      txt(`已接入 ${hits} 组`, 50, 137, 48, white, 'left')
      p.fillStyle = '#3e5869'
      p.fillRect(367, 37, 2, 124)
      txt(text, 749, 99, outcome ? 75 : 89, color)
      txt(
        outcome ? (round === 2 ? '完成' : '下一组') : `${(remaining / 10).toFixed(1)}s`,
        1346,
        102,
        60,
        white,
        'right',
      )
      const lit = outcome ? (win ? 48 : 0) : Math.ceil((remaining / (10 * limit)) * 48)
      for (let n = 0; n < 48; n++) {
        p.fillStyle = n < lit ? color : '#284454'
        p.fillRect(49 + n * 27.2, 192, 22, 11)
      }
    })
  }

  function press(index: number): void {
    if (ended || outcome) return
    if (index !== -1 && slots[index]!.state !== 'open') {
      sound('tap')
      return
    }
    const right = index === target()
    outcome = right ? 'hit' : index === -1 ? 'timeout' : 'wrong'
    if (right) hits++
    slots[target()]!.state = right ? 'on' : 'lost'
    selected = index
    delay = 0
    sync()
    paint()
    sound(right ? 'rank' : 'drop')
  }

  function pointer(type: RushPointerEventType, ray: Ray | null): undefined {
    if (type !== 'down' || ended || outcome) return
    const p = unit.locate(ray, 0.207)
    if (!p || Math.abs(p.x) > 0.63 || p.y > 0.075 || p.y < -0.325) return
    press(clamp(Math.round(p.x / pitch) + 1, 0, 2))
  }

  function key(k: string): undefined {
    if (ended || outcome) return
    if (['1', '2', '3', 'a', 'b', 'c'].includes(k)) {
      press('123abc'.indexOf(k) % 3)
    } else if (k === 'arrowright' || k === 'arrowleft') {
      const right = k === 'arrowright'
      selected = selected === -1 ? (right ? 0 : 2) : (selected + (right ? 1 : 2)) % 3
      sync()
      sound('tap')
    } else if ((k === 'e' || k === 'enter' || k === ' ') && selected >= 0) {
      press(selected)
    }
  }

  function tick(_t: number, dt: number): void {
    if (ended) return
    if (!outcome) {
      clock += dt
      if (clock >= limits[round]!) {
        press(-1)
      } else {
        const g = slots[target()]!
        const pulse = 0.5 + 0.5 * Math.cos(9.4 * clock)
        g.bloom.opacity = 0.37 + 0.57 * pulse
        g.plastic.emissiveIntensity = 0.72 + 0.64 * pulse
        unit.signal(amber, 0.09 + 0.13 * pulse, g.x)
        paint()
      }
    } else {
      delay += dt
      const pulse = Math.exp(-delay * 4.8)
      unit.signal(outcome === 'hit' ? mint : fault, 0.08 + 0.92 * pulse, slots[target()]!.x)
      if (delay >= (round === 2 ? 1.08 : 0.79)) {
        if (round === 2) {
          ended = true
          done(hits)
          return
        }
        round++
        clock = 0
        outcome = ''
        selected = -1
        sync()
        paint()
        sound('tick')
      }
    }
    for (const [i, s] of slots.entries()) {
      const attempted = outcome === 'wrong' && i === selected && delay < 0.16
      const goal = s.state === 'on' ? -0.623 : attempted ? 0.04 : 0.623
      s.angle = MathUtils.damp(s.angle, goal, 19, dt)
      s.axis.rotation.x = s.angle
      s.grip.position.y = -0.127 - 0.125 * Math.sin(s.angle)
      s.grip.position.z = 0.097 + 0.125 * Math.cos(s.angle)
    }
  }

  function hint(): string {
    if (outcome === 'hit') return '接通成功 · 智能 +2'
    if (outcome)
      return `${outcome === 'timeout' ? '超时' : '开关不匹配'} · ${groups[target()]!} 组未接通`
    return '按下亮橙灯的开关 · 每组智能 +2'
  }

  sync()
  paint()
  return {
    point: unit.point,
    approach: unit.approach,
    view: unit.view,
    pointer,
    key,
    tick,
    hint,
    destroy(): void {
      ended = true
      unit.destroy()
    },
  }
}

const plans = [
  { label: '全力训练', count: 1024, boost: 7, users: '−18', cost: '4.2 亿' },
  { label: '均衡调度', count: 512, boost: 4, users: '不变', cost: '2.2 亿' },
  { label: '优先服务', count: 128, boost: 1, users: '+14', cost: '0' },
] as const

export interface CreateTrainOptions {
  space: { scene: Scene }
  state?: Partial<RushState>
  sound?: SoundPlayer
  done: (choice: number) => void
}

export function createTrain({
  space,
  sound = () => {},
  done,
}: CreateTrainOptions): RushDeviceHandle {
  const unit = instrument(space, 1, -9.38)
  const {
    box,
    group,
    panel,
    disk,
    bolt,
    ring,
    glow,
    black,
    body,
    alloy,
    orange,
    brass,
    rubber,
    frost,
  } = unit
  const centre = -0.158
  const step = 0.338
  const control = 0.484
  const train = group(0, -0.26, 0.104)
  const service = group(0, -0.26, 0.104)
  const handle = group(centre, -0.133, 0.113)
  const button = group(control, -0.126, 0.125)
  const trainLed = led(amber)
  const serviceLed = led(mint)
  const runLed = led(mint)
  const lamps: MeshBasicNodeMaterial[] = []
  const labels: MeshBasicNodeMaterial[] = []

  box(centre, -0.12, 0.06, 0.997, 0.36, 0.034, body, 0.012)
  box(centre, -0.12, 0.078, 0.975, 0.336, 0.019, rubber, 0.008)
  box(centre, -0.129, 0.09, 0.89, 0.091, 0.018, black, 0.007)
  box(centre, -0.129, 0.104, 0.812, 0.028, 0.018, alloy, 0.005)
  box(centre, -0.132, 0.111, 0.804, 0.016, 0.012, black, 0.003)
  box(centre, -0.121, 0.115, 0.793, 0.005, 0.007, brass)
  for (const a of [-1, 1] as const) {
    for (const b of [-1, 1] as const) bolt(centre + a * 0.464, -0.12 + b * 0.143, 0.092)
    box(centre + a * 0.428, -0.13, 0.105, 0.02, 0.079, 0.039, alloy, 0.006)
  }
  for (let i = 0; i < 33; i++) {
    const h = i % 8 === 0 ? 0.034 : i % 4 === 0 ? 0.022 : 0.012
    box(centre + step * (i / 16 - 1), -0.059, 0.092, 0.0035, h, 0.004, i % 8 ? body : alloy)
  }
  for (const [i, plan] of plans.entries()) {
    const x = centre + step * (i - 1)
    const lamp = led(0x364a55)
    const label = panel(x, 0.013, 0.09, 0.248, 0.055, 496, 110)
    label.txt(plan.label, 248, 58, 77)
    label.update()
    labels.push(label.mat)
    lamps.push(lamp)
    box(x, -0.044, 0.097, 0.084, 0.009, 0.009, lamp, 0.002)
    box(x, -0.199, 0.096, 0.012, 0.03, 0.018, black, 0.003)
  }

  // Raised rubber ribs and an enamelled indicator line move with the carriage.
  box(0, 0, 0, 0.151, 0.121, 0.037, black, 0.009, handle)
  box(0, 0, 0.035, 0.137, 0.123, 0.071, alloy, 0.009, handle)
  box(0, 0, 0.072, 0.121, 0.106, 0.057, orange, 0.011, handle)
  for (const a of [-1, 1] as const) {
    for (let k = 0; k < 3; k++) {
      box(a * (0.024 + k * 0.012), 0, 0.099, 0.005, 0.077, 0.008, black, 0.002, handle)
    }
  }
  box(0, 0, 0.101, 0.013, 0.105, 0.005, black, 0.002, handle)
  box(0, 0, 0.104, 0.004, 0.101, 0.004, frost, 0, handle)
  box(centre, -0.26, 0.093, 0.88, 0.042, 0.017, black, 0.005)
  box(0, 0, 0, 1, 0.019, 0.006, trainLed, 0, train)
  box(0, 0, 0, 1, 0.019, 0.006, serviceLed, 0, service)
  for (let i = 1; i < 32; i++) {
    box(centre + 0.856 * (i / 32 - 0.5), -0.26, 0.108, 0.004, 0.022, 0.004, black)
  }

  // Separate positive-action switch with a fixed chrome bezel.
  disk(control, -0.126, 0.077, 0.174, 0.045, black)
  disk(control, -0.126, 0.098, 0.159, 0.057, alloy)
  ring(control, -0.126, 0.122, 0.145, 0.009, brass)
  disk(control, -0.126, 0.127, 0.132, 0.022, black)
  ring(control, -0.126, 0.14, 0.119, 0.007, runLed)
  disk(0, 0, 0.02, 0.108, 0.059, rubber, button)
  disk(0, 0, 0.048, 0.1, 0.033, runLed, button)
  ring(0, 0, 0.059, 0.096, 0.005, runLed, button)
  const face = panel(0, 0, 0.065, 0.161, 0.079, 322, 158, button)
  face.txt('执行', 161, 81, 126, '#072e26')
  face.update()
  const bloom = glow(control, -0.126, 0.152, 0.55, 0.53, mint)
  bloom.opacity = 0.36
  unit.finish()

  let selected = 1
  let position = 1
  let destination = 1
  let drag = false
  let shift = 0
  let applied = false
  let ended = false
  let elapsed = 0
  const snap = (value: number): number => clamp(Math.round(value), 0, 2)

  function paint(): void {
    const plan = plans[selected]!
    for (let i = 0; i < 3; i++) {
      light(lamps[i]!, i === selected ? amber : 0x384853, i === selected ? 2.6 : 0.56)
      light(labels[i]!, i === selected ? amber : 0xb4ccd4, i === selected ? 1.65 : 1)
    }
    unit.display((p, txt) => {
      const running = applied ? '已执行' : '调度预览'
      txt(running, 47, 55, 43, applied ? green : '#bfd5e2', 'left')
      txt(`训练  ${plan.count}  张`, 626, 60, 61, gold)
      txt(`服务  ${1024 - plan.count}  张`, 1131, 60, 61, green)
      p.fillStyle = '#356170'
      p.fillRect(46, 117, 1308, 2)
      txt(`智能 +${plan.boost}`, 48, 174, 50, white, 'left')
      txt(`满意度 ${plan.users}`, 574, 174, 50, selected === 0 ? red : green)
      txt(`支出 ${plan.cost} 美元`, 1352, 174, 50, white, 'right')
    })
  }

  function layout(): void {
    handle.position.x = centre + (position - 1) * step
    const share = position <= 1 ? 1 - position * 0.5 : 0.5 - (position - 1) * 0.375
    train.scale.x = Math.max(0.001, 0.856 * share)
    service.scale.x = Math.max(0.001, 0.856 * (1 - share))
    train.position.x = centre - 0.428 + train.scale.x / 2
    service.position.x = centre + 0.428 - service.scale.x / 2
    service.visible = share < 0.999
  }

  function select(value: number): void {
    destination = clamp(value, 0, 2)
    if (drag) {
      position = destination
      layout()
    }
    const id = snap(destination)
    if (id === selected) return
    selected = id
    paint()
    sound('tick')
  }

  function execute(): void {
    if (applied || ended) return
    applied = true
    drag = false
    destination = selected
    paint()
    sound('train')
  }

  function pointer(type: RushPointerEventType, ray: Ray | null): undefined {
    if (applied || ended) return
    if (type === 'up' || type === 'cancel') {
      if (drag) {
        drag = false
        destination = selected
        sound('tap')
      }
      return
    }
    const p = unit.locate(ray, 0.19)
    if (!p) return
    if (type === 'down') {
      if (Math.hypot(p.x - control, p.y + 0.126) <= 0.174) {
        execute()
        return
      }
      if (Math.abs(p.x - centre) > 0.499 || p.y > 0.079 || p.y < -0.31) return
      drag = true
      const grip = Math.abs(p.x - handle.position.x) < 0.086 && Math.abs(p.y + 0.13) < 0.094
      shift = grip ? p.x - handle.position.x : 0
      sound('tap')
    }
    if (drag) select(1 + (p.x - shift - centre) / step)
  }

  function key(k: string): undefined {
    if (applied || ended) return
    if (k === 'arrowleft' || k === 'a') select(selected - 1)
    if (k === 'arrowright' || k === 'd') select(selected + 1)
    if (['1', '2', '3'].includes(k)) select(Number(k) - 1)
    if (['e', 'enter', ' '].includes(k)) execute()
  }

  function tick(t: number, dt: number): void {
    if (ended) return
    if (!drag) {
      position = MathUtils.damp(position, destination, 19, dt)
      layout()
    }
    if (applied) {
      elapsed += dt
      button.position.z = 0.125 - 0.037 * Math.sin(Math.min(1, elapsed / 0.35) * Math.PI)
      unit.signal(mint, 0.12 + Math.exp(-elapsed * 4.9) * 0.98)
      bloom.opacity = 0.4 + Math.exp(-elapsed * 4) * 0.6
      if (elapsed >= 0.83) {
        ended = true
        done(selected)
      }
    } else {
      unit.signal(selected === 0 ? amber : selected === 1 ? blue : mint, 0.13, handle.position.x)
      light(runLed, mint, 1.03 + 0.17 * Math.cos(t * 5))
    }
  }

  function hint(): string {
    if (applied) return `已执行 · ${plans[selected]!.label}`
    return '拖动推杆分配 1,024 张机动卡，再按「执行」'
  }

  layout()
  paint()
  unit.signal(blue, 0.14)
  return {
    point: unit.point,
    approach: unit.approach,
    view: unit.view,
    pointer,
    key,
    tick,
    hint,
    destroy(): void {
      ended = true
      unit.destroy()
    },
  }
}
