import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  type BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  type ColorRepresentation,
  CylinderGeometry,
  Group,
  LinearFilter,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  type Object3D,
  Plane,
  PlaneGeometry,
  type Ray,
  Raycaster,
  type Scene,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { signingHand } from '../world/boardHands'
import { desktopY } from '../world/boardRoom'
import type { Point2, Point3 } from '../world/walk'
import type { RushDeviceHandle, RushDeviceView, RushPointerEventType, RushState } from './rushModel'

// Local coordinates on the blotter are in millimetres. +Y points across
// the conference table, +Z is up. This also matches the cinematic hand.
const width = 246
const height = 331
const origin = -6.67
const dark = '#17232c'
const red = '#a52c1f'
const teal = '#005d56'
const slate = '#535960'
const sans = 'Arial, "PingFang SC", "Microsoft YaHei", sans-serif'
const serif = 'Georgia, "Songti SC", "Noto Serif CJK SC", serif'
const clamp = MathUtils.clamp
const lerp = MathUtils.lerp

function texture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!, w, h)
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

function text(
  p: CanvasRenderingContext2D,
  str: string,
  x: number,
  y: number,
  size: number,
  ink = dark,
  weight = 700,
  font = sans,
  limit = 900,
  align: CanvasTextAlign = 'left',
): void {
  p.fillStyle = ink
  p.textAlign = align
  p.font = `${weight} ${size}px ${font}`
  p.fillText(str, x, y, limit)
}

function rect(
  p: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: string | CanvasGradient,
): void {
  p.fillStyle = c
  p.fillRect(x, y, w, h)
}

function stationery(p: CanvasRenderingContext2D, w: number, h: number, bg: string): void {
  const wash = p.createLinearGradient(0, 0, w, 0)
  for (const [t, c] of [
    [0, '#d4c9b4'],
    [0.033, bg],
    [0.52, '#fffdf4'],
    [0.97, bg],
    [1, '#e8dfcc'],
  ] as const) {
    wash.addColorStop(t, c)
  }
  rect(p, 0, 0, w, h, wash)
  // Deterministic straw fibres, visible on the close view.
  let n = 641
  for (let i = 0; i < 12_000; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    rect(p, n % w, (n >>> 14) % h, 1 + (n % 12), 1, '#75513210')
  }
}

function documentMap(i: number, company: string): CanvasTexture {
  const a = i ? teal : red
  return texture(width * 4, height * 4, (p, w, h) => {
    stationery(p, w, h, i ? '#eef3ee' : '#f9f3e5')
    // The two counterparts use distinct letterheads and ledger rules.
    if (i) {
      p.strokeStyle = a
      p.lineWidth = 12
      for (let j = 0; j < 2; j++) {
        p.beginPath()
        p.arc(93 + j * 26, 95, 22, 0, Math.PI * 2)
        p.stroke()
      }
    } else {
      p.save()
      p.translate(74, 65)
      p.transform(1, 0, -0.35, 1, 21, 0)
      for (let j = 0; j < 3; j++) rect(p, j * 24, 16 * j, 17, 57 - 16 * j, a)
      p.restore()
    }
    text(p, i ? 'BAY CLOUD' : 'RIDGE CAPITAL', 173, 109, 38, a, 700, serif)
    text(p, i ? 'B   /   02' : 'A   /   01', 914, 110, 37, a, 700, sans, 208, 'right')
    rect(p, 64, 149, 856, 6, a)
    text(p, i ? '企业额度预售' : '榜首对赌', 62, 285, 111, dark, 900, serif, 854)
    text(
      p,
      i ? 'API   /   CAPACITY RESERVATION' : 'EQUITY   /   RANK COVENANT',
      66,
      344,
      33,
      slate,
      600,
    )
    text(p, i ? '4.5' : '10', 57, 545, 222, a, 700, serif, 382)
    text(p, '亿美元', i ? 418 : 331, 535, 81, a)
    text(p, '到账', 913, 535, 61, dark, 600, sans, 174, 'right')
    rect(p, 65, 597, 852, 3, '#948a77')
    text(p, i ? '每百万 Token ≤ $8' : '瘫坐总榜第一', 65, 702, 83, dark, 700, sans, i ? 852 : 523)
    if (!i) {
      text(p, '含并列', 762, 698, 68, red, 700, sans, 279, 'center')
      p.strokeStyle = red
      p.lineWidth = 6
      p.beginPath()
      p.ellipse(763, 674, 149, 54, -0.073, 0.23, Math.PI * 2 + 0.43)
      p.stroke()
    }
    text(p, i ? '超价退 7 亿美元' : '未登顶退 16 亿美元', 65, 822, 83, red, 700, sans, 854)
    rect(p, 65, 880, 852, 3, '#948a77')
    text(p, company, 65, 960, 53, dark, 600, sans, 591)
    text(p, '授权签字', 914, 961, 46, slate, 500, sans, 254, 'right')
    rect(p, 66, 1002, 852, 223, i ? '#dce9e3' : '#efe4d3')
    rect(p, 65, 1224, 854, 4, a)
    text(p, 'SAN  FRANCISCO    •    BOARD  COPY', 65, 1282, 28, slate, 600)
    text(p, '01 / 01', 915, 1282, 28, slate, 600, sans, 155, 'right')
  })
}

