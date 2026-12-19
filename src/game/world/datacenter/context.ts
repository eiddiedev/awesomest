import { uniform } from 'three/tsl'
import {
  BoxGeometry,
  type BufferGeometry,
  CatmullRomCurve3,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  FogExp2,
  InstancedMesh,
  type Material,
  type Matrix4,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Scene,
  TorusGeometry,
  TubeGeometry,
  type UniformNode,
  Vector3,
} from 'three/webgpu'
import { cooling, floorSurface, halo, patina, rackSkin, signage } from '../datacenterMats'
import type { FloorBuildDeps } from '../types'
import type { RectBounds } from '../walk'

export const H = Math.PI * 0.5
export const bayZ = [-7.68, -18.08, -28.48] as const

export const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
export const paint = (hex: number, intensity = 1): Color => new Color(hex).multiplyScalar(intensity)

export const palette = {
  black: 0x11171c,
  dark: 0x27313a,
  iron: 0x485765,
  silver: 0x9ba7a8,
  zinc: 0x869495,
  copper: 0xb66031,
  orange: 0xea8c25,
  petrol: 0x156777,
  signal: 0xce4125,
  frost: 0x9edefa,
  full: 0xffffff,
} as const

export interface DatacenterContext {
  scene: Scene
  obstacles: RectBounds[]
  time: UniformNode<'float', number>
  updates: ((t: number, dt?: number) => void)[]
  rand: () => number
  geoms: {
    cube: BoxGeometry
    tube: CylinderGeometry
    ring: TorusGeometry
    face: PlaneGeometry
  }
  mats: {
    steel: MeshStandardNodeMaterial
    satin: MeshStandardNodeMaterial
    enamel: MeshStandardNodeMaterial
    flat: MeshBasicNodeMaterial
    concrete: Material
    grate: Material
    posts: Material
    aged: Material
    aprons: Material
    skins: Material[]
    glass: Material
    abrasion: Material
    stencilled: Material
    flares: Material
    floors: Material
  }
  colors: {
    white: Color
    yellow: Color
  }
  signs: {
    hazard: Material
    ventilation: Material
    tag: Material
    valve: Material
    seal: Material
    exit: Material
    bays: Material[]
    station: Material
    noStep: Material
    north: Material
    watt: Material
  }
  put: (
    g: BufferGeometry,
    m: Material,
    c: ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w?: number,
    h?: number,
    d?: number,
    rx?: number,
    ry?: number,
    rz?: number,
    q?: Quaternion | null,
  ) => void
  finish: () => void
  box: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: ColorRepresentation,
    m?: Material,
    rx?: number,
    ry?: number,
    rz?: number,
  ) => void
  light: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: ColorRepresentation,
  ) => void
  pipe: (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: ColorRepresentation,
    rx?: number,
    rz?: number,
    m?: Material,
  ) => void
  panel: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    m: Material,
    ry?: number,
    rx?: number,
    c?: ColorRepresentation,
  ) => void
  flare: (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    c: ColorRepresentation,
    ry?: number,
  ) => void
  block: (x: number, z: number, w: number, d: number, p?: number) => void
  strut: (
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    w: number,
    d: number,
    c: ColorRepresentation,
    m?: Material,
    round?: boolean,
  ) => void
  curve: (
    pts: readonly (readonly [number, number, number])[],
    r: number,
    n?: number,
    sides?: number,
  ) => TubeGeometry
  label: (txt: string, sub?: string, style?: string, ratio?: number) => Material
}

