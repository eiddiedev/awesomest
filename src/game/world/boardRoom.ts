import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { uniform } from 'three/tsl'
import {
  AdditiveBlending,
  Box3,
  BoxGeometry,
  BufferGeometry,
  Color,
  type ColorRepresentation,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Quaternion,
  RepeatWrapping,
  type Scene,
  Shape,
  SphereGeometry,
  SpotLight,
  TorusGeometry,
  Vector3,
} from 'three/webgpu'
import type { MaterialLibrary, ModelLibrary } from '../../engine/core/AssetManager'
import { applyBoardroomHaze, createBoardMotesMesh } from '../../engine/render/tsl/BoardShaders'
import { createFloorGloss } from '../../engine/render/tsl/FloorGloss'
import { bay, createBayGlazingMaterial } from './bay'
import {
  applySceneAnisotropy,
  applyShadowScale,
  flat,
  halo,
  seed,
  setDefaultAnisotropy,
  tex,
} from './geo'

const pi = Math.PI
const half = pi / 2
export const desktopY = 0.762
export const centerZ = -8.92

// The office and boardroom share a skyline. This room looks diagonally across
// the waterfront and catches the last clear sunlight before the marine layer.
function outside(scene: Scene): (t: number) => void {
  const view = new Group()
  view.position.set(1, -0.14, -7.95)
  view.rotation.y = 0.473
  const run = bay(view, 'board')
  scene.add(view)

  const glazing = createBayGlazingMaterial({ instanced: true })
  const rand = seed(859)
  const cityGeo = new BoxGeometry()
  const dimens = new Float32Array(35 * 3)
  const city = new InstancedMesh(cityGeo, glazing, 35)
  const unit = new Object3D()
  for (let i = 0; i < 35; i++) {
    const h = 1.1 + rand() * 5.9
    unit.position.set(-12 - rand() * 26, -4 + h * 0.5, -10 + rand() * 43)
    unit.rotation.y = rand() * 0.5
    const sx = 1 + rand() * 1.3
    const sz = 1 + rand() * 1.6
    unit.scale.set(sx, h, sz)
    unit.updateMatrix()
    city.setMatrixAt(i, unit.matrix)
    dimens[i * 3] = sx
    dimens[i * 3 + 1] = h
    dimens[i * 3 + 2] = sz
  }
  cityGeo.setAttribute('aDimen', new InstancedBufferAttribute(dimens, 3))
  city.instanceMatrix.needsUpdate = true
  scene.add(city)

  // Enclose the western horizon so the water does not terminate abruptly
  // when looking straight through the side glazing.
  const hillTints = ['#bc9285', '#a4827b', '#796c7d'] as const
  for (let j = 0; j < 3; j++) {
    const line = new PlaneGeometry(245, 1, 268, 1)
    const p = line.attributes.position!
    for (let i = 0; i <= 268; i++) {
      const x = p.getX(i)
      const height =
        1.48 * Math.sin(x * 0.191 + j * 0.83) +
        0.7 * Math.cos(x * 0.398) +
        0.27 * Math.cos(x * 0.84) +
        rand() * 0.36
      p.setY(i, 1.9 - j * 1.33 + height)
      p.setY(i + 269, -6.31)
    }
    const hills = tex(512, 128, (ctx, w, h) => {
      ctx.fillStyle = hillTints[j]!
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 5800; i++) {
        const x = rand() * w
        const y = rand() * h
        ctx.fillStyle = i % 3 ? '#49353d1a' : '#ffc18f12'
        ctx.fillRect(x, y, 1.42, 2.8)
      }
      for (let i = 0; i < 245; i++) {
        ctx.fillStyle = i % 2 ? '#fcd08ecc' : '#e6e5b497'
        ctx.fillRect(rand() * w, h * (0.28 + rand() * 0.48), 1.52, 1.41)
      }
    })
    hills.wrapS = RepeatWrapping
    hills.repeat.x = 4
    const o = new Mesh(line, new MeshBasicNodeMaterial({ map: hills }))
    o.rotation.y = half
    o.position.set(-95 + j * 9, 0, 0)
    scene.add(o)
  }
  return (t: number) => run(t)
}

