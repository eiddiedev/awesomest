// B3, below the extract fan. The gauge, needle and illuminated pushbutton
// share one local coordinate system. Only the printed scales use textures.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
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
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { halo, patina } from '../world/datacenterMats'
import type { Point2, Point3 } from '../world/walk'
import type { RushDeviceHandle, RushPointerEventType, RushState } from './rushModel'

const amber = 0xffac38
const mint = 0x52ffc3
const red = 0xff4932
const frost = 0x71eaff
const cx = -0.357
const cy = 0
const bx = 0.356
const by = -0.165
const buttonZ = 0.202

interface CoolingWave {
  start: number
  end: number
  sweep: number
  reverse?: boolean
}

const waves: readonly CoolingWave[] = [
  { start: 0.51, end: 0.78, sweep: 1.87 },
  { start: 0.22, end: 0.47, sweep: 1.69, reverse: true },
  { start: 0.43, end: 0.66, sweep: 1.52 },
]

const timeout = 3.55
const lead = 0.23
const toAngle = (value: number): number => (value - 0.5) * Math.PI * 1.21
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
const metal = (color: number, metalness = 0.47, roughness = 0.34): MeshStandardNodeMaterial =>
  new MeshStandardNodeMaterial({ color, metalness, roughness })
const led = (color: number): MeshBasicNodeMaterial => new MeshBasicNodeMaterial({ color })
const tint = (m: MeshBasicNodeMaterial, color: number, power = 1): void => {
  m.color.setHex(color).multiplyScalar(power)
}
const font = '"PingFang SC","Microsoft YaHei",Arial,sans-serif'

interface PrintSurface {
  p: CanvasRenderingContext2D
  txt(value: string, x: number, y: number, size: number, color?: string, weight?: number): void
  mat: MeshBasicNodeMaterial
  refresh(): void
}

function print(w: number, h: number, alpha = false): PrintSurface {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const p = canvas.getContext('2d')!
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  const mat = new MeshBasicNodeMaterial({ map, transparent: alpha, depthWrite: !alpha })
  const txt = (
    value: string,
    x: number,
    y: number,
    size: number,
    color = '#f3faff',
    weight = 650,
  ) => {
    p.font = `${weight} ${size}px ${font}`
    p.textBaseline = 'middle'
    p.textAlign = 'center'
    p.fillStyle = color
    p.fillText(value, x, y)
  }
  return {
    p,
    txt,
    mat,
    refresh() {
      map.needsUpdate = true
    },
  }
}

function scale(surface: PrintSurface, round: number): void {
  const { p, txt, refresh } = surface
  const { start, end } = waves[round]!
  const arc = (a: number, b: number, r: number, w: number, color: string) => {
    p.beginPath()
    p.arc(500, 500, r, toAngle(a) - Math.PI / 2, toAngle(b) - Math.PI / 2)
    p.lineWidth = w
    p.strokeStyle = color
    p.stroke()
  }
  const gradient = p.createRadialGradient(563, 725, 150, 500, 500, 506)
  gradient.addColorStop(0, '#192736')
  gradient.addColorStop(0.7, '#0e1f2e')
  gradient.addColorStop(1, '#05121c')
  p.fillStyle = gradient
  p.fillRect(0, 0, 1000, 1000)
  arc(0, 1, 395, 98, '#334455')
  arc(0.91, 1, 395, 98, '#a23e31')
  arc(start, end, 394, 144, '#5bffb9')
  arc(start, end, 475, 9, '#86ffdd')
  for (let i = 0; i <= 50; i++) {
    const value = i / 50
    const angle = toAngle(value)
    const a = Math.sin(angle)
    const b = -Math.cos(angle)
    const long = i % 5 === 0
    const r = long ? 350 : 395
    p.strokeStyle = value >= start && value <= end ? '#063b30' : '#e0e8e6'
    p.beginPath()
    p.moveTo(500 + a * r, 500 + b * r)
    p.lineTo(500 + a * 444, 500 + b * 444)
    p.lineWidth = long ? 9 : 4
    p.stroke()
    if (long) txt(String(i / 5), 500 + a * 294, 500 + b * 294, 54, '#e5eeec', 550)
  }
  for (const value of [start, end]) {
    p.save()
    p.translate(500, 500)
    p.rotate(toAngle(value))
    p.fillStyle = '#ccffe9'
    p.fillRect(-5, -478, 10, 149)
    p.restore()
  }
  txt('BAR', 500, 326, 37, '#a4bdce')
  refresh()
}