export function createDatacenterContext(
  materials?: FloorBuildDeps['materials'],
): DatacenterContext {
  const scene = new Scene()
  const obstacles: RectBounds[] = []
  scene.name = 'B3 · Exchange hall'
  scene.background = new Color(0x0b151f)
  scene.fog = new FogExp2(0x2b4053, 0.0269)
  scene.environmentIntensity = 0.084

  const time = uniform(0)
  const updates: ((t: number, dt?: number) => void)[] = []
  let serial = 5453
  const rand = () => {
    serial = (Math.imul(serial, 1664525) + 1013904223) >>> 0
    return serial / 4294967296
  }

  const batches = new Map<
    string,
    { g: BufferGeometry; m: Material; instances: [Matrix4, ColorRepresentation][] }
  >()
  const obj = new Object3D()
  const cube = new BoxGeometry(1, 1, 1)
  const tube = new CylinderGeometry(1, 1, 1, 12)
  const ring = new TorusGeometry(1, 0.034, 6, 46)
  const face = new PlaneGeometry()

  const steel = new MeshStandardNodeMaterial({ metalness: 0.54, roughness: 0.37 })
  const satin = new MeshStandardNodeMaterial({ metalness: 0.32, roughness: 0.51 })
  const enamel = new MeshStandardNodeMaterial({ metalness: 0.38, roughness: 0.29 })
  const flat = new MeshBasicNodeMaterial()
  const concrete = materials?.stone?.(6, 2, 0x858680) ?? patina(false)
  const grate = materials?.metal?.(2, 1, 0x6b7377) ?? patina(true)
  const posts = materials?.metal?.(1, 3, 0x90979a) ?? grate
  const aged = materials?.metal?.(1, 1, 0xffffff) ?? patina(true)
  const aprons = materials?.stone?.(1, 1, 0x919694) ?? patina(false)
  const cast = new Set<Material>([satin, grate, posts, aprons, aged])

  const skins = [0, 1, 2, 3].map((i) => rackSkin(i, time))
  const glass = cooling(time)
  const abrasion = patina(true)
  const stencilled = signage('B3', 'COMPUTE HALL', 'deck', 3.48)
  const flares = halo()
  const white = paint(0xe0f4ff, 2.47)
  const yellow = paint(0xffb959, 3.1)

  function put(
    g: BufferGeometry,
    m: Material,
    c: ColorRepresentation,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    ry = 0,
    rz = 0,
    q: Quaternion | null = null,
  ): void {
    const key = `${g.id}-${m.id}`
    let entry = batches.get(key)
    if (!entry) {
      entry = { g, m, instances: [] }
      batches.set(key, entry)
    }
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    if (q) obj.quaternion.copy(q)
    else obj.rotation.set(rx, ry, rz)
    obj.updateMatrix()
    entry.instances.push([obj.matrix.clone(), c])
  }

  function finish(): void {
    const tint = new Color()
    for (const { m, g, instances } of batches.values()) {
      const b = new InstancedMesh(g, m, instances.length)
      b.name = `B3 / ${m.name || g.type}`
      for (let i = 0; i < instances.length; i++) {
        const [matrix, c] = instances[i]!
        b.setMatrixAt(i, matrix)
        b.setColorAt(i, tint.set(c))
      }
      b.instanceMatrix.needsUpdate = true
      if (b.instanceColor) b.instanceColor.needsUpdate = true
      b.castShadow = cast.has(m)
      b.receiveShadow = m instanceof MeshStandardNodeMaterial
      scene.add(b)
    }
    batches.clear()
  }

  const box: DatacenterContext['box'] = (x, y, z, w, h, d, c, m = steel, rx = 0, ry = 0, rz = 0) =>
    put(cube, m, c, x, y, z, w, h, d, rx, ry, rz)
  const light: DatacenterContext['light'] = (x, y, z, w, h, d, c) => box(x, y, z, w, h, d, c, flat)
  const pipe: DatacenterContext['pipe'] = (x, y, z, r, h, c, rx = 0, rz = 0, m = steel) =>
    put(tube, m, c, x, y, z, r, h, r, rx, 0, rz)
  const panel: DatacenterContext['panel'] = (x, y, z, w, h, m, ry = 0, rx = 0, c = 0xffffff) =>
    put(face, m, c, x, y, z, w, h, 1, rx, ry)
  const flare: DatacenterContext['flare'] = (x, y, z, w, h, c, ry = 0) =>
    panel(x, y, z, w, h, flares, ry, 0, c)
  const block: DatacenterContext['block'] = (x, z, w, d, p = 0.28) => {
    obstacles.push([x - w * 0.5 - p, x + w * 0.5 + p, z - d * 0.5 - p, z + d * 0.5 + p])
  }

  const up = v(0, 1, 0)
  const strut: DatacenterContext['strut'] = (a, b, w, d, c, m = steel, round = false) => {
    const p = v(a[0], a[1], a[2])
    const q = v(b[0], b[1], b[2])
    const center = p.clone().lerp(q, 0.5)
    const length = p.distanceTo(q)
    const orientation = new Quaternion().setFromUnitVectors(up, q.sub(p).normalize())
    put(round ? tube : cube, m, c, center.x, center.y, center.z, w, length, d, 0, 0, 0, orientation)
  }

  const curve: DatacenterContext['curve'] = (pts, r, n = 13, sides = 6) =>
    new TubeGeometry(new CatmullRomCurve3(pts.map((p) => v(p[0], p[1], p[2]))), n, r, sides, false)

  const label = (txt: string, sub = '', style = 'white', ratio = 2) =>
    signage(txt, sub, style, ratio)

  const hazard = label('', '', 'hazard', 7)
  const ventilation = label('', '', 'vent', 1)
  const tag = label('CAUTION', 'HIGH VOLTAGE', 'warning', 1.37)
  const valve = label('16.8°C', 'RETURN   /   LOOP 02', 'meter', 1.65)
  const seal = label('FIRE DOOR', 'KEEP CLOSED', 'red', 2)
  const exit = label('EXIT', '↑', 'exit', 2.8)
  const bays = ['A1', 'B1', 'C1', 'D1', 'A2', 'B2', 'C2', 'D2', 'A3', 'B3', 'C3', 'D3'].map(
    (id, i) => label(id, i % 4 < 2 ? 'TRAINING' : 'INFERENCE', 'bay', 1.03),
  )
  const station = label('B3', 'COMPUTE HALL', 'wall', 1.28)
  const noStep = label('WATCH YOUR STEP', '', 'orange', 8)
  const north = label('03', 'CHILLED WATER', 'wall', 1.3)
  const watt = label('04', 'SWITCHGEAR', 'wall', 1.3)
  const floors = floorSurface(time, rand)

  return {
    scene,
    obstacles,
    time,
    updates,
    rand,
    geoms: { cube, tube, ring, face },
    mats: {
      steel,
      satin,
      enamel,
      flat,
      concrete,
      grate,
      posts,
      aged,
      aprons,
      skins,
      glass,
      abrasion,
      stencilled,
      flares,
      floors,
    },
    colors: { white, yellow },
    signs: {
      hazard,
      ventilation,
      tag,
      valve,
      seal,
      exit,
      bays,
      station,
      noStep,
      north,
      watt,
    },
    put,
    finish,
    box,
    light,
    pipe,
    panel,
    flare,
    block,
    strut,
    curve,
    label,
  }
}
