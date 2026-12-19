import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  type Group,
  type Material,
  type Mesh,
  type Object3D,
  PlaneGeometry,
  PointLight,
  SpotLight,
  type Texture,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three/webgpu'
import type { MaterialLibrary } from '../../engine/core/AssetManager'
import { glyph, monitors, silk } from '../../ui/displays'
import type { GameState } from '../simulation/model'
import { base, cup, deskLamp, handset, keyboard, notepad } from './deskProps'
import {
  applyShadowScale,
  ball,
  batch,
  box,
  contact,
  cyl,
  type DrawableCanvasTexture,
  flat,
  getDefaultAnisotropy,
  gradient,
  group,
  half,
  mesh,
  panel,
  rod,
  seed,
  solid,
  tex,
} from './geo'

export const metal = solid(0xbc925f, 0.28, 0.84)
export const ink = solid(0x22272c, 0.42, 0.57)
export const chrome = solid(0xbfc7cd, 0.21, 0.89)
export const warm = flat(new Color(3.35, 1.86, 0.73))

const type = ' "Helvetica Neue", "PingFang SC", sans-serif'

export function label(
  root: Object3D,
  txt: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  color = '#ffe6be',
  weight = 500,
): Mesh {
  const map = tex(Math.round((256 * w) / h), 256, (p, W, H) => {
    p.font = `${weight} 187px ${type}`
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.fillStyle = color
    p.fillText(txt, W / 2, H * 0.525, W * 0.974)
  })
  return panel(root, flat(0xffffff, { map, transparent: true, depthWrite: false }), w, h, x, y, z)
}

function terminal(state: GameState): DrawableCanvasTexture {
  const backdrop = silk()
  const screenTex = tex(2432, 932, (p, w, h) => {
    p.drawImage(backdrop, 0, 0, w, h)
    function text(
      s: string,
      x: number,
      y: number,
      size: number,
      bold = 500,
      color = '#edf8fc',
    ): void {
      p.font = `${bold} ${size}px${type}`
      p.fillStyle = color
      p.fillText(s, x, y)
    }
    p.fillStyle = '#0c1521b0'
    p.fillRect(0, 0, w, 61)
    text('◩   FOLD   /   Studio', 47, 42, 28, 650)
    text('文件         编辑         窗口         视图', 395, 42, 25)
    text('SAN FRANCISCO       17:42     ◔', 1980, 42, 25, 600)
    text('●    LIVE TRAINING     /     02', 172, 228, 32, 600, '#83e8c9')
    text(state.model, 160, 418, 159, 660)
    text('Transformer    ·    640 GPU    ·    40.0%', 173, 514, 40, 470, '#adbfcc')
    p.fillStyle = '#ffffff31'
    p.fillRect(172, 591, 850, 5)
    p.fillStyle = '#98f5cd'
    p.fillRect(172, 591, 340, 5)
    p.fillStyle = '#061019cf'
    p.beginPath()
    p.roundRect(1300, 153, 961, 532, 28)
    p.fill()
    text('Loss', 1360, 234, 46, 560)
    text('1.632', 2014, 234, 42, 600, '#b4f8e0')
    const lossTicks = ['2.6', '2.3', '2.0', '1.7', '1.4'] as const
    for (let j = 0; j < 5; j++) {
      p.fillStyle = '#afc8ff24'
      p.fillRect(1370, 316 + 66 * j, 799, 1.4)
      text(lossTicks[j]!, 2182, 323 + 66 * j, 20, 500, '#99aabc')
    }
    const rand = seed(235)
    p.beginPath()
    for (let j = 0; j < 600; j++) {
      const x = 1370 + j * 1.33
      const y = 309 + 226 * (1 - Math.exp(-j / 191)) + Math.sin(j * 0.054) * 5 + (rand() - 0.5) * 32
      if (j === 0) p.moveTo(x, y)
      else p.lineTo(x, y)
    }
    p.lineWidth = 3
    p.strokeStyle = '#97f2d2'
    p.stroke()
    p.lineTo(2169, 581)
    p.lineTo(1370, 581)
    p.fillStyle = gradient(p, 0, 300, 0, 583, '#64ead577', '#64ead505')
    p.fill()
    text(
      '0         2k           4k           6k            8k           10k           12k           14k           16k',
      1371,
      623,
      21,
      500,
      '#a3b2c4',
    )
    p.beginPath()
    p.roundRect(700, 761, 1032, 139, 35)
    p.fillStyle = '#425564b0'
    p.fill()
    for (let i = 0; i < 8; i++) glyph(p, i, 726 + i * 125, 781, 99, 1)
  })
  screenTex.anisotropy = getDefaultAnisotropy()
  return screenTex
}

