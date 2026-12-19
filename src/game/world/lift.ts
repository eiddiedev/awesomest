import {
  BoxGeometry,
  Color,
  Group,
  MathUtils,
  type Mesh,
  type MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  PointLight,
} from 'three/webgpu'
import type { MaterialLibrary } from '../../engine/core/AssetManager'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { add, batch, box, flat, gradient, group, panel, rod, seed, solid, tex } from './geo'
import type { PlayerController } from './walk'

export type FloorId = '36F' | '32F' | '8F' | 'B3'

export const floors: Record<FloorId, string> = {
  '36F': 'CEO 办公室',
  '32F': '董事会议室',
  '8F': '发布会场',
  B3: '算力中心',
}

const legend = ['EXECUTIVE OFFICE', 'BOARDROOM', 'AUDITORIUM', 'COMPUTE HALL'] as const
const keys = Object.keys(floors) as FloorId[]
const pi = Math.PI

export interface ElevatorHandle {
  root: Group
  open(progress: number): void
  set(level: string, travel?: string): void
}

export function elevator(materials: MaterialLibrary): ElevatorHandle {
  const root = group(new Group())
  const brass = solid(0xc19c66, 0.328, 0.71)
  const dark = solid(0x212225, 0.3, 0.42)
  const bronze = solid(0x86654e, 0.296, 0.65)
  const wall = materials.walnut(0.95, 1.8, 0x9a816e)
  const stone = materials.marble(1.2, 1.64, 0x645c58)
  const lamp = flat(new Color(2.97, 1.83, 0.842))
  const blades: { s: number; leaf: Group }[] = []
  const pads: { o: Mesh; variants: [MeshBasicNodeMaterial, MeshBasicNodeMaterial] }[] = []

  const steel = tex(512, 1024, (p, w, h) => {
    const r = seed(936)
    p.fillStyle = gradient(
      p,
      0,
      0,
      w,
      0,
      '#44392e',
      '#958272',
      '#635a52',
      '#5d5144',
      '#857665',
      '#504639',
      '#302b28',
    )
    p.fillRect(0, 0, w, h)
    p.fillStyle = gradient(p, 0, 0, 0, h, '#f1cc974e', '#1c202700', '#00000057', '#ffddb534')
    p.fillRect(0, 0, w, h)
    for (let j = 0; j < 18_000; j++) {
      p.fillStyle = r() > 0.47 ? '#fff3d109' : '#15161610'
      p.fillRect(r() * w, r() * h, 0.564, r() * 150)
    }
  })

  const doors = new MeshStandardNodeMaterial({
    map: steel,
    metalness: 0.37,
    roughness: 0.379,
    emissiveMap: steel,
    emissive: 0x968c81,
  })

  const display = tex(1080, 208)
  const show = flat(0xffffff, { map: display })
  const plate = (
    parent: Group,
    m: MeshBasicNodeMaterial,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const o = panel(parent, m, w, h, x, y, z)
    o.rotation.y = pi
    return o
  }

  box(root, stone, 3.26, 0.087, 2.87, 0, -0.043, 0.5 * 2.87)
  box(root, wall, 3.22, 2.817, 0.121, 0, 1.396, 2.823)
  box(root, dark, 3.28, 0.166, 2.9, 0, 2.745, 1.372)
  box(root, lamp, 2.9, 0.017, 2.095, 0, 2.657, 1.461)
  box(root, dark, 1.413, 0.044, 1.957, 0, 2.644, 1.461)

  for (const s of [-1, 1] as const) {
    box(root, brass, 0.062, 2.619, 0.186, s * 1.01, 1.307, -0.04)
    box(root, dark, 0.139, 2.685, 0.092, s * 1.08, 1.34, -0.051)
    box(root, bronze, 0.118, 2.68, 0.121, s * 1.08, 1.34, -0.07)
    box(root, lamp, 0.009, 2.53, 0.011, s * 1.139, 1.328, -0.137)
    box(root, dark, 0.654, 2.651, 0.11, s * 1.294, 1.326, 0.246)
    box(root, brass, 0.053, 2.63, 0.061, s * 0.992, 1.316, 0.307)
    box(root, wall, 0.127, 2.759, 2.75, s * 1.593, 1.366, 1.462)
    for (const z of [0.346, 0.975, 1.615, 2.273, 2.715]) {
      box(root, brass, 0.049, 2.641, 0.025, s * 1.515, 1.327, z)
    }
    box(root, lamp, 0.02, 2.585, 0.024, s * 1.516, 1.337, 0.397)
    box(root, lamp, 0.023, 2.58, 0.039, s * 1.49, 1.334, 2.682)
    rod(root, brass, 0.026, [s * 1.428, 0.935, 0.533], [s * 1.428, 0.935, 2.679], 20)
    for (const z of [0.621, 2.47]) {
      rod(root, brass, 0.017, [s * 1.422, 0.937, z], [s * 1.548, 0.937, z])
    }
    box(root, brass, 0.119, 0.17, 2.71, s * 1.487, 0.087, 1.372)
    box(root, brass, 0.015, 0.008, 2.152, s * 1.273, 0.006, 1.45)
    box(root, dark, 0.321, 2.644, 0.106, s * 1.193, 1.322, 2.713)
    const leaf = group(root, s * 0.487, 0, 0.1)
    box(leaf, doors, 0.996, 2.59, 0.064, 0, 1.287, 0)
    box(leaf, brass, 0.016, 2.59, 0.073, -s * 0.49, 1.292, 0)
    blades.push({ s, leaf })
  }

  box(root, dark, 2.281, 0.16, 0.305, 0, 2.625, -0.031)
  box(root, brass, 2.292, 0.026, 0.317, 0, 2.556, -0.035)
  box(root, bronze, 2.383, 0.194, 0.103, 0, 2.521, 0.241)
  box(root, dark, 1.9, 0.314, 0.028, 0, 2.173, 2.749)
  plate(root, show, 1.49, 0.288, 0, 2.173, 2.731)
  panel(root, show, 1.233, 0.236, 0, 2.341, 0.317)

  const outer = group(root, 0, 0, -0.153, 'lift')
  box(outer, dark, 0.316, 0.59, 0.055, -1.397, 1.37, 0.025, 0.018)
  plate(outer, show, 0.281, 0.063, -1.397, 1.559, -0.01)
  const btn = tex(260, 355, (p, w, h) => {
    p.fillStyle = '#171717'
    p.fillRect(0, 0, w, h)
    p.strokeStyle = '#ffcf8d'
    p.lineWidth = 12
    for (const s of [-1, 1]) {
      p.beginPath()
      p.moveTo(59, 175 + s * 42)
      p.lineTo(130, 175 + s * 112)
      p.lineTo(201, 175 + s * 42)
      p.stroke()
    }
  })
  plate(outer, flat(0xffffff, { map: btn }), 0.195, 0.27, -1.393, 1.348, -0.009)

  for (let n = 0; n < 4; n++) {
    const floorKey = keys[n]!
    const floorLegend = legend[n]!
    const y = 1.864 - n * 0.273
    const x = 1.273
    const pad = group(root, x, y, 0.321, `floor-${floorKey}`)
    box(pad, brass, 0.376, 0.194, 0.042, 0, 0, 0, 0.027)
    const variants: [MeshBasicNodeMaterial, MeshBasicNodeMaterial] = [0, 1].map((j) =>
      flat(0xffffff, {
        map: tex(448, 219, (p, w, h) => {
          p.fillStyle = j ? '#e1bf8b' : '#201f20'
          p.fillRect(0, 0, w, h)
          p.fillStyle = j ? '#19171a' : '#ffe3ab'
          p.textAlign = 'center'
          p.font = '600 115px Arial'
          p.fillText(floorKey, 224, 121)
          p.font = '600 28px Arial'
          p.fillText(floorLegend, 224, 178)
        }),
      }),
    ) as [MeshBasicNodeMaterial, MeshBasicNodeMaterial]
    const o = panel(pad, variants[0], 0.343, 0.165, 0, 0, 0.022)
    pads.push({ o, variants })
  }

  const ribs = batch(root, new BoxGeometry(), bronze)
  for (let i = 0; i < 53; i++) ribs.put((i - 26) * 0.039, 1.32, 2.751, 0.017, 2.603, 0.035)
  ribs.end()
  box(root, brass, 2.232, 0.132, 0.018, 0, 0.087, 2.702)
  rod(root, brass, 0.028, [-1.435, 0.938, 2.688], [1.435, 0.938, 2.688])
  for (let i = 0; i < 6; i++) {
    box(root, i % 2 ? brass : dark, 1.968, 0.008, 0.052, 0, 0.004, 0.038 * i - 0.003)
  }
  add(root, new PointLight(0xffdeb2, 3.485, 3.55, 1.83), 0, 2.416, 1.451)

  function open(progress: number): void {
    const eased = MathUtils.smoothstep(progress, 0, 1)
    for (const b of blades) b.leaf.position.x = b.s * (0.498 + 0.982 * eased)
  }

  let cached = ''
  function set(level: string, travel = ''): void {
    if (cached === level + travel) return
    cached = level + travel
    display.draw((p, w, h) => {
      p.fillStyle = '#121215'
      p.fillRect(0, 0, w, h)
      p.fillStyle = '#ffe1ab'
      p.font = '560 116px Arial'
      p.fillText(level, 56, 144)
      p.fillStyle = '#f1dfbd'
      p.font = '500 54px Arial'
      const idx = keys.indexOf(level as FloorId)
      p.fillText(travel || (idx >= 0 ? legend[idx]! : ''), 360, 128)
    })
    pads.forEach(({ o, variants }, i) => {
      o.material = variants[level === keys[i] ? 1 : 0]
    })
  }

  set('36F')
  open(0)
  return { root, open, set }
}