function dispatchMap(mode: number): CanvasTexture {
  return texture(1336, 312, (p, w, h) => {
    stationery(p, w, h, '#f0e2c6')
    rect(p, 0, 0, 18, h, '#9d3021')
    rect(p, 36, 25, w - 67, 4, '#82664b')
    rect(p, 36, h - 29, w - 67, 4, '#82664b')
    if (mode === 0) {
      text(p, '不签约', 62, 192, 111, red, 900, serif, 356)
      rect(p, 455, 56, 3, 204, '#967f62')
      text(p, '保留控制权', 510, 139, 84)
      text(p, '公信力 +9   ·   满意度 +5', 510, 235, 66, slate, 600, sans, 776)
    } else if (mode === 1) {
      text(p, '‹  放回合同', w / 2, 193, 102, dark, 800, serif, 885, 'center')
    } else if (mode === 2) {
      text(p, '‹ 重选', 207, 184, 80, dark, 700, sans, 312, 'center')
      rect(p, 410, 54, 3, 204, '#967f62')
      text(p, '确认不签约', 864, 197, 111, red, 900, serif, 780, 'center')
    } else if (mode === 3) {
      text(p, '已拒签', 286, 194, 110, red, 900, serif, 454, 'center')
      text(p, '保留控制权', 902, 189, 91, dark, 700, sans, 715, 'center')
    } else {
      text(
        p,
        mode === 4 ? '到账 10 亿美元' : '到账 4.5 亿美元',
        w / 2,
        192,
        106,
        teal,
        800,
        serif,
        1194,
        'center',
      )
    }
  })
}

function sealMap(): CanvasTexture {
  return texture(512, 302, (p, w, h) => {
    p.strokeStyle = red
    p.lineWidth = 11
    p.strokeRect(13, 13, w - 26, h - 26)
    p.lineWidth = 3
    p.strokeRect(27, 27, w - 54, h - 54)
    text(p, '已签署', w / 2, 176, 136, red, 900, serif, 411, 'center')
    text(p, '◆    E X E C U T E D    ◆', w / 2, 239, 35, red, 800, sans, 420, 'center')
    p.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 3900; i++) {
      rect(p, (i * 71) % w, Math.abs(Math.sin(i * 63.9)) * h, 1 + (i % 5), 1 + (i % 3), '#0008')
    }
  })
}

function leatherMap(): CanvasTexture {
  return texture(1536, 1152, (p, w, h) => {
    rect(p, 0, 0, w, h, '#202d30')
    for (let i = 0, n = 78; i < 80_000; i++) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0
      rect(p, n % w, (n >>> 13) % h, 2, 3, i % 2 ? '#ffffff0a' : '#0002')
    }
    p.lineWidth = 2
    p.strokeStyle = '#745b3e'
    p.strokeRect(16, 16, w - 32, h - 32)
    p.setLineDash([8, 5])
    p.strokeStyle = '#bea577'
    p.strokeRect(23, 23, w - 46, h - 46)
  })
}