function curved(
  g: Object3D,
  mat: Material,
  w: number,
  h: number,
  r: number,
  x: number,
  y: number,
  z: number,
): Mesh {
  const geo = new PlaneGeometry(w, h, 72, 1)
  const p = geo.attributes.position!
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / r
    p.setXYZ(i, Math.sin(a) * r, p.getY(i), (1 - Math.cos(a)) * r)
  }
  geo.computeVertexNormals()
  return mesh(g, geo, mat, x, y, z)
}

function screen(root: Object3D, state: GameState): void {
  const g = group(root, 0, 0, -0.274, 'desktop')
  const casing = solid(0x303337, 0.36, 0.7)
  box(g, casing, 0.438, 0.018, 0.236, 0, 0.014, 0.078, 0.009)
  box(g, chrome, 0.394, 0.005, 0.225, 0, 0.006, 0.074, 0.001)
  box(g, casing, 0.102, 0.394, 0.068, 0, 0.21, -0.065, 0.025)
  cyl(g, ink, 0.049, 0.109, 0, 0.34, -0.049, 0.049, 30).rotation.z = half
  const b = batch(g, new BoxGeometry(), casing)
  const width = 1.497
  const H = 0.584
  const R = 1.71
  for (let i = 0; i < 72; i++) {
    const a = ((i - 35.5) * width) / (72 * R)
    b.put(Math.sin(a) * R, 0.4, (1 - Math.cos(a)) * R, width / 72 + 0.00062, H, 0.035, null, 0, -a)
  }
  b.end()
  curved(g, flat(0x090a0c), width - 0.004, H - 0.006, R, 0, 0.4, 0.019)
  const o = curved(
    g,
    flat(0xffffff, { map: terminal(state) }),
    width - 0.024,
    H - 0.024,
    R,
    0,
    0.402,
    0.022,
  )
  o.userData.wide = true
  box(g, ink, 0.231, 0.038, 0.059, 0, 0.691, 0.01, 0.016)
  ball(g, solid(0x102038, 0.15, 0.77), 0.011, 0.011, 0.007, 0, 0.692, 0.039)
  ball(g, flat(0x6fe7c5), 0.003, 0.003, 0.002, 0.034, 0.692, 0.04)

  // Woven power and USB-C lines disappear into the desk grommets.
  for (const k of [-1, 1] as const) {
    const pts: readonly (readonly [number, number, number])[] = [
      [0.042 * k, 0.311, -0.055],
      [0.117 * k, 0.245, -0.139],
      [0.12 * k, 0.065, -0.162],
      [0.094 * k, 0, -0.14],
    ]
    const path = new CatmullRomCurve3(pts.map(([x, y, z]) => new Vector3(x, y, z)))
    mesh(g, new TubeGeometry(path, 25, 0.004, 7, false), ink)
    cyl(g, ink, 0.032, 0.003, 0.096 * k, 0.002, -0.141)
  }
  for (const k of [-1, 1] as const) {
    const sp = group(root, k < 0 ? -1.253 : 0.947, 0.014, k < 0 ? 0.106 : -0.244)
    sp.rotation.y = -k * 0.25
    box(sp, ink, 0.159, 0.267, 0.151, 0, 0.134, 0, 0.018)
    box(sp, metal, 0.14, 0.006, 0.136, 0, 0.004, 0, 0.002)
    for (const [y, r] of [
      [0.095, 0.062],
      [0.21, 0.028],
    ] as const) {
      cyl(sp, solid(0x171a1c), r, 0.014, 0, y, 0.082).rotation.x = half
      mesh(sp, new TorusGeometry(r, 0.0033, 8, 42), chrome, 0, y, 0.091)
      ball(sp, ink, r * 0.56, r * 0.56, r * 0.237, 0, y, 0.09)
    }
  }
}

