// Physical 8F playout desk. Local XY is the inclined face, +Z points out
// of the controls. Only a completed take is committed to the rush timeline.
import {
  BoxGeometry,
  Color,
  type Group,
  type Material,
  MathUtils,
  Matrix4,
  type Mesh,
  type MeshBasicNodeMaterial,
  type MeshStandardNodeMaterial,
  type Object3D,
  Plane,
  Ray,
  Raycaster,
  type Scene,
  Vector3,
} from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { batch, box, dispose, flat, group, panel, seed, solid, tex } from '../world/geo'
import type { Point2, Point3 } from '../world/walk'
import {
  advanceRush,
  modelBoard,
  type RushDeviceHandle,
  type RushDeviceView,
  type RushPointerEventType,
  type RushRate,
  type RushState,
  rate,
} from './rushModel'

const clamp = MathUtils.clamp
const HOLD = 0.8
const railY = 0.116
const reach = 0.331
const keysY = -0.143
const takeY = -0.263
const takeX = 0.197
const labels = ['官网静默', 'X 直播', '现场发布会'] as const
const extras = ['信用 +5', '好评 +5', '好评 +10'] as const
const positions = [-0.25, 0, 0.25] as const
const priceX = (n: number): number => ((n - 1) * reach * 2) / 15 - reach
const green = '#88ffe1'
const white = '#f4f9ff'
const amber = '#ffca78'
const blue = '#a5cce6'
const money = (n: number): string => (n < 0 ? '−' : '') + (Math.abs(n) / 10).toFixed(1)

// Keep close finishes deliberately ambiguous. No score, rank, or outcome is
// displayed or committed before the release. An unselected channel leaves
// the outlook open whenever the three launch methods disagree.
function outlook(launch: RushState): -1 | 0 | 1 {
  const { gap } = modelBoard(launch)
  if (gap > 2) return 1
  return gap < -2 ? -1 : 0
}

const forecasts = ['机会渺茫', '胜负难料', '有望登顶'] as const
const forecastInk = ['#ff9c92', amber, green] as const

const text = (
  p: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  px: number,
  color = white,
  align: CanvasTextAlign = 'left',
  weight = 600,
): void => {
  p.font = `${weight} ${px}px "Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif`
  p.textAlign = align
  p.textBaseline = 'middle'
  p.fillStyle = color
  p.fillText(str, x, y)
}

function glass(p: CanvasRenderingContext2D, w: number, h: number): void {
  const g = p.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#142735')
  g.addColorStop(0.48, '#0c1c28')
  g.addColorStop(1, '#05101a')
  p.fillStyle = g
  p.fillRect(0, 0, w, h)
  p.fillStyle = '#bbecff08'
  for (let y = 0; y < h; y += 4) p.fillRect(0, y, w, 1)
}

function engraving(p: CanvasRenderingContext2D, w: number, h: number): void {
  // Screen-printed price scale, certification marks, and grain in the anodised deck.
  const rng = seed(8632)
  p.fillStyle = '#f3f6fb'
  for (let i = 0; i < 2600; i++) {
    p.globalAlpha = rng() * 0.046
    p.fillRect(rng() * w, rng() * h, rng() * 142 + 5, 0.85)
  }
  p.globalAlpha = 1
  const u = (x: number) => (x / 0.84 + 0.5) * w
  const v = (y: number) => (0.5 - y / 0.65) * h
  for (let n = 1; n <= 16; n++) {
    const x = u(priceX(n))
    const major = [1, 4, 8, 12, 16].includes(n)
    p.fillStyle = major ? '#f0f7ff' : '#91a3b7'
    p.fillRect(x - 2, v(0.097), 4, major ? 21 : 13)
    text(p, String(n), x, v(0.07), major ? 34 : 29, major ? '#f1f5fe' : '#a9b9cc', 'center')
  }
  for (const x of [-0.388, 0.388]) {
    for (const y of [-0.288, 0.288]) {
      p.fillStyle = '#141923'
      p.beginPath()
      p.arc(u(x), v(y), 18, 0, Math.PI * 2)
      p.fill()
      p.fillStyle = '#6c7682'
      p.beginPath()
      p.arc(u(x) - 1, v(y) - 1, 14, 0, Math.PI * 2)
      p.fill()
      p.save()
      p.translate(u(x), v(y))
      p.rotate(rng() * 2.6)
      p.fillStyle = '#1c252e'
      p.fillRect(-12, -2, 24, 4)
      p.restore()
    }
  }
  p.fillStyle = '#8599af77'
  p.fillRect(u(-0.366), v(-0.205), u(0.366) - u(-0.366), 2)
  text(p, '08   /   SHOW CONTROL', u(-0.354), v(-0.232), 24, '#bac7d7')
}