export interface CreateCoolingOptions {
  space: { scene: Scene }
  state?: Partial<RushState>
  sound?: SoundPlayer
  done: (hits: number) => void
}

export function createCooling({
  space,
  sound = () => {},
  done,
}: CreateCoolingOptions): RushDeviceHandle {
  const point: Point3 = [0, 1.34, -33.04]
  const approach: Point2 = [0, -31.5]
  const root = new Group()
  root.name = 'B3 · Liquid cooling'
  root.position.set(point[0], point[1], point[2])
  space.scene.add(root)

  const casing = patina(true)
  const bronze = metal(0xce7a36, 0.59, 0.32)
  const steel = metal(0x8299a8, 0.61, 0.29)
  casing.color.setHex(0x31606a)
  const rubber = metal(0x09141f, 0.08, 0.51)
  const edge = metal(0x3b4a56)
  const nickel = metal(0xdceae7, 0.68, 0.22)
  const signal = led(amber)
  const buttonLight = led(amber)
  const fluid = led(frost)
  const orange = led(0xff8133)
  const needle = new Group()
  const button = new Group()
  const beads = new Group()
  root.add(needle, button, beads)
  needle.position.set(cx, cy, 0.145)
  button.position.set(bx, by, 0.15)

  const batches = new Map<string, { parent: Object3D; m: Material; parts: BufferGeometry[] }>()
  function part(
    g: BufferGeometry,
    m: Material,
    x: number,
    y: number,
    z: number,
    parent: Object3D = root,
    rx = 0,
    rz = 0,
  ): void {
    const key = `${parent.id}-${m.id}`
    let entry = batches.get(key)
    if (!entry) {
      entry = { parent, m, parts: [] }
      batches.set(key, entry)
    }
    if (rx) g.rotateX(rx)
    if (rz) g.rotateZ(rz)
    g.translate(x, y, z)
    entry.parts.push(g)
  }

  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: Material,
    r = 0,
    parent: Object3D = root,
  ): void {
    part(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d), m, x, y, z, parent)
  }
  function drum(
    x: number,
    y: number,
    z: number,
    r: number,
    d: number,
    m: Material,
    parent: Object3D = root,
    n = 64,
  ): void {
    part(new CylinderGeometry(r, r, d, n), m, x, y, z, parent, Math.PI / 2)
  }
  const ring = (x: number, y: number, z: number, r: number, t: number, m: Material) =>
    part(new TorusGeometry(r, t, 8, 76), m, x, y, z)
  function tube(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m: Material,
    parent: Object3D = root,
  ): void {
    part(new CylinderGeometry(r, r, h, 16), m, x, y, z, parent)
  }
  function plane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    m: Material,
    parent: Object3D = root,
  ): void {
    part(new PlaneGeometry(w, h), m, x, y, z, parent)
  }
  function flare(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    color: number,
  ): MeshBasicNodeMaterial {
    const m = halo()
    tint(m, color)
    plane(x, y, z, w, h, m)
    return m
  }
  function bolt(x: number, y: number, z: number): void {
    drum(x, y, z, 0.016, 0.008, rubber, root, 14)
    drum(x, y, z + 0.006, 0.011, 0.012, nickel, root, 6)
    box(x, y, z + 0.013, 0.013, 0.002, 0.001, edge)
  }

  box(0, -1.266, -0.106, 1.56, 0.144, 0.401, rubber, 0.022)
  box(0, -0.806, -0.102, 1.11, 0.853, 0.318, edge, 0.024)
  box(0, -0.819, 0.06, 1.026, 0.754, 0.058, casing, 0.018)
  for (let i = 0; i < 11; i++) {
    box(0, -0.62 - i * 0.044, 0.091, 0.827, 0.024, 0.013, rubber, 0.003)
    box(0, -0.611 - i * 0.044, 0.099, 0.827, 0.003, 0.009, steel)
  }
  for (const side of [-1, 1] as const) {
    const X = side * 0.858
    tube(X, -0.956, -0.051, 0.079, 0.695, bronze)
    const elbow = new CatmullRomCurve3([
      v(X, -0.68, -0.051),
      v(X, -0.384, -0.051),
      v(X, -0.268, -0.051),
      v(X - side * 0.057, -0.231, -0.051),
      v(side * 0.691, -0.231, -0.051),
    ])
    part(new TubeGeometry(elbow, 14, 0.067, 16), bronze, 0, 0, 0)
    tube(X, 0.039, -0.049, 0.053, 0.482, edge)
    tube(X, 0.039, -0.019, 0.044, 0.473, fluid)
    for (let i = 0; i < 6; i++) {
      const r = 0.005 + 0.002 * (i % 3)
      part(
        new SphereGeometry(r, 10, 6),
        nickel,
        X + 0.008 * side * Math.cos(i * 3),
        0.019 + 0.066 * (i - 2.5),
        0.023,
        beads,
      )
    }
    for (const y of [-1.099, -0.789, -0.378, -0.198, 0.281]) {
      tube(X, y, -0.05, 0.093, 0.098, steel)
      for (const a of [-1, 1]) tube(X, y + a * 0.036, -0.05, 0.095, 0.012, rubber)
    }
    const bend = new CatmullRomCurve3([
      v(X, 0.277, -0.051),
      v(X, 0.42, -0.051),
      v(side * 0.789, 0.488, -0.051),
      v(side * 0.572, 0.488, -0.051),
      v(side * 0.565, 0.354, -0.051),
    ])
    part(new TubeGeometry(bend, 27, 0.055, 14), bronze, 0, 0, 0)
    tube(side * 0.564, 0.413, -0.051, 0.073, 0.053, edge)
    box(side * 0.48, -0.804, 0.095, 0.035, 0.698, 0.028, bronze, 0.005)
    for (let j = 0; j < 3; j++) bolt(side * 0.48, -0.536 - j * 0.277, 0.109)
    flare(X, 0.037, 0.045, 0.243, 0.668, frost).opacity = 0.49
  }

  box(0, 0, -0.097, 1.531, 0.837, 0.286, rubber, 0.049)
  box(0, 0, -0.046, 1.509, 0.806, 0.226, casing, 0.037)
  box(0, 0, 0.055, 1.447, 0.756, 0.046, edge, 0.018)
  box(0, 0, 0.075, 1.426, 0.734, 0.024, rubber, 0.011)
  for (const i of [-1, 1]) for (const j of [-1, 1]) bolt(i * 0.722, j * 0.355, 0.07)
  box(0, 0.404, -0.036, 0.88, 0.057, 0.147, rubber, 0.013)
  box(0, 0.419, 0.038, 0.817, 0.022, 0.014, signal, 0.004)
  const beacon = flare(0, 0.43, 0.087, 1.28, 0.206, amber)
  const spill = new PointLight(0xd7eeff, 1.45, 2.42, 2)
  spill.position.set(-0.147, 0.679, 0.823)
  const flash = new PointLight(amber, 0.15, 1.74, 2)
  flash.position.set(0.424, -0.012, 0.521)
  root.add(spill, flash)

  const dial = print(1000, 1000)
  drum(cx, cy, 0.092, 0.363, 0.047, steel)
  ring(cx, cy, 0.124, 0.339, 0.022, bronze)
  ring(cx, cy, 0.13, 0.323, 0.009, nickel)
  ring(cx, cy, 0.122, 0.312, 0.012, rubber)
  part(new CircleGeometry(0.309, 96), dial.mat, cx, cy, 0.127)
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * 0.25 * (i + 0.5)
    bolt(cx + 0.342 * Math.sin(a), cy + 0.342 * Math.cos(a), 0.139)
  }
  box(0, 0.113, -0.008, 0.033, 0.329, 0.008, rubber, 0.004, needle)
  const hand = new Shape()
  hand.moveTo(-0.016, -0.04)
  hand.lineTo(0.016, -0.04)
  hand.lineTo(0.005, 0.273)
  hand.lineTo(0, 0.296)
  hand.lineTo(-0.005, 0.273)
  hand.closePath()
  part(new ExtrudeGeometry(hand, { depth: 0.006, bevelEnabled: false }), orange, 0, 0, 0, needle)
  box(0, 0.121, 0.007, 0.004, 0.232, 0.003, led(0xffe1ac), 0, needle)
  drum(0, -0.061, 0, 0.023, 0.017, steel, needle)
  drum(cx, cy, 0.151, 0.046, 0.031, bronze)
  drum(cx, cy, 0.175, 0.034, 0.021, rubber)
  drum(cx, cy, 0.189, 0.019, 0.011, nickel)

  const read = print(704, 176)
  box(cx, -0.15, 0.135, 0.361, 0.096, 0.014, steel, 0.006)
  plane(cx, -0.15, 0.143, 0.35, 0.087, read.mat)
  const lamps: MeshBasicNodeMaterial[] = []
  for (let i = 0; i < 3; i++) {
    const x = cx + 0.082 * (i - 1)
    const m = led(0x324557)
    drum(x, -0.235, 0.137, 0.026, 0.017, edge)
    drum(x, -0.235, 0.148, 0.019, 0.01, m)
    lamps.push(m)
  }

  const plate = print(1152, 380)
  const { p, txt } = plate
  p.fillStyle = '#0b2030'
  p.fillRect(0, 0, 1152, 380)
  p.fillStyle = '#32546a'
  p.fillRect(35, 187, 1082, 3)
  txt('启用液冷合约 2.4 亿美元', 576, 103, 96, '#ffcf81')
  txt('命中 2 次推理成本 $5 → $3', 576, 278, 87, '#baf6e8')
  box(bx, 0.198, 0.091, 0.687, 0.267, 0.037, casing, 0.014)
  box(bx, 0.198, 0.109, 0.664, 0.239, 0.024, rubber, 0.007)
  plane(bx, 0.198, 0.124, 0.644, 0.214, plate.mat)
  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 8; i++) {
      const x = bx + side * 0.248
      box(x, -0.061 - i * 0.029, 0.089, 0.089, 0.013, 0.009, edge, 0.004)
    }
    bolt(bx + side * 0.301, -0.316, 0.093)
    bolt(bx + side * 0.301, 0.021, 0.093)
  }
  drum(bx, by, 0.109, 0.182, 0.042, steel)
  ring(bx, by, 0.127, 0.167, 0.012, nickel)
  ring(bx, by, 0.139, 0.153, 0.009, bronze)
  drum(bx, by, 0.14, 0.144, 0.024, rubber)
  ring(bx, by, 0.155, 0.134, 0.007, signal)
  drum(0, 0, 0.013, 0.12, 0.057, edge, button)
  drum(0, 0, 0.042, 0.116, 0.032, buttonLight, button)
  const label = print(416, 190, true)
  plane(0, 0, 0.059, 0.186, 0.085, label.mat, button)
  const bloom = flare(bx, by, 0.161, 0.57, 0.58, amber)

  for (const { parent, m, parts } of batches.values()) {
    const g =
      parts.length === 1
        ? parts[0]!
        : mergeGeometries(
            parts.map((partGeo) => (partGeo.index ? partGeo.toNonIndexed() : partGeo)),
          )
    if (g) parent.add(new Mesh(g, m))
  }
  batches.clear()
  root.updateMatrixWorld(true)

  let round = 0
  let hits = 0
  let age = 0
  let active = false
  let ended = false
  let disposed = false
  let outcome: '' | 'hit' | 'miss' | 'timeout' = ''
  let lockedAt = 0
  let cycle = 0
  let pressTime = 1
  let green = false
  let lastRead = ''
  let beat = 0

  function buttonText(text: string): void {
    label.p.clearRect(0, 0, 416, 190)
    label.txt(text, 208, 101, 149, '#071923', 750)
    label.refresh()
  }

  function readout(): void {
    const color = !outcome ? '#e7f6ff' : outcome === 'hit' ? '#8dffda' : '#ff9179'
    const text = !active
      ? '等待启用'
      : outcome
        ? `${outcome === 'hit' ? '命中 ' : outcome === 'miss' ? '错过 ' : '超时 '}${hits} / 3`
        : `${round + 1} / 3   ${(Math.ceil((timeout - age) * 10) / 10).toFixed(1)}s`
    if (lastRead === text) return
    lastRead = text
    read.p.fillStyle = '#040d17'
    read.p.fillRect(0, 0, 704, 176)
    read.txt(text, 352, 95, 105, color)
    read.refresh()
  }

  function signalColor(color: number): void {
    tint(signal, color, 2.19)
    tint(buttonLight, color, 1.19)
    tint(bloom, color)
    tint(beacon, color)
    flash.color.setHex(color)
  }

  function sweep(): void {
    const wave = waves[round]!
    const progress = Math.max(0, age - lead) / wave.sweep
    const phase = Math.abs(1 - (progress % 2))
    const value = wave.reverse ? phase : 1 - phase
    needle.rotation.z = -toAngle(value)
    const inside = value >= wave.start && value <= wave.end
    if (inside && !green) sound('tick')
    green = inside
    signalColor(green ? mint : amber)
    tint(lamps[round]!, green ? mint : amber, green ? 2 : 1)
    if (Math.floor(age / 0.48) > beat) {
      beat = Math.floor(age / 0.48)
      if (!inside) sound('tap')
    }
    readout()
  }

  function startRound(): void {
    outcome = ''
    beat = 0
    green = false
    scale(dial, round)
    buttonText('锁定')
    sweep()
  }

  function lock(expired: boolean): void {
    const hit = !expired && green
    if (hit) hits++
    outcome = hit ? 'hit' : expired ? 'timeout' : 'miss'
    lockedAt = age
    cycle = Math.max(3.36, lockedAt + 1.02)
    const color = hit ? mint : red
    tint(lamps[round]!, color, 2.23)
    signalColor(color)
    buttonText(hit ? '命中' : expired ? '超时' : '错过')
    readout()
    sound(hit ? 'rank' : 'drop')
  }

  function press(): void {
    if (ended || outcome) return
    if (!active) {
      active = true
      pressTime = age = 0
      startRound()
      sound('train')
    } else if (age >= lead) {
      pressTime = 0
      lock(false)
    }
  }

  const touchRay = new Ray()
  const pushed = v(0, 0, 0)
  const touchPlane = new Plane(v(0, 0, 1), -buttonZ)
  const inverse = new Matrix4()

  function pointer(type: RushPointerEventType, ray: Ray | null): boolean | undefined {
    if (ended || type !== 'down' || !ray) return undefined
    root.updateWorldMatrix(true, false)
    touchRay.copy(ray).applyMatrix4(inverse.copy(root.matrixWorld).invert())
    if (
      touchRay.intersectPlane(touchPlane, pushed) &&
      Math.hypot(pushed.x - bx, pushed.y - by) < 0.188
    ) {
      press()
      return true
    }
    return undefined
  }

  function key(k: string): boolean | undefined {
    if (['e', ' ', 'space', 'enter'].includes(k)) {
      press()
      return true
    }
    return undefined
  }

  function tick(_t: number, dt: number): void {
    if (ended || !active) return
    pressTime += dt
    age += dt
    button.position.z = 0.15 - 0.041 * Math.sin(Math.min(1, pressTime / 0.29) * Math.PI)
    beads.position.y = (age * 0.21) % 0.066
    for (;;) {
      if (!outcome && age >= timeout) {
        const current = age
        age = timeout
        sweep()
        lock(true)
        age = current
      }
      if (!outcome || age < cycle) break
      if (++round === waves.length) {
        ended = true
        signalColor(hits >= 2 ? mint : red)
        buttonText(hits >= 2 ? '达标' : '失败')
        done(hits)
        return
      }
      age -= cycle
      const carry = age
      age = 0
      startRound()
      age = carry
      sound('news')
    }
    if (!outcome) sweep()
    const pulse = outcome
      ? Math.exp(-(age - lockedAt) * 3.27)
      : green
        ? 0.85
        : 0.17 + 0.15 * Math.cos((age * Math.PI) / 0.24)
    flash.intensity = 0.1 + 0.72 * pulse
    beacon.opacity = 0.38 + 0.62 * pulse
    bloom.opacity = 0.25 + 0.69 * pulse
    tint(fluid, hits >= 2 ? mint : frost, 0.77 + hits * 0.23 + pulse * 0.31)
  }

  function hint(): string {
    if (!active) return '按「启用」签约 · 花费 2.4 亿美元'
    if (outcome) {
      return `${outcome === 'hit' ? '压力锁定' : outcome === 'miss' ? '错过绿区' : '本轮超时'} · 命中 ${hits} / 3`
    }
    return `指针进绿区时按「锁定」 · 命中 ${hits} / 3`
  }

  function view(aspect: number) {
    const height = Math.max(1.26, 1.68 / aspect, Math.min(1.6, aspect - 0.67))
    const d = Math.max(1.54, height * 0.69)
    return {
      eye: [-0.04, 1.57, point[2] + d] as Point3,
      look: [0, 1.321, point[2] + 0.116] as Point3,
      fov: MathUtils.radToDeg(2 * Math.atan(height / 2 / Math.hypot(d - 0.129, 0.244))),
    }
  }

  function destroy(): void {
    if (disposed) return
    disposed = ended = true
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
      if ('map' in m && m.map && typeof m.map === 'object' && 'dispose' in m.map) {
        ;(m.map as { dispose(): void }).dispose()
      }
      m.dispose()
    }
  }

  scale(dial, 0)
  needle.rotation.z = -toAngle(-0.04)
  signalColor(amber)
  buttonText('启用')
  readout()

  return {
    point,
    approach,
    view,
    pointer,
    key,
    tick,
    hint,
    destroy,
    get running() {
      return active && !ended
    },
  }
}