function executiveChair(room: Object3D, materials: MaterialLibrary, x: number, z: number): Group {
  const g = group(room, x, 0, z, 'sit')
  const hide = materials.leather(1, 1, 0x6c625b)
  hide.roughness = 0.87
  const arm = solid(0x524438, 0.29, 0.65)
  cyl(g, chrome, 0.034, 0.365, 0, 0.252, 0)
  cyl(g, ink, 0.055, 0.15, 0, 0.148, 0)
  for (let j = 0; j < 5; j++) {
    const a = j * 1.25664
    const l = group(g)
    l.rotation.y = a
    rod(l, chrome, 0.025, [0, 0.144, 0], [0.331, 0.079, 0])
    cyl(l, ink, 0.043, 0.067, 0.33, 0.045, 0).rotation.x = half
  }
  box(g, ink, 0.462, 0.079, 0.432, 0, 0.394, 0, 0.035)
  box(g, hide, 0.581, 0.121, 0.543, 0, 0.486, 0.013, 0.058)
  const back = group(g, 0, 0.873, 0.276)
  back.rotation.x = 0.162
  box(back, arm, 0.571, 0.876, 0.102, 0, 0, 0, 0.051)
  box(back, hide, 0.562, 0.865, 0.127, 0, 0.001, -0.025, 0.06)
  for (let i = 0; i < 9; i++) {
    box(back, hide, 0.55, 0.079, 0.103, 0, i * 0.08 - 0.318, -0.062, 0.039)
  }
  box(back, hide, 0.55, 0.16, 0.149, 0, 0.365, -0.067, 0.066)
  for (const k of [-1, 1] as const) {
    const px = k * 0.309
    for (const f of [-1, 1] as const) {
      rod(g, arm, 0.018, [px, 0.429, f * 0.156], [px, 0.704, f * 0.21])
    }
    box(g, hide, 0.068, 0.052, 0.459, px, 0.704, 0, 0.025)
  }
  return g
}

export interface DeskHandle {
  chair: Group
  toggle: () => void
  meter: (t: number) => void
  setShadowMapScale: (scale: number) => void
}

export function desk(
  scene: Object3D,
  materials: MaterialLibrary,
  state: GameState,
  map: Texture,
  shadowMapScale = 1,
): DeskHandle {
  const area = group(scene, -1.05, 0, -9.25)
  const { phone } = monitors(state)
  const surface = group(area, 0, 0.795, 0)
  const walnut = materials.walnut(1.25, 0.76, 0xcfb9a4)
  walnut.roughness = 0.925
  box(area, walnut, 3.51, 0.084, 1.371, 0, 0.752, 0, 0.031, 'sit')
  box(area, metal, 3.477, 0.011, 1.338, 0, 0.708, 0, 0.005)
  box(area, ink, 3.352, 0.047, 1.223, 0, 0.685, 0, 0.014)
  const front = materials.walnut(1.1, 1, 0x9b918b)
  box(area, front, 2.971, 0.52, 0.089, 0, 0.406, -0.478, 0.021)
  for (const d of [-1, 1] as const) {
    box(area, ink, 0.54, 0.101, 0.98, d * 1.33, 0.053, -0.014, 0.028)
    box(area, front, 0.629, 0.592, 1.06, d * 1.33, 0.364, -0.014, 0.034)
    for (let j = 0; j < 3; j++) {
      box(area, walnut, 0.576, 0.178, 0.03, d * 1.33, 0.178 + j * 0.188, 0.526, 0.011)
      box(area, metal, 0.225, 0.009, 0.021, d * 1.33, 0.239 + j * 0.188, 0.55, 0.004)
    }
    box(area, metal, 0.628, 0.011, 1.058, d * 1.33, 0.086, -0.014, 0.005)
    base(area, 1.33 * d, 0.006, 0, 0.643, 1.068, 0.02)
  }
  const flutes = batch(area, new BoxGeometry(), front)
  for (let i = 0; i < 122; i++) flutes.put(-1.511 + i * 0.025, 0.39, -0.554, 0.014, 0.56, 0.022)
  flutes.end()
  const leather = materials.leather(1.4, 1, 0x433833)
  box(surface, leather, 1.49, 0.012, 0.614, 0, 0.007, 0.291, 0.006)
  screen(surface, state)
  const set = group(surface, 0, 0.008, -0.021)
  set.scale.setScalar(0.241)
  keyboard(set)
  base(set, -0.145, 0.03, 1.41, 2, 0.718, 0.03)
  base(set, 1.22, 0.025, 1.457, 0.38, 0.58, 1)
  const book = group(surface, -0.52, 0.003, 0.036)
  book.scale.setScalar(0.268)
  notepad(book, map)
  const mug = group(surface, 0.291, 0, 0.046)
  mug.scale.setScalar(0.254)
  cup(mug, map)
  const tel = group(surface, 0.353, 0, -0.08)
  tel.scale.setScalar(0.237)
  handset(tel, map, phone)
  base(surface, 0.77, 0.014, 0.123, 0.162, 0.163, 1)
  base(surface, 0, 0.01, -0.21, 0.47, 0.241, 0.016)

  // A pair of engraved pen rests and the desk nameplate facing visitors.
  const plaque = group(surface, 0, 0.069, -0.59)
  plaque.rotation.y = Math.PI
  box(plaque, ink, 0.536, 0.129, 0.041, 0, 0, 0, 0.009)
  box(plaque, metal, 0.55, 0.012, 0.082, 0, -0.061, 0, 0.004)
  label(plaque, 'CHIEF EXECUTIVE', 0.425, 0.039, 0, 0.002, 0.022)
  const trays = [ink, walnut, metal] as const
  for (let i = 0; i < 3; i++) {
    box(
      surface,
      trays[i]!,
      0.288,
      0.035,
      0.386,
      1.349,
      i * 0.037 + 0.021,
      0.173,
      0.012,
    ).rotation.y = -0.194 + i * 0.024
  }
  const lamp = group(surface, -2.497, 0, -0.216, 'lamp')
  lamp.scale.setScalar(0.317)
  const toggle = deskLamp(lamp, map, shadowMapScale)
  let lampSpot: SpotLight | null = null
  lamp.traverse((l) => {
    if (l instanceof PointLight || l instanceof SpotLight) {
      l.intensity *= 0.24
      l.distance *= 0.55
      if (l instanceof SpotLight && l.castShadow) lampSpot = l
    }
  })
  const chair = executiveChair(area, materials, 0, 1.132)
  contact(area, map, 0, 1.124, 1.6, 1.41, 0.86)
  return {
    chair,
    toggle,
    meter: telemetry(surface),
    setShadowMapScale(scale: number) {
      if (lampSpot) applyShadowScale(lampSpot, 1024, 1024, scale)
    },
  }
}