type FormRow = readonly [number, number, number, number?, number?]

function form(rows: readonly FormRow[], count = 28, exp = 0.62): BufferGeometry {
  const verts: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const bow = (t: number) => Math.sign(t) * Math.abs(t) ** exp
  for (let k = 0; k < rows.length; k++) {
    const [y, w, d, z = 0, curve = 0] = rows[k]!
    for (let j = 0; j <= count; j++) {
      const a = (pi * 2 * j) / count
      const c = bow(Math.cos(a))
      const s = bow(Math.sin(a))
      verts.push(c * w, y, z + s * d + curve * c * c)
      uv.push(j / count, k / (rows.length - 1))
      if (k && j) {
        const n = k * (count + 1) + j
        const prev = n - count - 1
        index.push(prev - 1, n - 1, prev, prev, n - 1, n)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(verts, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

function tabletop(): BufferGeometry {
  const w = 0.927
  const d = 2.716
  const r = 0.274
  const path = new Shape()
  path.moveTo(w - r, -d)
  path.absarc(w - r, -d + r, r, -half, 0, false)
  path.absarc(w - r, d - r, r, 0, half, false)
  path.absarc(-w + r, d - r, r, half, pi, false)
  path.absarc(-w + r, -d + r, r, pi, pi + half, false)
  const g = new ExtrudeGeometry(path, {
    depth: 0.044,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelThickness: 0.009,
    bevelSize: 0.009,
    curveSegments: 7,
  })
  const pos = g.attributes.position!
  const uv = g.attributes.uv!
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getY(i)
    pos.setX(i, x * (1 - 0.104 * (z / d) ** 2))
    uv.setXY(i, z / (2 * d) + 0.5, x / (2 * w) + 0.5)
  }
  g.rotateX(-half)
  g.computeVertexNormals()
  return g
}

interface BoardRig {
  place(
    g: BufferGeometry,
    m: Material,
    x: number,
    y: number,
    z: number,
    w?: number,
    h?: number,
    d?: number,
    rx?: number,
    ry?: number,
    rz?: number,
    cast?: boolean,
  ): void
  box(
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle?: number,
    cast?: boolean,
  ): void
  panel(
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle?: number,
    rx?: number,
  ): void
  rod(
    m: Material,
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    r: number,
    cast?: boolean,
  ): void
  frame(x?: number, y?: number, z?: number, a?: number): void
  finish(): void
}

function rig(scene: Scene): BoardRig {
  const pending = new Map<
    string,
    { g: BufferGeometry; m: Material; cast: boolean; instances: Matrix4[] }
  >()
  const unit = new Object3D()
  const cube = new BoxGeometry()
  const plate = new PlaneGeometry()
  const shaft = new CylinderGeometry(1, 1, 1, 12)
  const q = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const parent = new Matrix4()
  const temp = new Matrix4()

  function frame(x = 0, y = 0, z = 0, a = 0): void {
    parent.makeRotationY(a)
    parent.setPosition(x, y, z)
  }

  function place(
    g: BufferGeometry,
    m: Material,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = 1,
    d = 1,
    rx = 0,
    ry = 0,
    rz = 0,
    cast = true,
  ): void {
    const key = [g.id, m.id, cast].join('/')
    let entry = pending.get(key)
    if (!entry) {
      entry = { g, m, cast, instances: [] }
      pending.set(key, entry)
    }
    unit.position.set(x, y, z)
    unit.rotation.set(rx, ry, rz, 'YXZ')
    unit.scale.set(w, h, d)
    unit.updateMatrix()
    temp.multiplyMatrices(parent, unit.matrix)
    entry.instances.push(temp.clone())
  }

  function box(
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
    cast = true,
  ): void {
    place(cube, m, x, y, z, w, h, d, 0, angle, 0, cast)
  }

  function panel(
    m: Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    angle = 0,
    rx = 0,
  ): void {
    place(plate, m, x, y, z, w, h, 1, rx, angle, 0, false)
  }

  function rod(
    m: Material,
    a: readonly [number, number, number],
    b: readonly [number, number, number],
    r: number,
    cast = true,
  ): void {
    const u = new Vector3(a[0], a[1], a[2])
    const v = new Vector3(b[0], b[1], b[2])
    const p = u.clone().lerp(v, 0.5)
    q.setFromUnitVectors(up, v.clone().sub(u).normalize())
    const rot = new Euler().setFromQuaternion(q, 'YXZ')
    place(shaft, m, p.x, p.y, p.z, r, u.distanceTo(v), r, rot.x, rot.y, rot.z, cast)
  }

  function finish(): void {
    for (const { g, m, cast, instances } of pending.values()) {
      const item = new InstancedMesh(g, m, instances.length)
      instances.forEach((matrix, i) => {
        item.setMatrixAt(i, matrix)
      })
      item.instanceMatrix.needsUpdate = true
      const isBasic = 'isMeshBasicMaterial' in m && Boolean(m.isMeshBasicMaterial)
      item.castShadow = cast && !isBasic
      item.receiveShadow = !isBasic
      scene.add(item)
    }
    pending.clear()
  }

  return { place, box, panel, rod, frame, finish }
}

interface BoardPalette {
  stone: MeshStandardNodeMaterial
  marble: MeshStandardNodeMaterial
  wall: MeshStandardNodeMaterial
  walnut: MeshStandardNodeMaterial
  fabric: MeshStandardNodeMaterial
  bronze: MeshStandardNodeMaterial
  black: MeshStandardNodeMaterial
  ink: MeshStandardNodeMaterial
  hide: MeshStandardNodeMaterial
  seam: MeshStandardNodeMaterial
  brass: MeshStandardNodeMaterial
  ceiling: MeshStandardNodeMaterial
  shade: MeshBasicNodeMaterial
  strip: MeshBasicNodeMaterial
}

function seating(R: BoardRig, palette: BoardPalette): void {
  const { place, box, rod, panel, frame } = R
  const { hide, ink, bronze, black, shade, seam } = palette
  const back = form(
    [
      [0.402, 0.19, 0.032, 0.202, -0.023],
      [0.438, 0.247, 0.049, 0.202, -0.054],
      [0.523, 0.267, 0.058, 0.202, -0.06],
      [0.61, 0.268, 0.056, 0.207, -0.059],
      [0.795, 0.273, 0.05, 0.245, -0.057],
      [0.92, 0.264, 0.048, 0.262, -0.061],
      [1.037, 0.246, 0.041, 0.272, -0.045],
      [1.068, 0.227, 0.035, 0.274, -0.044],
      [1.084, 0.171, 0.018, 0.273, -0.033],
      [1.087, 0.001, 0.001, 0.271],
    ],
    32,
    0.56,
  )
  const seat = form(
    [
      [0.369, 0.158, 0.142, -0.025],
      [0.382, 0.239, 0.204, -0.025],
      [0.398, 0.271, 0.24, -0.026],
      [0.435, 0.277, 0.249, -0.022],
      [0.471, 0.258, 0.229, -0.022],
      [0.485, 0.214, 0.184, -0.022],
      [0.48, 0.001, 0.001, -0.022],
    ],
    32,
    0.52,
  )
  const strap = form(
    [
      [0.657, 0.268, 0.055, 0.215, -0.057],
      [0.661, 0.269, 0.056, 0.216, -0.057],
      [0.673, 0.268, 0.056, 0.219, -0.057],
      [0.676, 0.267, 0.055, 0.219, -0.057],
    ],
    26,
    0.54,
  )
  const cushion = new RoundedBoxGeometry(0.042, 0.037, 0.312, 2, 0.013)
  const rail = new RoundedBoxGeometry(0.024, 0.032, 0.324, 1, 0.009)
  const wheels = new CylinderGeometry(0.028, 0.028, 0.04, 12)
  const hand = new CylinderGeometry(0.021, 0.018, 0.223, 14)
  const rng = seed(941)

  function chair(x: number, z: number, angle: number): void {
    frame(x, 0, z, angle)
    panel(shade, 0, 0.007, 0, 1.57, 1.54, 0, -half)
    place(seat, hide, 0, 0, 0)
    place(back, hide, 0, 0, 0)
    place(strap, seam, 0, 0, 0, 1.017, 1, 1.014)
    for (const s of [-1, 1] as const) {
      place(rail, bronze, s * 0.283, 0.648, -0.026)
      place(cushion, hide, s * 0.283, 0.671, -0.026)
      place(hand, bronze, s * 0.278, 0.535, -0.155, 1, 1, 1, 0.156, 0, s * 0.088)
      rod(bronze, [s * 0.267, 0.427, 0.136], [s * 0.281, 0.65, 0.11], 0.016)
    }
    box(black, 0, 0.352, 0, 0.274, 0.075, 0.314)
    rod(bronze, [0, 0.087, 0], [0, 0.337, 0], 0.031)
    rod(black, [0, 0.077, 0], [0, 0.207, 0], 0.047, false)
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * pi) / 5 + angle * 0.214
      const dx = 0.279 * Math.cos(a)
      const dz = 0.279 * Math.sin(a)
      rod(ink, [0, 0.117, 0], [dx, 0.068, dz], 0.016, false)
      place(wheels, black, dx, 0.034, dz, 1, 1, 1, half, -a, 0, false)
    }
  }

  for (const side of [-1, 1] as const) {
    for (let i = 0; i < 5; i++) {
      const z = centerZ + (i - 2) * 1.029
      chair(
        side * (1.238 + rng() * 0.071 - (i === 0 ? 0.036 : 0)),
        z,
        side * half + (rng() - 0.5) * 0.154,
      )
    }
  }
  chair(0.008, centerZ - 2.986, pi - 0.058)
  frame()
}

function windowLight(scene: Scene, shadowMapScale = 1): DirectionalLight {
  const sky = new HemisphereLight(0xd5e2ff, 0xb78c72, 0.86)
  scene.add(sky)
  const sun = new DirectionalLight(0xffe4b4, 5.12)
  sun.position.set(-11, 4.169, -14.142)
  sun.target.position.set(0, 0.385, -8.73)
  sun.castShadow = true
  applyShadowScale(sun, 2048, 2048, shadowMapScale)
  Object.assign(sun.shadow.camera, {
    left: -6.8,
    right: 6.8,
    top: 5.38,
    bottom: -5.38,
    near: 0.15,
    far: 26,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.000046
  sun.shadow.normalBias = 0.0046
  scene.add(sun, sun.target)
  const key = new PointLight(0xffd29a, 4.77, 6.4, 2)
  key.position.set(0.17, 2.687, -7.06)
  scene.add(key)
  const foyer = new PointLight(0xffca86, 5.5, 4.87, 2)
  foyer.position.set(0.0, 2.44, -1.73)
  scene.add(foyer)
  const edge = new SpotLight(0xffd199, 20, 5, 0.815, 0.74, 2)
  edge.position.set(3.66, 3.17, -8.88)
  edge.target.position.set(4.445, 0.967, -8.91)
  scene.add(edge, edge.target)
  return sun
}

function motes(scene: Scene): (t: number) => void {
  const rng = seed(23)
  const v: number[] = []
  for (let i = 0; i < 590; i++) {
    v.push(-4.47 + rng() * 8.83, 0.16 + rng() * 2.89, -4.27 - rng() * 9.32)
  }
  const tick = uniform(0)
  scene.add(createBoardMotesMesh(v, tick))
  return (t: number) => {
    tick.value = t
  }
}

function table(R: BoardRig, p: BoardPalette): void {
  const { place, panel, box, frame } = R
  const { walnut, bronze, black, shade, ink } = p
  frame(0, 0, centerZ)
  const cap = tabletop()
  place(cap, walnut, 0, desktopY - 0.053, 0)
  place(cap, bronze, 0, 0.697, 0, 0.993, 0.235, 0.998)
  place(cap, black, 0, 0.673, 0, 0.961, 0.394, 0.983)
  panel(shade, 0, 0.006, 0, 3.19, 7.72, 0, -half)
  const foot = form(
    [
      [0, 0.441, 0.206],
      [0.024, 0.442, 0.208],
      [0.07, 0.399, 0.19],
      [0.591, 0.344, 0.141],
      [0.648, 0.408, 0.187],
    ],
    32,
    0.62,
  )
  for (const s of [-1, 1] as const) {
    place(foot, ink, 0, 0.014, s * 1.57)
    place(foot, bronze, 0, 0.053, s * 1.57, 1.017, 0.046, 1.017)
    panel(shade, 0, 0.008, s * 1.57, 1.57, 1.02, 0, -half)
    panel(shade, 0, 0.009, s * 1.57, 1.21, 0.64, 0, -half)
    for (let j = -9; j <= 9; j++) {
      const x = j * 0.034
      box(walnut, x, 0.346, s * 1.57 + 0.186, 0.026, 0.525, 0.019)
      box(walnut, x, 0.346, s * 1.57 - 0.186, 0.026, 0.525, 0.019)
    }
    box(ink, 0, desktopY + 0.0003, s * 1.073, 0.122, 0.002, 0.731)
    box(bronze, 0.009, desktopY + 0.0014, s * 1.073, 0.088, 0.001, 0.716)
    box(black, -0.045, desktopY + 0.0014, s * 1.073, 0.014, 0.001, 0.718)
  }
  frame()
}

function brassArt(R: BoardRig, p: BoardPalette): void {
  const { box, place, panel, frame } = R
  const { ink, walnut, bronze, brass, black, marble, shade, strip } = p
  // Credenza and a cast-metal orbital sculpture in the wall niche.
  frame(4.274, 0, -8.95, -half)
  box(black, 0, 0.101, 0, 4.02, 0.18, 0.377)
  box(walnut, 0, 0.464, 0, 4.218, 0.646, 0.518)
  box(marble, 0, 0.809, 0, 4.277, 0.057, 0.561)
  box(bronze, 0, 0.772, 0.261, 4.193, 0.008, 0.01)
  box(strip, 0, 0.139, 0.243, 4.056, 0.009, 0.007, 0, false)
  for (let i = -58; i <= 58; i++)
    box(walnut, i * 0.0355, 0.458, 0.266, 0.027, 0.586, 0.018, 0, false)
  for (let i = -1; i <= 1; i++) box(black, i * 1.05, 0.464, 0.278, 0.004, 0.602, 0.01)
  panel(shade, 0.068, 0.84, 0.043, 1.42, 0.611, 0, -half)
  box(ink, 0.067, 0.885, 0.043, 0.829, 0.085, 0.308)
  box(bronze, 0.067, 0.926, 0.043, 0.801, 0.014, 0.292)
  const orbit = new TorusGeometry(0.35, 0.027, 12, 76)
  for (let i = 0; i < 4; i++) {
    place(
      orbit,
      i === 1 ? brass : bronze,
      0.018 + i * 0.03,
      1.305,
      0.017,
      1.19 - i * 0.124,
      1.08,
      0.78,
      0.245,
      -0.782 + i * 0.51,
      0.618 - i * 0.38,
    )
  }
  place(new SphereGeometry(0.117, 32, 16), black, 0.08, 1.295, 0.036)
  frame()
}

function wallMark(R: BoardRig): void {
  const map = tex(1024, 448, (ctx, w) => {
    ctx.fillStyle = '#f8d19d'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '300 188px Georgia, "Times New Roman"'
    ctx.fillText('32', w / 2, 148)
    ctx.font = '500 42px Arial'
    ctx.fillText('B O A R D R O O M', w / 2, 328)
    ctx.fillRect(w / 2 - 16, 251, 32, 2.2)
  })
  const sign = new MeshStandardNodeMaterial({
    map,
    transparent: true,
    roughness: 0.36,
    metalness: 0.23,
  })
  R.panel(sign, 1.806, 1.52, -1.686, 1.91, 0.834, -half)
  R.panel(sign, 3.337, 1.77, -3.662, 1.66, 0.726)
}

export interface BoardRoomHandle {
  update: (t: number) => void
  setFloorReflection: (enabled: boolean) => void
  setShadowMapScale: (scale: number) => void
  setAnisotropy: (anisotropy: number) => void
}

export function room(
  scene: Scene,
  materials: MaterialLibrary,
  units: ModelLibrary,
  floorReflection?: boolean,
  shadowMapScale?: number,
  anisotropy = 4,
): BoardRoomHandle {
  setDefaultAnisotropy(anisotropy)
  scene.environmentIntensity = 0.34
  const cities = outside(scene)
  const air = motes(scene)
  const mobile = typeof innerWidth !== 'undefined' && innerWidth < 800
  const sun = windowLight(scene, shadowMapScale ?? (mobile ? 0.5 : 1))

  const raw = (color: ColorRepresentation, roughness = 0.45, metalness = 0.03) =>
    new MeshStandardNodeMaterial({ color, roughness, metalness })
  const lit = (color: ColorRepresentation) => new MeshBasicNodeMaterial({ color })
  const metal = materials.metal(1, 1, 0xdeb284)
  metal.roughness = 0.64
  metal.metalness = 0.54
  const glow = halo()
  const shade = flat(0x060604, { map: glow, transparent: true, opacity: 0.9, depthWrite: false })
  const strip = lit(0xffd69a)

  const p: BoardPalette = {
    stone: materials.stone(1.4, 1.4, 0xd0c4b6),
    marble: materials.marble(1.4, 0.91, 0xdbd1c4),
    wall: materials.walnut(0.86, 1.13, 0x926952),
    walnut: materials.walnut(2.04, 0.86, 0x835b4b),
    fabric: materials.fabric(5.1, 7.81, 0x818991),
    bronze: metal,
    black: raw(0x161516, 0.38, 0.22),
    ink: raw(0x302721, 0.4, 0.23),
    hide: materials.leather(1.92, 1.14, 0x514c4a),
    seam: raw(0x281c15, 0.52),
    brass: raw(0xc8a06c, 0.25, 0.72),
    ceiling: materials.plaster(3, 4, 0xb0a8a0),
    shade,
    strip,
  }
  for (const m of Object.values(p)) {
    if (m instanceof MeshStandardNodeMaterial) applyBoardroomHaze(m)
  }

  const { stone, marble, wall, fabric, bronze, ink, black, brass, ceiling } = p
  p.walnut.roughness = 0.92
  p.walnut.normalScale.setScalar(0.22)
  p.hide.normalScale.setScalar(0.22)
  p.stone.normalScale.setScalar(0.21)
  p.marble.normalScale.setScalar(0.1)
  p.marble.roughness = 0.35
  p.fabric.roughness = 1

  const R = rig(scene)
  const { box, panel, place, rod, frame } = R
  const bright = lit(new Color(2.97, 2.23, 1.42))
  const cove = flat(0xfdb370, {
    map: glow,
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const gallery = materials.marble(1.2, 1.96, 0x938e7b)
  applyBoardroomHaze(gallery)

  // A closed vestibule. The only opening faces the elevator at z = 0.
  box(black, 0, -0.105, -7.25, 9.35, 0.166, 14.61, 0, false)
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 12; j++) {
      box(
        marble,
        (i - 3.5) * 1.15,
        -0.018,
        -0.6 - j * 1.2,
        1.148,
        0.036,
        1.198,
        ((i + j) % 2) * pi,
        false,
      )
    }
  }
  box(fabric, 0, 0.0025, centerZ, 5.648, 0.005, 8.117, 0, false)
  for (const s of [-1, 1] as const) {
    box(ink, 2.774 * s, 0.005, centerZ, 0.013, 0.001, 8.041, 0, false)
    box(ink, 0, 0.005, centerZ + 4.004 * s, 5.564, 0.001, 0.012, 0, false)
    box(wall, s * 1.452, 1.7, 0.066, 0.944, 3.4, 0.14)
    box(black, s * 1.456, 0.063, -0.006, 0.938, 0.125, 0.059)
    box(bronze, s * 1.456, 0.132, -0.027, 0.938, 0.013, 0.019)
    box(wall, s * 2.008, 1.75, -1.795, 0.184, 3.5, 3.616)
    box(ink, s * 1.9, 0.052, -1.795, 0.047, 0.11, 3.62)
    for (let j = 0; j < 3; j++) {
      box(s > 0 ? gallery : wall, s * 1.867, 1.562, -0.609 - j * 1.171, 0.101, 2.76, 1.163)
      box(bronze, s * 1.812, 1.569, -1.193 - j * 1.171, 0.013, 2.77, 0.009)
    }
    box(bronze, s * 1.832, 2.992, -1.779, 0.077, 0.051, 3.49)
    box(strip, s * 1.808, 2.975, -1.779, 0.025, 0.017, 3.49, 0, false)
    panel(cove, s * 1.79, 2.84, -1.779, 5.83, 0.71, -s * half)
    box(strip, s * 1.835, 0.151, -1.779, 0.033, 0.009, 3.48, 0, false)
    box(gallery, s * 3.221, 1.78, -3.677, 2.779, 3.56, 0.131)
    box(ink, s * 3.227, 0.076, -3.775, 2.773, 0.15, 0.067)
    box(bronze, s * 1.832, 1.604, -3.657, 0.129, 3.185, 0.172)
    box(black, s * 1.833, 1.603, -3.556, 0.061, 3.191, 0.051)
    box(brass, s * 1.854, 1.604, -3.759, 0.012, 3.18, 0.027)
    for (let k = 0; k < 11; k++)
      box(wall, s * (4.481 - 0.091 * k), 1.779, -3.77, 0.057, 3.55, 0.091)
    box(wall, s * 1.53, 3.049, -1.75, 0.78, 0.223, 3.53)
    box(bronze, 1.114 * s, 2.953, -1.76, 0.039, 0.037, 3.552)
    box(strip, s * 1.164, 3.011, -1.766, 0.059, 0.014, 3.45, 0, false)
  }
  box(wall, 0, 2.987, 0.064, 1.967, 0.874, 0.135)
  box(bronze, 0, 3.192, -3.679, 3.769, 0.082, 0.174)
  box(ceiling, 0, 3.159, -1.75, 4.17, 0.163, 3.812)
  box(ceiling, 0, 3.451, -3.684, 4.179, 0.516, 0.166)
  for (let j = 0; j < 3; j++) {
    box(black, 0, 3.052, -0.712 - 1.095 * j, 0.832, 0.084, 0.148)
    for (let s = 0; s < 3; s++) {
      rod(
        bright,
        [s * 0.26 - 0.26, 3.002, -0.712 - 1.095 * j],
        [s * 0.26 - 0.26, 3.026, -0.712 - 1.095 * j],
        0.036,
        false,
      )
    }
  }
  wallMark(R)

  // Lacquered panels, bronze shadow lines and an inlaid stone recess.
  box(ink, 4.688, 1.864, -8.995, 0.245, 3.728, 10.89)
  for (let i = 0; i < 11; i++) {
    const z = -4.145 - i * 0.932
    box(i >= 3 && i <= 7 ? gallery : wall, 4.559, 1.813, z, 0.082, 3.621, 0.925)
    box(bronze, 4.515, 1.815, z - 0.466, 0.014, 3.61, 0.008)
  }
  for (let i = 0; i < 2; i++) {
    const z = -6.45 - 4.65 * i
    box(bronze, 4.469, 1.774, z, 0.126, 3.54, 0.053)
    box(strip, 4.395, 1.752, z, 0.013, 3.14, 0.013, 0, false)
    panel(cove, 4.377, 1.796, z, 0.464, 4.091, -half)
  }
  box(ink, 4.469, 0.088, -9.023, 0.115, 0.175, 10.77)
  box(brass, 4.412, 0.168, -9.01, 0.022, 0.019, 10.696)
  brassArt(R, p)

  // Full-height insulated corner glazing. The mullions cast real sun shadows.
  const glass = raw(0x7e99aa, 0.135, 0.15)
  glass.opacity = 0.062
  glass.transparent = true
  glass.depthWrite = false
  glass.side = DoubleSide
  const windowSpan = (width: number, count: number) => {
    const span = width / count
    box(ink, 0, 0.112, 0, width, 0.222, 0.215)
    box(stone, 0, 0.215, 0.013, width, 0.047, 0.264)
    box(black, 0, 3.531, 0, width, 0.238, 0.225)
    for (let i = 0; i <= count; i++) {
      const x = -width / 2 + span * i
      box(ink, x, 1.805, 0, 0.094, 3.58, 0.155)
      box(bronze, x, 1.806, 0.083, 0.058, 3.562, 0.021)
      box(black, x, 1.786, 0.096, 0.021, 3.477, 0.009)
      if (i < count) panel(glass, x + 0.5 * span, 1.825, -0.033, span - 0.066, 3.174)
    }
    box(black, 0, 2.817, 0.007, width, 0.054, 0.112)
    box(bronze, 0, 2.81, 0.062, width, 0.037, 0.018)
  }
  frame(0, 0, -14.284)
  windowSpan(9.156, 5)
  frame(-4.516, 0, -8.965, half)
  windowSpan(10.682, 6)
  frame()

  // Recessed coffer and suspended bronze lighting fixture.
  box(ceiling, 0, 3.706, -8.999, 9.37, 0.169, 10.946)
  for (const s of [-1, 1] as const) {
    box(wall, 3.975 * s, 3.49, -8.993, 1.32, 0.231, 10.843)
    box(bronze, 3.338 * s, 3.374, -8.996, 0.072, 0.052, 10.758)
    box(strip, 3.266 * s, 3.479, -8.967, 0.031, 0.021, 10.693, 0, false)
    box(wall, 0, 3.484, -8.986 + 4.978 * s, 6.679, 0.229, 0.918)
    box(strip, 0, 3.485, -8.986 + 4.48 * s, 6.557, 0.018, 0.029, 0, false)
    for (let i = 0; i < 8; i++) {
      const z = -4.423 - 1.304 * i
      const x = s * 3.79
      rod(ink, [x, 3.349, z], [x, 3.379, z], 0.077, false)
      rod(bright, [x, 3.342, z], [x, 3.351, z], 0.047, false)
      panel(cove, x, 3.334, z, 0.497, 0.497, 0, -half)
    }
  }
  for (let i = -26; i <= 26; i++) {
    box(wall, i * 0.122, 3.598, -8.962, 0.099, 0.052, 8.942, 0, false)
  }
  const ring = new TorusGeometry(1, 0.013, 8, 96)
  for (let i = 0; i < 3; i++) {
    const z = centerZ + (i - 1) * 1.31
    const r = i === 1 ? 0.861 : 0.671
    const y = i === 1 ? 2.647 : 2.516
    place(ring, brass, 0, y, z, r, r, r, half)
    place(ring, bright, 0, y - 0.024, z, r, r, 0.74, half, 0, 0, false)
    place(ring, bronze, 0, y + 0.026, z, r, r, 0.84, half)
    for (let k = 0; k < 3; k++) {
      const a = (k * pi * 2) / 3 + 0.8
      const x = Math.cos(a) * r
      const d = z + Math.sin(a) * r
      rod(ink, [x, y, d], [x, 3.594, d], 0.0045, false)
    }
  }

  table(R, p)
  seating(R, p)
  R.finish()

  const initialReflection =
    floorReflection ?? (typeof innerWidth === 'undefined' || innerWidth >= 840)
  const gloss = createFloorGloss(scene, marble.normalMap, initialReflection)
  gloss.mesh.scale.set(0.675, 1.068, 1)
  gloss.mesh.position.z = -7.216
  gloss.mesh.name = 'Boardroom stone reflection'
  gloss.mesh.userData.isFloorGloss = true
  gloss.mesh.userData.floorGlossEnabled = initialReflection

  if (units?.plant) {
    const plant = units.plant.clone()
    const b = new Box3().setFromObject(plant)
    const size = b.getSize(new Vector3())
    const center = b.getCenter(new Vector3())
    const f = 1.465 / size.y
    plant.scale.multiplyScalar(f)
    plant.position.set(3.73 - f * center.x, -b.min.y * f, -12.87 - f * center.z)
    scene.add(plant)
  }

  applySceneAnisotropy(scene, anisotropy)

  return {
    update(t: number) {
      cities(t)
      air(t)
    },
    setFloorReflection(enabled: boolean) {
      gloss.mesh.userData.floorGlossEnabled = enabled
      gloss.setEnabled(enabled)
    },
    setShadowMapScale(scale: number) {
      applyShadowScale(sun, 2048, 2048, scale)
    },
    setAnisotropy(value: number) {
      setDefaultAnisotropy(value)
      applySceneAnisotropy(scene, value)
    },
  }
}