function face(
  parent: Object3D,
  material: Material,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
): Mesh {
  const o = panel(parent, material, width, height, x, y, z)
  o.receiveShadow = true
  return o
}

interface ChannelPreview extends RushRate {
  expense: number
  outlook: -1 | 0 | 1
}

interface ChannelKey {
  cap: Group
  shell: MeshStandardNodeMaterial
  led: MeshBasicNodeMaterial
  pressed: number
}

export interface ConsoleSelection {
  price: number
  channel: number
}

export interface CreateConsoleOptions {
  space: { scene: Scene }
  state: RushState
  sound?: SoundPlayer
  done: (value: ConsoleSelection) => void
}

export function createConsole({
  space,
  state,
  sound = () => {},
  done,
}: CreateConsoleOptions): RushDeviceHandle {
  const point: Point3 = [1.51, 1.158, -4.3]
  const approach: Point2 = [1.51, -3.43]
  const root = group(space.scene, point[0], point[1], point[2])
  root.name = '08 • Playout'
  root.rotation.x = -Math.PI / 2 + 0.455

  let price = clamp(Math.round(state.price || 8), 1, 16)
  let channel = -1
  let drag: number | null = null
  let holding = false
  let hold = 0
  let armed = false
  let closed = false
  let started = false
  let hover: string | number = ''
  let levels: ChannelPreview[] = []
  let notice = ''
  let alertTime = 0
  let forecast: -1 | 0 | 1 = 0

  const standardCost = rate({ ...state, cooling: undefined }).cost
  const black = solid(0x0e1520, 0.42, 0.21)
  const aluminium = solid(0xb2bfcb, 0.35, 0.5)
  const graphite = solid(0x394555, 0.52, 0.26)
  const rim = solid(0x758494, 0.33, 0.46)
  const deck = solid(0x475261, 0.67, 0.18)
  const rubber = solid(0x171f2a, 0.76, 0.04)
  deck.emissive.setHex(0x061831)
  rim.emissive.setHex(0x111e36)
  aluminium.emissive.setHex(0x34424e)
  graphite.emissive.setHex(0x091328)

  // The underside sleeves over the old controller. Its cast pedestal stays in place.
  box(root, rubber, 0.892, 0.692, 0.105, 0, 0, -0.064, 0.035)
  box(root, rim, 0.88, 0.681, 0.058, 0, 0, -0.023, 0.026)
  box(root, black, 0.86, 0.662, 0.034, 0, 0, -0.007, 0.018)
  box(root, deck, 0.843, 0.651, 0.019, 0, 0, 0.004, 0.009)
  for (const sign of [-1, 1] as const) {
    box(root, black, 0.021, 0.568, 0.034, sign * 0.433, 0, -0.012, 0.009)
    box(root, aluminium, 0.009, 0.474, 0.023, sign * 0.437, 0, -0.002, 0.004)
  }
  face(
    root,
    flat(0xffffff, { map: tex(1680, 1300, engraving), transparent: true, depthWrite: false }),
    0.84,
    0.65,
    0,
    0,
    0.0138,
  )

  const targets: Object3D[] = []
  function target<T extends Object3D>(obj: T, id: string | number): T {
    obj.userData.control = id
    targets.push(obj)
    return obj
  }

  // Full-width screens are separate, inset glass panes. Prices and all three
  // post-launch balances refresh together for each integer detent.
  function lcd(x: number, y: number, w: number, h: number, px: number, py: number) {
    box(root, black, w + 0.017, h + 0.017, 0.015, x, y, 0.016, 0.007)
    const map = tex(px, py)
    face(root, flat(0xffffff, { map }), w, h, x, y, 0.024)
    return map
  }

  const meter = lcd(0, 0.238, 0.742, 0.119, 1484, 238)
  const balance = lcd(0, -0.019, 0.752, 0.111, 1504, 222)

  function paint(): void {
    const step = advanceRush(state, price)
    levels = positions.map((_, i) => {
      const launch = advanceRush(step, i)
      return { ...rate(launch), expense: step.cash - launch.cash, outlook: outlook(launch) }
    })
    const first = levels[0]!
    forecast =
      channel >= 0
        ? levels[channel]!.outlook
        : levels.every((q) => q.outlook === first.outlook)
          ? first.outlook
          : 0
    const { cost, refund } = first
    meter.draw((p, w, h) => {
      glass(p, w, h)
      text(p, 'API 定价', 38, 55, 57, blue)
      text(p, '$ / 百万 token', 38, 161, 54, white)
      p.fillStyle = '#507487'
      p.fillRect(456, 28, 2, 182)
      p.fillRect(899, 28, 2, 182)
      p.shadowColor = '#2dffcf77'
      p.shadowBlur = 18
      text(p, `$${price}`, 675, 127, 173, green, 'center', 700)
      p.shadowBlur = 0
      text(p, `推理成本  $${cost}`, 949, 66, 58, cost < standardCost ? green : white)
      const msg =
        state.contract === 'presale'
          ? refund
            ? `已扣预售退款 ${refund / 10} 亿`
            : '预售限价 $8'
          : state.contract === 'bet'
            ? '未登顶另退 16 亿'
            : cost < standardCost
              ? '液冷已生效'
              : '低价更易冲榜'
      text(p, msg, 949, 165, 53, refund || state.contract === 'bet' ? amber : blue)
    })
    balance.draw((p, w, h) => {
      glass(p, w, h)
      text(p, '首夜预计余额  /  亿美元', w / 2, 47, 52, blue, 'center')
      levels.forEach(({ net }, i) => {
        const x = w / 2 + positions[i]! * 2000
        if (channel === i) {
          p.fillStyle = '#2e82784a'
          p.fillRect(x - 239, 85, 478, 125)
        }
        if (i) {
          p.fillStyle = '#527283'
          p.fillRect(x - 251, 87, 2, 108)
        }
        text(p, money(net), x, 148, 106, net < 0 ? '#ff908a' : green, 'center', 670)
      })
    })
  }

  // A carriage on two runners. Pointer picking is done on the actual grip,
  // end stops and track. A drag can continue beyond the edge of the housing.
  const bed = target(box(root, black, 0.753, 0.038, 0.011, 0, railY, 0.019, 0.005), 'rail')
  bed.name = 'API • fader rail'
  box(root, rim, 0.718, 0.006, 0.006, 0, railY, 0.024, 0.002)
  target(
    face(
      root,
      flat(0, { transparent: true, opacity: 0, depthWrite: false }),
      0.778,
      0.114,
      0,
      0.104,
      0.026,
    ),
    'rail',
  )
  const line = box(root, flat(0x66f6cd), 1, 0.005, 0.002, 0, railY, 0.028)
  const knob = group(root, priceX(price), railY, 0)
  knob.name = 'API • carriage'
  box(knob, black, 0.069, 0.089, 0.024, 0, 0, 0.032, 0.009)
  target(box(knob, aluminium, 0.065, 0.086, 0.029, 0, 0, 0.049, 0.008), 'grip')
  target(box(knob, graphite, 0.054, 0.074, 0.014, 0, 0, 0.062, 0.005), 'grip')
  const ribs = batch(knob, new BoxGeometry(), rim)
  for (const x of [-1, 1] as const) {
    for (let j = 0; j < 3; j++) {
      ribs.put((0.009 + 0.006 * j) * x, 0, 0.07, 0.0023, 0.058, 0.003)
    }
  }
  ribs.end()
  const needle = flat(0xffbf6b)
  target(box(knob, needle, 0.0065, 0.084, 0.003, 0, 0, 0.0715), 'grip')

  const keys: ChannelKey[] = positions.map((x, i) => {
    const cap = group(root, x, keysY, 0)
    cap.name = `Channel • ${labels[i]!}`
    box(root, black, 0.241, 0.109, 0.017, x, keysY, 0.02, 0.008)
    const shell = solid(0x617283, 0.43, 0.16)
    target(box(cap, shell, 0.226, 0.095, 0.032, 0, 0, 0.039, 0.011), i)
    const top = tex(446, 178, (p, w) => {
      text(p, labels[i]!, w / 2, 52, 66, '#ffffff', 'center', 650)
      text(p, extras[i]!, w / 2, 128, 49, '#d4e9ff', 'center', 540)
    })
    target(
      face(cap, flat(0xffffff, { map: top, transparent: true }), 0.218, 0.088, 0, 0, 0.0555),
      i,
    )
    const led = flat(0x52657b)
    box(cap, led, 0.144, 0.004, 0.002, 0, -0.039, 0.056, 0.001)
    return { cap, shell, led, pressed: 0 }
  })

  // Recessed red playout switch with guard rails and a segmented hold lamp.
  box(root, black, 0.369, 0.106, 0.018, takeX, takeY, 0.019, 0.008)
  for (const s of [-1, 1] as const) {
    box(root, rim, 0.015, 0.108, 0.062, takeX + s * 0.185, takeY, 0.04, 0.007)
  }
  const take = group(root, takeX, takeY, 0)
  const red = solid(0xbc2d31, 0.33, 0.1)
  take.name = 'ON AIR'
  target(box(take, red, 0.334, 0.088, 0.04, 0, 0, 0.042, 0.012), 'take')
  const legend = tex(644, 144, (p) => {
    p.beginPath()
    p.arc(112, 73, 24, 0, 2 * Math.PI)
    p.fillStyle = '#fff6ee'
    p.fill()
    text(p, 'ON AIR', 364, 75, 94, '#fff', 'center', 750)
  })
  target(
    face(take, flat(0xffffff, { map: legend, transparent: true }), 0.318, 0.072, 0, 0, 0.063),
    'take',
  )
  const status = tex(680, 88)
  face(
    root,
    flat(0xffffff, { map: status, transparent: true }),
    0.34,
    0.044,
    -0.186,
    -0.267,
    0.0145,
  )
  const lights = batch(root, new BoxGeometry(), flat(0xffffff))
  const lightCount = 16
  for (let i = 0; i < lightCount; i++) {
    lights.put(-0.342 + i * 0.0205, -0.3, 0.017, 0.017, 0.008, 0.004, 0x1d303d)
  }
  const strip = lights.end()!
  const color = new Color()
  let display = ''
  let lit = -1
  let ready = false

  function indicators(): void {
    const preview = `冲榜预估  ·  ${forecasts[forecast + 1]!}`
    const msg = started
      ? '正在发布'
      : alertTime > 0
        ? notice
        : holding
          ? '保持按住'
          : armed
            ? '再按 E 发布'
            : preview
    if (msg !== display) {
      display = msg
      status.draw((p, w, h) => {
        p.clearRect(0, 0, w, h)
        text(
          p,
          msg,
          0,
          48,
          58,
          msg === preview ? forecastInk[forecast + 1]! : channel < 0 ? amber : green,
        )
      })
    }
    const n = started ? lightCount : Math.floor((hold / HOLD) * lightCount)
    const enabled = channel >= 0 && !holding
    if (n !== lit || enabled !== ready) {
      lit = n
      ready = enabled
      for (let i = 0; i < lightCount; i++) {
        strip.setColorAt(i, color.setHex(i < n ? 0xff6654 : i === 0 && ready ? 0x65fbd1 : 0x1b2d36))
      }
      if (strip.instanceColor) strip.instanceColor.needsUpdate = true
    }
  }

  const pick = new Raycaster()
  const inverse = new Matrix4()
  const local = new Ray()
  const plane = new Plane(new Vector3(0, 0, 1), -0.052)
  const v = new Vector3()

  function position(ray: Ray): number | null {
    local.copy(ray).applyMatrix4(inverse)
    return local.intersectPlane(plane, v) ? v.x : null
  }

  function reset(): void {
    holding = false
    hold = 0
    armed = false
    drag = null
  }

  function setPrice(raw: number): void {
    const n = clamp(Math.round(raw), 1, 16)
    if (n === price) return
    price = n
    armed = false
    alertTime = 0
    sound('tick')
    paint()
  }

  function choose(i: number): void {
    reset()
    channel = i
    keys[i]!.pressed = 0.14
    alertTime = 0
    sound('tap')
    paint()
    indicators()
  }

  function prompt(msg: string): void {
    notice = msg
    alertTime = 1.05
    sound('tick')
    indicators()
  }

  function complete(): void {
    if (started || closed || channel < 0) return
    started = true
    hold = HOLD
    indicators()
    done({ price, channel })
  }

  function pointer(type: RushPointerEventType, ray: Ray | null): boolean {
    if (closed || started) return false
    if (type === 'cancel' || type === 'up') {
      const took = holding || drag !== null
      if (holding || drag !== null) reset()
      if (type === 'cancel') hover = ''
      indicators()
      return took
    }
    if (!ray) return false
    if (type === 'move' && drag !== null) {
      const x = position(ray)
      if (x !== null) setPrice(1 + (15 * ((x - drag) / reach + 1)) / 2)
      return true
    }
    pick.ray.copy(ray)
    const id = pick.intersectObjects(targets, false)[0]?.object.userData.control as
      | string
      | number
      | undefined
    hover = id ?? ''
    if (type === 'move') {
      if (holding && id !== 'take') {
        reset()
        indicators()
      }
      return id !== undefined
    }
    if (type !== 'down') return false
    reset()
    alertTime = 0
    if (typeof id === 'number') {
      choose(id)
    } else if (id === 'grip' || id === 'rail') {
      const x = position(ray)
      if (x === null) return false
      drag = id === 'grip' ? x - priceX(price) : 0
      if (id === 'rail') setPrice(1 + (15 * (x / reach + 1)) / 2)
    } else if (id === 'take') {
      if (channel < 0) prompt('先选上方按键')
      else {
        holding = true
        sound('tap')
      }
    }
    indicators()
    return id !== undefined
  }

  function key(k: string): boolean {
    if (closed || started || holding || drag !== null) return false
    if (k === 'arrowleft' || k === 'arrowright') {
      setPrice(price + (k === 'arrowleft' ? -1 : 1))
    } else if (['1', '2', '3'].includes(k)) {
      choose(Number(k) - 1)
    } else if (k === 'arrowdown' || k === 'arrowup') {
      choose(
        channel < 0 ? (k === 'arrowdown' ? 0 : 2) : (channel + (k === 'arrowdown' ? 1 : 2)) % 3,
      )
    } else if (k === 'e' || k === 'enter') {
      if (channel < 0) prompt('按 1 / 2 / 3 选择')
      else if (armed) complete()
      else {
        armed = true
        alertTime = 0
        sound('tap')
        indicators()
      }
    } else {
      return false
    }
    return true
  }

  function tick(t: number, dt: number): void {
    if (closed || started) return
    const damp = (a: number, b: number, s = 28) => MathUtils.damp(a, b, s, dt)
    alertTime = Math.max(0, alertTime - dt)
    knob.position.x = damp(knob.position.x, priceX(price), drag === null ? 33 : 64)
    knob.position.z = damp(knob.position.z, drag === null ? 0 : -0.005)
    const left = -reach - 0.014
    line.scale.x = knob.position.x - left
    line.position.x = left + line.scale.x / 2
    needle.color.setHex(drag !== null || hover === 'grip' || hover === 'rail' ? 0x89ffdb : 0xffc081)
    keys.forEach((item, i) => {
      const { cap, shell, led, pressed } = item
      item.pressed = Math.max(0, pressed - dt)
      cap.position.z = damp(
        cap.position.z,
        pressed > 0 ? -0.015 : channel === i ? -0.008 : hover === i ? 0.004 : 0,
      )
      shell.color.setHex(i === channel ? 0x146753 : hover === i ? 0x8198a8 : 0x657989)
      shell.emissive.setHex(i === channel ? 0x074437 : hover === i ? 0x132432 : 0x0d1620)
      led.color.setHex(channel === i ? 0x8dffdc : hover === i ? 0xd9efff : 0x384554)
    })
    if (holding) hold = Math.min(HOLD, hold + dt)
    take.position.z = damp(take.position.z, holding ? -0.019 : hover === 'take' ? 0.003 : 0)
    const pulse =
      channel < 0
        ? 0.055
        : holding
          ? 0.95
          : armed || hover === 'take'
            ? 0.78
            : 0.49 + 0.15 * Math.sin(t * 4)
    red.emissive.setRGB(pulse, 0.016 * pulse, 0.013 * pulse)
    red.color.setHex(channel < 0 ? 0x692d33 : 0xc12c2b)
    indicators()
    root.updateMatrixWorld(true)
    if (hold >= HOLD - 1e-6) complete()
  }

  function hint(): string {
    if (started) return '正在接通发布现场'
    if (holding) return `继续按住 ON AIR　${Math.floor((100 * hold) / HOLD)}%`
    if (armed) return '再按 E 确认发布，调价或切换方式可取消'
    if (drag !== null) return `每百万 Token $${price}　·　价格越低，越容易冲榜`
    if (channel < 0) return '拖动推杆定价，再按下发布方式键'
    const cost =
      channel === 0
        ? '官网静默，公信力 +5'
        : `${channel === 1 ? '全网推送 ' : '首发补贴 '}${money(levels[channel]!.expense)} 亿美元`
    return `${cost}　·　长按 ON AIR`
  }

  function view(aspect: number): RushDeviceView {
    const h = globalThis.innerHeight || 800
    const safe = clamp(1 - 166 / h, 0.42, 0.84)
    const eye = new Vector3(0, -0.245, 0.94)
    const look = new Vector3(0, -0.023, 0.021)
    const fov =
      (2 * Math.atan(Math.max(0.394 / safe, 0.541 / Math.max(0.25, aspect))) * 180) / Math.PI
    return {
      eye: root.localToWorld(eye).toArray() as Point3,
      look: root.localToWorld(look).toArray() as Point3,
      fov,
    }
  }

  function destroy(): void {
    if (closed) return
    closed = true
    reset()
    root.removeFromParent()
    dispose(root)
  }

  paint()
  tick(0, 0)
  inverse.copy(root.matrixWorld).invert()
  return { point, approach, view, pointer, key, tick, hint, destroy }
}