// Second panel on a pivot mount. The model index lives on the physical dry-erase board.
function telemetry(root: Object3D): (t: number) => void {
  const g = group(root, -1.027, 0.012, -0.137, 'desktop')
  g.rotation.y = 0.449
  const body = solid(0x202021, 0.41, 0.65)
  box(g, body, 0.291, 0.019, 0.193, 0, 0.005, -0.029, 0.009)
  box(g, chrome, 0.071, 0.46, 0.039, 0, 0.241, -0.061, 0.014)
  cyl(g, body, 0.081, 0.086, 0, 0.394, -0.036).rotation.x = half
  box(g, body, 0.407, 0.704, 0.038, 0, 0.415, 0, 0.014)
  const vents = batch(g, new BoxGeometry(), ink)
  for (let i = -14; i < 15; i++) vents.put(0.012 * i, 0.64, -0.021, 0.006, 0.105, 0.004)
  vents.end()
  const data = tex(780, 1376, (p, w, h) => {
    p.fillStyle = gradient(p, 0, 0, w, h, '#0c141c', '#101921', '#081722')
    p.fillRect(0, 0, w, h)
    function put(
      value: string,
      x: number,
      y: number,
      n: number,
      color = '#f8fff9',
      weight = 530,
    ): void {
      p.font = `${weight} ${n}px ${type}`
      p.fillStyle = color
      p.fillText(value, x, y)
    }
    const light = '#71f4ce'
    const dim = '#8da2b8'
    const gold = '#efbf70'
    const rand = seed(82)
    put('◩   FOLD   /   Compute', 42, 66, 31)
    put('●    B3', 619, 65, 27, light)
    put('GPU CLUSTER', 43, 174, 28, dim)
    put('1,024', 38, 289, 110)
    put('ONLINE', 347, 284, 30, light)
    for (let j = 0; j < 32; j++) {
      for (let i = 0; i < 32; i++) {
        p.fillStyle = j < 20 ? light : '#6a98dc'
        p.globalAlpha = 0.24 + 0.7 * rand()
        p.fillRect(44 + i * 21.6, 349 + j * 14.88, 17, 10.6)
      }
    }
    p.globalAlpha = 1
    put('■    TRAINING    640', 42, 895, 28, light)
    put('■    INFERENCE    384', 409, 895, 28, '#7aa9fa')
    put('LOAD   /   60 SEC', 42, 1022, 25, dim)
    put('92.4 %', 567, 1022, 43, gold, 620)
    for (let i = 0; i < 110; i++) {
      const v = 82 + 33 * Math.sin(i / 7) + rand() * 57
      p.fillStyle = i > 92 ? '#a16a36' : gold
      p.fillRect(46 + 6.24 * i, 1229 - v, 4.2, v)
    }
    put('FOLD   /   WEST - 01', 42, 1322, 25, dim)
    put('RUNNING', 574, 1322, 24, light)
  })
  panel(g, flat(0xffffff, { map: data }), 0.39, 0.688, 0, 0.415, 0.0202)
  const band = panel(
    g,
    flat(0xbcfff2, { transparent: true, opacity: 0.27, depthWrite: false }),
    0.35,
    0.005,
    0,
    0.41,
    0.0209,
  )
  return (t: number) => {
    band.position.y = 0.585 - ((t * 0.104) % 0.233)
  }
}