export interface TripStep {
  door: number
  arrived?: boolean
}

export function elevatorTrip(
  me: PlayerController,
  level: FloorId,
  dest: FloorId,
  lift: ElevatorHandle,
  dock: (dest: FloorId) => void,
  sound: SoundPlayer,
  isReady?: () => boolean,
): (dt: number) => TripStep {
  me.stop()
  me.zoom = 1
  const number = (id: FloorId) => (id === 'B3' ? -3 : Number.parseInt(id, 10))
  const from = number(level)
  const to = number(dest)
  const duration = 1.46 + Math.abs(to - from) * 0.018
  const { x, z, pitch, yaw } = me
  const { smoothstep, lerp, clamp } = MathUtils
  let elapsed = 0
  let closing = false
  let waiting = false
  let docked = false
  let opening = false

  return (dt: number): TripStep => {
    elapsed += dt
    const blend = smoothstep(elapsed, 0, 0.54)
    me.x = x * (1 - blend)
    me.z = lerp(z, 1.973, blend)
    me.pitch = lerp(pitch, -0.057, blend)
    me.yaw = (1 - blend) * Math.atan2(Math.sin(yaw), Math.cos(yaw))
    const t = elapsed - 0.49
    if (t < 0) return { door: 1 }
    if (!closing) {
      sound('slide')
      closing = true
    }
    if (t < 0.83) return { door: clamp(1 - t / 0.83, 0, 1) }
    if (!docked) {
      if (isReady && !isReady()) {
        if (!waiting) {
          sound('cabin')
          lift.set(level, to > from ? '▲   UP' : '▼   DOWN')
          waiting = true
        }
        elapsed = 0.49 + 0.83
        return { door: 0 }
      }
      if (!waiting) sound('cabin')
      dock(dest)
      docked = true
    }
    const f = (t - 0.83) / duration
    me.y = 1.64 + 0.014 * Math.sin(6.28 * smoothstep(f, 0, 1))
    if (f < 1) {
      const n = Math.round(lerp(from, to, smoothstep(f, 0, 1)))
      lift.set(n < 0 ? `B${-n}` : n ? `${n}F` : 'L', to > from ? '▲   UP' : '▼   DOWN')
      return { door: 0 }
    }
    if (!opening) {
      sound('news')
      sound('slide')
      lift.set(dest)
      opening = true
    }
    const door = clamp(((f - 1) * duration) / 0.93, 0, 1)
    return { door, arrived: door >= 1 }
  }
}