interface FormItem {
  pack: Group
  page: Mesh
  instruction: Mesh
  instructionMat: MeshStandardNodeMaterial
  ink: Mesh
  inkMap: CanvasTexture
  inkCtx: CanvasRenderingContext2D
  seal: Mesh
  sealMat: MeshStandardNodeMaterial
  shade: Mesh
  film: Mesh
  filmMat: MeshBasicNodeMaterial
}

interface StrokeState {
  map: CanvasTexture
  ctx: CanvasRenderingContext2D
  x: number
  y: number
  length: number
}

export interface CreateBoardOptions {
  space: { scene: Scene }
  state?: Partial<Pick<RushState, 'company'>>
  sound?: SoundPlayer
  done: (choice: number) => void
}

export function createBoard({
  space,
  state = {},
  sound = () => {},
  done,
}: CreateBoardOptions): RushDeviceHandle {
  const root = new Group()
  root.name = '32F · Board documents'
  root.position.set(0, desktopY, origin)
  root.rotation.x = -Math.PI / 2
  root.scale.setScalar(0.001)
  space.scene.add(root)
  const hitTargets: Mesh[] = []
  const assets = new Set<{ dispose(): void }>()

  function group(parent: Object3D = root): Group {
    const g = new Group()
    parent.add(g)
    return g
  }

  function mesh(parent: Object3D, g: BufferGeometry, m: Material, x = 0, y = 0, z = 0): Mesh {
    const o = new Mesh(g, m)
    o.position.set(x, y, z)
    parent.add(o)
    o.castShadow = !m.transparent
    o.receiveShadow = !m.transparent
    return o
  }

  const box = (
    parent: Object3D,
    w: number,
    h: number,
    d: number,
    r: number,
    m: Material,
    x: number,
    y: number,
    z: number,
  ): Mesh => mesh(parent, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)

  const material = (
    color: ColorRepresentation,
    roughness = 0.65,
    metalness = 0,
  ): MeshStandardNodeMaterial => new MeshStandardNodeMaterial({ color, roughness, metalness })

  const gold = material(0xd9ac64, 0.27, 0.77)
  const penBody = material(0x0a151f, 0.2, 0.23)
  const graphite = material(0x202632)
  const edge = material(0xf4e7c7)
  const leather = material(0x182528)

  const plane = (
    owner: Object3D,
    w: number,
    h: number,
    z: number,
    m: Material,
    x = 0,
    y = 0,
  ): Mesh => mesh(owner, new PlaneGeometry(w, h), m, x, y, z)

  function print(
    parent: Object3D,
    w: number,
    h: number,
    z: number,
    map: Texture,
    alpha = false,
    x = 0,
    y = 0,
  ): { mesh: Mesh; mat: MeshStandardNodeMaterial } {
    assets.add(map)
    const m = new MeshStandardNodeMaterial({
      map,
      roughness: 0.94,
      metalness: 0,
      transparent: alpha,
      depthWrite: !alpha,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: alpha ? 0.13 : 0.29,
      envMapIntensity: 0.15,
    })
    const o = plane(parent, w, h, z, m, x, y)
    o.castShadow = false
    o.receiveShadow = false
    return { mesh: o, mat: m }
  }

  const soft = texture(256, 256, (p) => {
    p.filter = 'blur(7px)'
    rect(p, 21, 21, 214, 214, '#090604')
  })

  function shadow(parent: Object3D, w: number, h: number, z: number, opacity = 0.72): Mesh {
    return plane(
      parent,
      w * 1.19,
      h * 1.19,
      z,
      new MeshBasicNodeMaterial({ map: soft, opacity, depthWrite: false, transparent: true }),
      4,
      -5,
    )
  }

  const mat = group()
  shadow(mat, 665, 486, 0.4)
  box(mat, 664, 484, 6, 3, leather, 0, 0, 3.5)
  const pad = plane(
    mat,
    660,
    480,
    6.6,
    new MeshStandardNodeMaterial({ map: leatherMap(), roughness: 0.86 }),
  )
  pad.castShadow = false

  // Gold-capped pen resting on the right until the player picks it up.
  const resting = group()
  const penParts: readonly (readonly [
    number,
    number,
    number,
    MeshStandardNodeMaterial,
    number?,
  ])[] = [
    [7, 14, 0.35, gold, 4.2],
    [15, 2.5, 5, gold],
    [27, 23, 5, penBody, 5.2],
    [40, 3, 5.3, gold],
    [85, 88, 5.46, penBody, 5.75],
    [96, 2, 5.7, gold],
    [100, 1, 5.76, gold],
    [129, 4, 5.9, gold],
    [133, 5, 5.6, penBody, 4.25],
  ]
  for (const [y, h, r, m, r2 = r] of penParts) {
    mesh(resting, new CylinderGeometry(r2, r, h, 24), m, 0, y, 0)
  }
  box(resting, 2.5, 26, 2, 1, gold, 0, 114, 5.7)
  const penShade = shadow(resting, 12, 138, -5.7, 0.72)
  penShade.position.set(2, 66, -5.7)

  const writer = signingHand(root)
  writer.visible = false

  const forms: FormItem[] = [0, 1].map((i) => {
    const pack = group()
    const folder = material(i ? 0x14464a : 0x77301d, 0.58)
    const shade = shadow(root, 262, 351, 7)
    box(pack, 260, 349, 4, 1.9, folder, 0, 0, 2)
    box(pack, 251, 334, 2, 0.8, edge, 1, -0.5, 5)
    box(pack, 249, 332, 0.8, 0.36, edge, -0.9, 0.3, 6.45)
    const { mesh: page } = print(
      pack,
      width,
      height,
      7,
      documentMap(i, state.company || '折叠智能'),
    )
    page.userData.index = i
    hitTargets.push(page)
    box(pack, 79, 12, 4, 1.8, graphite, 0, 168, 8)
    box(pack, 75, 6, 2.4, 1.1, gold, 0, 164, 10)
    for (const side of [-1, 1] as const) {
      const pin = mesh(pack, new CylinderGeometry(2.3, 2.3, 1, 14), gold, 31 * side, 169, 10.5)
      pin.rotation.x = Math.PI / 2
    }
    const { mesh: instruction, mat: instructionMat } = print(
      pack,
      213,
      56,
      7.28,
      texture(852, 224, (p) => {
        text(p, '×', 26, 182, 82, i ? teal : red, 400)
        text(p, '拖动签字', 419, 141, 79, i ? teal : red, 600, serif, 516, 'center')
      }),
      true,
      0,
      -113,
    )
    const inkCanvas = document.createElement('canvas')
    inkCanvas.width = 852
    inkCanvas.height = 224
    const inkCtx = inkCanvas.getContext('2d')!
    const inkMap = new CanvasTexture(inkCanvas)
    inkMap.colorSpace = SRGBColorSpace
    inkMap.anisotropy = 4
    inkMap.generateMipmaps = false
    inkMap.minFilter = LinearFilter
    const { mesh: ink } = print(pack, 213, 56, 7.37, inkMap, true, 0, -113)
    const { mesh: seal, mat: sealMat } = print(pack, 97, 57, 7.6, sealMap(), true, 64, -122)
    seal.rotation.z = 0.124
    seal.visible = false
    seal.renderOrder = 6
    const filmMat = new MeshBasicNodeMaterial({
      color: 0x141414,
      transparent: true,
      depthWrite: false,
    })
    const film = plane(pack, width, height, 7.88, filmMat, 0, 0)
    film.renderOrder = 7
    return {
      pack,
      page,
      instruction,
      instructionMat,
      ink,
      inkMap,
      inkCtx,
      seal,
      sealMat,
      shade,
      film,
      filmMat,
    }
  })

  const slip = group()
  shadow(slip, 334, 78, 0, 0.83)
  box(slip, 335, 79, 1.4, 0.6, edge, 0, 0, 1)
  const slips = [0, 1, 2, 3, 4, 5].map(dispatchMap)
  for (const map of slips) assets.add(map)
  const { mesh: ticket, mat: ticketMat } = print(slip, 334, 78, 2, slips[0]!)
  ticket.userData.index = 2
  hitTargets.push(ticket)

  const tracer = new Raycaster()
  let portrait = false
  let selected = -1
  let focus = -1
  let elapsed = 0
  let drag = false
  let ended = false
  let destroyed = false
  let pending = -1
  let replay = -1
  let invalid = false
  let stroke: StrokeState | null = null
  const lifts: [number, number] = [0, 0]
  const splines = new CatmullRomCurve3(
    (
      [
        [-83, -120],
        [-70, -99],
        [-55, -95],
        [-63, -118],
        [-76, -126],
        [-42, -96],
        [-54, -123],
        [-34, -109],
        [-34, -121],
        [-12, -106],
        [-19, -123],
        [-3, -115],
        [7, -121],
        [26, -111],
        [34, -116],
        [54, -108],
        [23, -119],
        [-15, -127],
        [-62, -131],
        [-18, -129],
        [73, -123],
      ] as const
    ).map(([x, y]) => new Vector3(x, y, 0)),
  ).getSpacedPoints(128)

  function pose(dt: number): void {
    const signing = selected === 0 || selected === 1
    const mode = signing
      ? pending >= 0
        ? 4 + selected
        : 1
      : selected === 2
        ? pending >= 0
          ? 3
          : 2
        : 0
    const nextSlip = slips[mode]!
    if (ticketMat.map !== nextSlip) {
      ticketMat.map = nextSlip
      ticketMat.emissiveMap = nextSlip
      ticketMat.needsUpdate = true
    }
    mat.scale.set(portrait ? 0.63 : 1, portrait ? 1.35 : 1, 1)
    const penX = portrait ? 149 : 298
    resting.position.set(penX, -73, 13)
    resting.rotation.z = -0.058
    resting.visible = !writer.visible
    slip.position.set(0, portrait ? -252 : -181, portrait ? 34 : 9)
    slip.rotation.z = selected === 2 ? 0 : -0.013
    slip.scale.set(portrait ? 0.86 : 1, 1, 1)
    for (let i = 0; i < 2; i++) {
      lifts[i] = clamp(lifts[i]! + (selected === i ? 1 : -1) * dt * 4.8, 0, 1)
    }
    for (const [i, f] of forms.entries()) {
      const active = selected === i
      const s = MathUtils.smoothstep(lifts[i]!, 0, 1)
      const tuck = MathUtils.smoothstep(lifts[1 - i]!, 0, 1)
      const hover = selected < 0 && focus === i ? 2.8 : 0
      const x = lerp(portrait ? 0 : i ? 138 : -138, 0, s + 0.91 * tuck)
      const y = lerp(portrait ? (i ? -142 : 118) : 45, portrait ? 0 : 45, s + tuck)
      const z =
        lerp(7.5 + (portrait ? i * 12 : 0), portrait ? 49 : 21, s) +
        hover +
        Math.sin(s * Math.PI) * 10
      f.pack.position.set(x, y, z)
      f.pack.scale.setScalar(1 + s * (portrait ? 0.182 : 0.044))
      f.pack.rotation.z = (1 - s) * (i ? -0.021 : 0.02) * (1 + tuck * 3.5)
      f.shade.position.set(x + 4, y - 5, portrait && i === 1 ? 15 : 7)
      f.shade.rotation.z = f.pack.rotation.z
      f.filmMat.opacity = selected < 0 ? (focus >= 0 && focus !== i ? 0.11 : 0) : active ? 0 : 0.39
      f.instruction.visible = !active || !stroke
      if (f.instruction.visible) {
        f.instructionMat.opacity = active ? 0.8 + 0.2 * Math.sin(elapsed * 6) : 0.69
      }
    }
  }

  function view(aspect: number): RushDeviceView {
    portrait = aspect < 0.85
    const h = typeof globalThis.innerHeight === 'number' ? globalThis.innerHeight : 768
    const usable = clamp(1 - 166 / h, 0.49, 0.84)
    const span = Math.max((portrait ? 0.602 : 0.442) / usable, (portrait ? 0.345 : 0.619) / aspect)
    const distance = 0.875
    const angle = portrait ? 0.177 : 0.247
    const targetZ = origin + (portrait ? 0.012 : 0.009)
    pose(0)
    return {
      eye: [0, desktopY + 0.025 + Math.cos(angle) * distance, targetZ + Math.sin(angle) * distance],
      look: [0, desktopY + 0.025, targetZ],
      fov: (2 * Math.atan(span / (2 * distance)) * 180) / Math.PI,
    }
  }

  pose(0)

  const planeWorld = new Plane()
  const position = new Vector3()
  const normal = new Vector3(0, 0, 1)

  function locate(ray: Ray | null): { index: number; u: number; v: number } | null {
    if (!ray) return null
    root.updateMatrixWorld(true)
    tracer.ray.copy(ray)
    const hit = tracer.intersectObjects(hitTargets, false)[0]
    if (!hit?.uv) return null
    return { index: hit.object.userData.index as number, u: hit.uv.x, v: hit.uv.y }
  }

  function writeAt(ray: Ray | null): void {
    if (!ray) return
    const f = forms[selected]
    if (!f) return
    root.updateMatrixWorld(true)
    planeWorld.set(normal, 0).applyMatrix4(f.page.matrixWorld)
    if (!ray.intersectPlane(planeWorld, position)) return
    f.page.worldToLocal(position)
    draw(position.x, position.y)
  }

  function clearInk(): void {
    if (stroke) {
      stroke.ctx.clearRect(0, 0, 852, 224)
      stroke.map.needsUpdate = true
    }
    stroke = null
    drag = false
    writer.visible = false
  }

  function draw(rawX: number, rawY: number): void {
    const x = clamp(rawX, -104, 104)
    const y = clamp(rawY, -138, -88)
    const f = forms[selected]
    if (!f) return
    const map = f.inkMap
    const p = f.inkCtx
    if (!stroke) stroke = { map, ctx: p, x, y, length: 0 }
    const d = Math.hypot(x - stroke.x, y - stroke.y)
    p.strokeStyle = '#052961'
    p.lineWidth = 7.4 - clamp(d * 0.11, 0, 2.8)
    p.lineCap = 'round'
    p.lineJoin = 'round'
    p.beginPath()
    p.moveTo(426 + stroke.x * 4, 112 - (stroke.y + 113) * 4)
    p.lineTo(426 + x * 4, 112 - (y + 113) * 4)
    p.stroke()
    stroke.length += d
    stroke.x = x
    stroke.y = y
    map.needsUpdate = true
    writer.position.set(x, y, 7.6).applyMatrix4(f.pack.matrix)
    writer.rotation.z = 0.03 * Math.sin(stroke.length * 0.048) - 0.19
    writer.visible = true
    f.instruction.visible = false
    resting.visible = false
  }

  function choose(i: number): void {
    clearInk()
    selected = i
    focus = i
    invalid = false
    sound('tap')
    pose(0)
  }

  function accept(): void {
    pending = 0
    drag = false
    if (selected >= 0 && selected < 2) {
      forms[selected]!.seal.visible = true
    }
    sound('rank')
    pose(0)
  }

  function pointer(type: RushPointerEventType, ray: Ray | null): undefined {
    if (ended || destroyed || pending >= 0 || replay >= 0) return
    if (type === 'cancel') {
      if (drag) {
        clearInk()
        pose(0)
      }
      return
    }
    if (drag) {
      if (type === 'move' || type === 'up') writeAt(ray)
      if (type === 'up') {
        if (stroke && stroke.length >= 31) accept()
        else {
          clearInk()
          invalid = true
          pose(0)
        }
      }
      return
    }
    if (type === 'up') return
    const hit = locate(ray)
    if (type === 'move') {
      if (selected < 0) focus = hit?.index ?? -1
      return
    }
    if (type !== 'down') return
    if (selected < 0) {
      if (hit) choose(hit.index)
      return
    }
    if (selected === 2) {
      if (hit?.index === 2) {
        if (hit.u < 0.31) choose(-1)
        else accept()
      } else {
        choose(hit?.index ?? -1)
      }
      return
    }
    if (hit?.index !== selected) {
      choose(-1)
      return
    }
    // A tap only selects. Submission takes a separate, intentional stroke
    // starting on the signature line, with extra space for a fingertip.
    if ((lifts[selected] ?? 0) < 1) return
    if (hit.v > 0.288) {
      invalid = true
      return
    }
    invalid = false
    drag = true
    writeAt(ray)
    sound('tick')
  }

  function key(k: string): undefined {
    if (ended || destroyed || pending >= 0 || replay >= 0 || drag) return
    if (k === 'arrowleft' || k === 'arrowright' || k === 'arrowup' || k === 'arrowdown') {
      const d = k === 'arrowleft' || k === 'arrowup' ? -1 : 1
      const from = focus
      if (selected >= 0) choose(-1)
      focus = from < 0 ? (d === 1 ? 0 : 2) : (from + d + 3) % 3
      sound('tick')
    } else if (k === 'escape' || k === 'backspace') {
      choose(-1)
    } else if (k === 'e' || k === 'enter' || k === ' ') {
      if (selected < 0) choose(Math.max(0, focus))
      else if (selected === 2) accept()
      else {
        replay = 0
        sound('tick')
      }
    }
  }

  function tick(_t: number, dt: number): void {
    if (ended || destroyed) return
    elapsed += dt
    pose(dt)
    if (replay >= 0 && selected >= 0 && selected < 2 && lifts[selected] === 1) {
      root.updateMatrixWorld(true)
      const end = Math.min(splines.length, Math.floor(replay + dt * 163))
      for (let j = Math.floor(replay); j < end; j++) {
        const pt = splines[j]!
        draw(pt.x, pt.y)
      }
      replay += dt * 163
      if (end === splines.length) {
        replay = -1
        accept()
      }
    }
    if (pending >= 0) {
      pending += dt
      const u = MathUtils.smoothstep(pending, 0, 0.25)
      if (selected === 2) {
        slip.position.z += 12 * Math.sin(Math.PI * u)
      } else {
        if (writer.visible) {
          writer.position.x += dt * 740
          writer.position.z += dt * 352
          if (u === 1) writer.visible = false
        }
        const form = forms[selected]
        if (form) {
          form.seal.scale.setScalar(1.5 - 0.5 * MathUtils.smoothstep(u, 0, 0.77))
          form.sealMat.opacity = MathUtils.smoothstep(u, 0.11, 0.79)
        }
      }
      if (pending > 0.94) {
        ended = true
        done(selected)
      }
    }
  }

  function hint(): string {
    if (pending >= 0) {
      return ['已签署 · 到账 10 亿美元', '已签署 · 到账 4.5 亿美元', '已拒签 · 保留控制权'][
        selected
      ]!
    }
    if (drag || replay >= 0) return drag ? '写好签名后松开，即刻生效' : '正在签署合同…'
    if (selected === 2) return '再点「确认不签约」或按 E 确认'
    if (selected >= 0) {
      return invalid ? '请在签名栏拖动一笔，或按 E 签名' : '在签名栏拖动签字 · 松开生效 · E 代签'
    }
    return focus < 0
      ? '点选合同或不签约 · 方向键选择 · E 查看'
      : `${['榜首对赌', '企业额度预售', '不签约，保留控制权'][focus]!} · 点选或按 E 查看`
  }

  function destroy(): void {
    if (destroyed) return
    destroyed = true
    root.removeFromParent()
    root.traverse((o) => {
      if (o instanceof Mesh) {
        assets.add(o.geometry)
        const mats = Array.isArray(o.material) ? o.material : [o.material]
        for (const m of mats) {
          assets.add(m)
          if ('map' in m && m.map && typeof (m.map as Texture).dispose === 'function') {
            assets.add(m.map as Texture)
          }
          if (
            'emissiveMap' in m &&
            m.emissiveMap &&
            typeof (m.emissiveMap as Texture).dispose === 'function'
          ) {
            assets.add(m.emissiveMap as Texture)
          }
        }
      }
    })
    for (const a of assets) a.dispose()
    assets.clear()
  }

  return {
    point: [0, desktopY + 0.024, origin] as Point3,
    approach: [0, -5.6] as Point2,
    view,
    pointer,
    key,
    tick,
    hint,
    destroy,
  }
}
