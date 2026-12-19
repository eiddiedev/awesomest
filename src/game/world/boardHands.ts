import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  type ColorRepresentation,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicNodeMaterial,
  type MeshBasicNodeMaterialParameters,
  MeshPhongNodeMaterial,
  type MeshPhongNodeMaterialParameters,
  MeshStandardNodeMaterial,
  type Object3D,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TorusGeometry,
  Vector3,
} from 'three/webgpu'
import { createSigningSkinMaterial } from '../../engine/render/tsl/BoardShaders'

const pi = Math.PI

function random(seedVal: number): () => number {
  let s = seedVal
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function print(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): CanvasTexture {
  const sheet = document.createElement('canvas')
  sheet.width = w
  sheet.height = h
  draw(sheet.getContext('2d')!, w, h)
  const map = new CanvasTexture(sheet)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 4
  return map
}

function gradient(
  p: CanvasRenderingContext2D,
  w: number,
  h: number,
  colors: readonly string[],
): CanvasGradient {
  const g = p.createLinearGradient(0, 0, w, h)
  for (let i = 0; i < colors.length; i++) g.addColorStop(i / (colors.length - 1), colors[i]!)
  return g
}

function texture(p: CanvasRenderingContext2D, w: number, h: number, amount: number): void {
  const a = p.getImageData(0, 0, w, h)
  const r = random(6723)
  for (let i = 0; i < a.data.length; i += 4) {
    const v = (r() - 0.5) * amount
    for (let j = 0; j < 3; j++) a.data[i + j] = (a.data[i + j] ?? 0) + v
  }
  p.putImageData(a, 0, 0)
}

type NailSpec = [number, number, number, number, number]
type StrokePath = [number, number][]

// Dimensions in millimetres. One smooth implicit surface blends the carpus,
// metacarpals, knuckles and individual phalanges. The normals follow the skin.
function palmShape(variant: boolean): {
  g: BufferGeometry
  nails: NailSpec[]
  strokes: StrokePath[]
} {
  const size = 94
  const scale = 123
  const cY = 66
  const cZ = 19
  const step = (2 * scale) / size
  const scratchMat = new MeshBasicNodeMaterial()
  const mc = new MarchingCubes(size, scratchMat, false, false, 52000)
  mc.isolation = 0
  mc.field.fill(-40)
  const field = mc.field

  function join(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    rotate = 0,
    mix = 4,
  ): void {
    const c = Math.cos(rotate)
    const s = Math.sin(rotate)
    const bounds = (center: number, r: number): [number, number] => [
      Math.max(1, Math.floor((center - r) / step + size * 0.5)),
      Math.min(size - 2, Math.ceil((center + r) / step + size * 0.5)),
    ]
    const [x0, x1] = bounds(x, Math.abs(rx * c) + Math.abs(ry * s) + 10)
    const [y0, y1] = bounds(y - cY, Math.abs(ry * c) + Math.abs(rx * s) + 10)
    const [z0, z1] = bounds(z - cZ, rz + 10)
    for (let k = z0; k <= z1; k++) {
      for (let j = y0; j <= y1; j++) {
        const dy = j * step - scale + cY - y
        const dz = (k * step - scale + cZ - z) / rz
        for (let i = x0; i <= x1; i++) {
          const dx = i * step - scale - x
          const d =
            (1 -
              Math.sqrt(((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2 + dz * dz)) *
            Math.min(rx, ry, rz)
          const id = i + j * size + k * size * size
          const a = field[id]!
          const v = Math.max(0, mix - Math.abs(d - a))
          field[id] = Math.max(d, a) + (v * v) / (4 * mix)
        }
      }
    }
  }

  join(0, 8, 21, 30, 51, 19, 0, 8)
  join(0, 51, 21, 39, 47, 18, -0.04, 8)
  join(-16, 43, 18, 21, 42, 15, 0.24, 7)
  join(2, 69, 19, 39, 27, 15, -0.06, 7)

  const fingers: readonly (readonly [number, number, number, number, number])[] = [
    [-26, 78, 10.2, 74, variant ? -0.13 : -0.07],
    [-5, 83, 10.4, 81, variant ? 0.012 : 0.048],
    [15, 80, 9.6, 74, variant ? 0.13 : 0.15],
    [32, 71, 8.2, 59, variant ? 0.34 : 0.305],
  ]
  const nails: NailSpec[] = []
  const strokes: StrokePath[] = []

  for (let i = 0; i < 4; i++) {
    const [x, y, r, l, a] = fingers[i]!
    const bend = variant && i > 0 ? 22 + i * 5.5 : 6 * (i / 3)
    const curve = (t: number): [number, number, number] => [
      x + l * t * Math.sin(a) - t * t * bend * 0.18,
      y + l * t * Math.cos(a) - t * t * bend,
      21 - 11 * t + Math.sin(t * pi) * (variant && i > 0 ? 16 : 4) + Math.sin(i * 1.55),
    ]
    join(x, y, 21, r + 0.5, 16, r + 2, -a, 5)
    join(x * 0.81, y - 20, 28, 8, 24, 6, -a, 7)
    const pts: StrokePath = []
    for (let k = 0; k < 12; k++) {
      const t = k / 11
      const [u, v, z] = curve(t)
      const b = r * (1 - 0.248 * t + 0.071 * Math.cos(t * pi * 4))
      join(u, v, z, b, b * 1.24, b * 0.94, -a, 2.5)
      pts.push([u, v])
    }
    strokes.push(pts)
    const tip = curve(0.974)
    nails.push([tip[0], tip[1], tip[2], r * 0.69, a - 0.06])
  }

  join(-31, 42, 17, 13.5, 35, 13, 0.48, 8)
  const thumb: StrokePath = []
  for (let i = 0; i < 11; i++) {
    const t = i / 10
    const x = -34 - 28 * t - 3 * Math.sin(t * pi)
    const y = 49 + 54 * t
    const z = 16 - 5 * t
    join(x, y, z, 11.9 - t * 2, 15 - t * 3, 11 - t, 0.43 - 0.21 * t, 4.6)
    thumb.push([x, y])
  }
  strokes.push(thumb)
  nails.push([-63, 103, 10, 6.3, -0.26])

  mc.update()
  const g = new BufferGeometry()
  const v = mc.positionArray.slice(0, mc.count * 3)
  const n = mc.normalArray.slice(0, mc.count * 3)
  const colors = new Float32Array(v.length)
  const rng = random(90)
  for (let i = 0; i < v.length; i += 3) {
    const vx = v[i]! * scale
    const vy = v[i + 1]! * scale + cY
    const vz = v[i + 2]! * scale + cZ
    v[i] = vx
    v[i + 1] = vy
    v[i + 2] = vz
    const top = MathUtils.smoothstep(vz, 2, 29)
    const a = 0.6 + 0.39 * top + rng() * 0.035
    const blush = Math.exp(-(((vy - 79) / 14) ** 2)) * 0.1 + Math.max(0, vy - 110) * 0.001
    colors[i] = a
    colors[i + 1] = a * (1 - blush)
    colors[i + 2] = a * (1 - blush)
  }
  const uv = new Float32Array((v.length * 2) / 3)
  for (let i = 0, j = 0; i < v.length; i += 3, j += 2) {
    uv[j] = (v[i]! + 80) / 160
    uv[j + 1] = (v[i + 1]! + 42) / 220
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  g.setAttribute('position', new BufferAttribute(v, 3))
  g.setAttribute('normal', new BufferAttribute(n, 3))
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.normalizeNormals()
  mc.geometry.dispose()
  scratchMat.dispose()
  return { g, nails, strokes }
}

function skinTexture(
  variant: boolean,
  nails: readonly NailSpec[],
  lines: readonly StrokePath[],
): CanvasTexture {
  return print(512, 704, (p, w, h) => {
    p.fillStyle = variant ? '#c08468' : '#e0aa8a'
    p.fillRect(0, 0, w, h)
    const rng = random(583)
    p.save()
    p.translate(256, 569.6)
    p.scale(3.2, -3.2)

    function blush(x: number, y: number, r: number, c: string): void {
      const g = p.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, c)
      g.addColorStop(1, `${c.slice(0, 7)}00`)
      p.fillStyle = g
      p.fillRect(x - r, y - r, r * 2, r * 2)
    }

    for (let j = 0; j < 4; j++) {
      const [x, y] = lines[j]![0]!
      p.beginPath()
      p.moveTo(x * 0.53, 3)
      p.quadraticCurveTo(x * 0.65, 50, x, y)
      p.lineWidth = 1.4
      p.strokeStyle = '#ffdeb715'
      p.stroke()
      p.beginPath()
      p.moveTo(x * 0.53 + 3, 14)
      p.quadraticCurveTo(x * 0.65 + 3, 50, x + 3, y)
      p.lineWidth = 1.6
      p.strokeStyle = '#62312610'
      p.stroke()
    }

    lines.forEach((line, j) => {
      const nail = nails[j]!
      for (const idx of [0, 5, 8]) {
        const [x, y] = line[idx]!
        const r = idx === 0 ? 13 : 9
        blush(x, y, r, '#aa46334b')
        blush(x - 1, y + 1, r * 0.54, '#ffd3a04d')
        p.save()
        p.translate(x, y)
        p.rotate(-nail[4])
        for (let k = 0; k < 5; k++) {
          const dy = (k - 2) * 1.15
          p.beginPath()
          p.moveTo(-1 - rng() * 4, dy)
          p.quadraticCurveTo(0, dy + 1.6 * rng(), 1 + rng() * 4, dy + 0.3)
          p.strokeStyle = '#6a2a1f44'
          p.lineWidth = 0.34
          p.stroke()
        }
        p.restore()
      }
      const [x, y, , r, ang] = nail
      p.save()
      p.translate(x, y)
      p.rotate(-ang)
      if (j === 4) {
        p.translate(-2, -1)
        p.scale(0.72, 1.11)
      }
      p.scale(r * 0.78, r * 0.91)
      p.beginPath()
      p.moveTo(-0.86, -0.57)
      p.bezierCurveTo(-0.62, -1.24, 0.62, -1.22, 0.86, -0.57)
      p.quadraticCurveTo(1, 0.35, 0.78, 0.85)
      p.quadraticCurveTo(0, 1.03, -0.78, 0.85)
      p.quadraticCurveTo(-1, 0.3, -0.86, -0.57)
      p.closePath()
      p.fillStyle = gradient(
        p,
        1.4,
        0.6,
        variant ? ['#c6957d', '#dfa891', '#b3775e'] : ['#e4b39f', '#efc4b0', '#ce8c77'],
      )
      p.fill()
      p.strokeStyle = '#933f316a'
      p.lineWidth = 0.09
      p.stroke()
      p.clip()
      p.fillStyle = '#fff2d762'
      p.fillRect(-1, 0.7, 2, 0.5)
      p.fillStyle = '#fff0db64'
      p.beginPath()
      p.ellipse(-0.46, 0.03, 0.1, 0.56, 0, 0, pi * 2)
      p.fill()
      p.restore()
    })
    p.restore()
    texture(p, w, h, 11)
  })
}

function handShadow(lines: readonly StrokePath[]): CanvasTexture {
  const widths = [21, 21, 20, 16, 21] as const
  return print(400, 640, (p) => {
    p.translate(192, 466)
    p.scale(2, -2)
    for (const [a, blur, ox, oy] of [
      [0.65, 14, 6, -6],
      [0.57, 5, 1, -2],
    ] as const) {
      p.save()
      p.translate(ox, oy)
      p.filter = `blur(${blur}px)`
      p.strokeStyle = '#090605'
      p.fillStyle = '#090605'
      p.globalAlpha = a
      p.lineCap = 'round'
      p.beginPath()
      p.ellipse(0, 47, 39, 58, 0, 0, pi * 2)
      p.fill()
      p.lineWidth = 73
      p.beginPath()
      p.moveTo(0, -90)
      p.lineTo(0, 15)
      p.stroke()
      lines.forEach((line, j) => {
        p.lineWidth = widths[j]!
        p.beginPath()
        for (const [x, y] of line) p.lineTo(x, y)
        p.stroke()
      })
      p.restore()
    }
  })
}

function watchDial(): CanvasTexture {
  return print(384, 384, (p, w, h) => {
    p.fillStyle = gradient(p, w, h, ['#384852', '#06131c', '#273a3f'])
    p.fillRect(0, 0, w, h)
    p.translate(192, 192)
    for (let i = 0; i < 60; i++) {
      p.fillStyle = i % 5 ? '#b3a894' : '#fff0cb'
      p.fillRect(-2, -173, i % 5 ? 3 : 7, i % 5 ? 10 : 25)
      p.rotate(pi / 30)
    }
    p.fillStyle = '#f1e6d6'
    p.textAlign = 'center'
    p.font = '20px Georgia'
    p.fillText('AUTOMATIC', 0, -71)
    p.rotate(-0.92)
    p.fillRect(-6, -113, 12, 127)
    p.rotate(1.86)
    p.fillRect(-5, -143, 10, 166)
    p.fillStyle = '#9b5133'
    p.rotate(1.6)
    p.fillRect(-2, -160, 4, 203)
  })
}

type ActorMaterialInput = Material | Texture | ColorRepresentation

export function actors(root: Object3D): {
  visitor(x: number, y: number, angle: number, other: boolean): Group
} {
  const palette = new Map<Texture | ColorRepresentation, Material>()
  const basic = (map: Texture, extra: MeshBasicNodeMaterialParameters = {}) =>
    new MeshBasicNodeMaterial({ map, ...extra })
  const phong = (
    c: ColorRepresentation,
    shine = 16,
    spec: ColorRepresentation = 0x333333,
    extra: MeshPhongNodeMaterialParameters = {},
  ) => new MeshPhongNodeMaterial({ color: c, shininess: shine, specular: spec, ...extra })

  const finish = (c: ActorMaterialInput): Material => {
    if (typeof c === 'object' && c !== null && 'isMaterial' in c) return c as Material
    if (!palette.has(c)) {
      const mat =
        typeof c === 'object' && c !== null && 'isTexture' in c
          ? basic(c as Texture)
          : phong(c as ColorRepresentation, 16, 0x141414)
      palette.set(c, mat)
    }
    return palette.get(c)!
  }

  function add(
    parent: Object3D,
    g: BufferGeometry,
    m: ActorMaterialInput,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ): Mesh {
    const mat = finish(m)
    const o = new Mesh(g, mat)
    o.castShadow = !mat.transparent
    o.receiveShadow = !mat.transparent
    parent.add(o)
    o.position.set(x, y, z)
    o.rotation.set(rx, ry, rz)
    return o
  }

  function group(parent: Object3D, x: number, y: number, z: number, rot = 0): Group {
    const g = new Group()
    g.position.set(x, y, z)
    g.rotation.z = rot
    parent.add(g)
    return g
  }

  const plane = new PlaneGeometry()
  const circle = new CircleGeometry(1, 64)

  function card(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    m: ActorMaterialInput,
  ): Mesh {
    const o = add(parent, plane, m, x, y, z)
    o.scale.set(w, h, 1)
    return o
  }

  function disk(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    m: ActorMaterialInput,
  ): Mesh {
    const o = add(parent, circle, m, x, y, z)
    o.scale.set(r, r, 1)
    return o
  }

  function box(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    m: ActorMaterialInput,
  ): Mesh {
    return add(parent, new RoundedBoxGeometry(w, h, d, 2, r), m, x, y, z)
  }

  function drum(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    m: ActorMaterialInput,
    top = r,
  ): Mesh {
    return add(parent, new CylinderGeometry(top, r, h, 56), m, x, y, z, pi / 2)
  }

  function hoop(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    r: number,
    t: number,
    m: ActorMaterialInput,
  ): Mesh {
    return add(parent, new TorusGeometry(r, t, 10, 56), m, x, y, z)
  }

  function fade(map: Texture, opacity = 1): MeshBasicNodeMaterial {
    return basic(map, { transparent: true, opacity, depthWrite: false })
  }

  const boxShadow = print(640, 640, (p) => {
    p.filter = 'blur(19px)'
    p.fillStyle = '#090605'
    p.fillRect(49, 47, 542, 543)
  })

  function shadow(
    parent: Object3D,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    opacity = 0.85,
  ): Mesh {
    return card(parent, x, y, z, w * 1.18, h * 1.18, fade(boxShadow, opacity))
  }

  const nickel = phong(0xb9bcc0, 90, 0xffffff)
  const gold = phong(0xc49658, 72, 0xffefd8)
  const bronze = phong(0x9b6435, 75, 0xaa9064)
  const black = phong(0x14161b, 42, 0x484544)

  function visitor(x: number, y: number, angle: number, other: boolean): Group {
    const forearm = group(root, x, y, 0, angle)
    if (other) forearm.scale.x = -1
    const { g, nails, strokes } = palmShape(other)
    card(forearm, 4, 73, 0.51, 200, 320, fade(handShadow(strokes)))
    shadow(forearm, 2, -184, 0.3, 101, 332, 0.82)
    const skin = phong(0xffffff, 27, 0x190c09, {
      map: skinTexture(other, nails, strokes),
      vertexColors: true,
    })
    add(forearm, g, skin, 0, 0, 0)
    if (other) {
      const band = add(
        forearm,
        new CylinderGeometry(10.22, 10.4, 5.7, 40),
        gold,
        17,
        96,
        26,
        0.06,
        0,
        -0.085,
      )
      band.scale.z = 1.0
    }
    const wool = print(256, 256, (p, w, h) => {
      p.fillStyle = other ? '#303235' : '#192739'
      p.fillRect(0, 0, w, h)
      for (let i = 0; i < w; i += 22) {
        p.fillStyle = '#a49f8c29'
        p.fillRect(i, 0, 1, h)
      }
      texture(p, w, h, 18)
    })
    wool.wrapT = RepeatWrapping
    wool.repeat.y = 3
    const cloth = phong(0xffffff, 9, 0x0f0e0e, { map: wool })

    function sleeve(
      c: ActorMaterialInput,
      y0: number,
      y1: number,
      r0: number,
      r1: number,
      rz: number,
    ): void {
      const v: number[] = []
      const uv: number[] = []
      const index: number[] = []
      const segments = 56
      const steps = 26
      for (let i = 0; i <= steps; i++) {
        const f = i / steps
        const py = y0 + (y1 - y0) * f
        for (let j = 0; j <= segments; j++) {
          const a = (j / segments) * 2 * pi
          const wrinkle =
            (c === cloth ? 1 : 0.25) *
            (1.25 * Math.sin(8 * a + 2 * f) +
              0.56 * Math.sin(17 * a - f * 2) +
              1.65 * Math.cos(5 * a + f * 19))
          const radius = r0 + (r1 - r0) * f + wrinkle
          v.push(Math.cos(a) * radius, py, rz + Math.sin(a) * (rz + wrinkle * 0.65))
          uv.push(j / segments, f)
        }
      }
      for (let i = 0; i < steps; i++) {
        for (let j = 0; j < segments; j++) {
          const k = i * (segments + 1) + j
          const next = k + segments + 1
          index.push(k, next, k + 1, k + 1, next, next + 1)
        }
      }
      const geo = new BufferGeometry()
      geo.setAttribute('position', new Float32BufferAttribute(v, 3))
      geo.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      geo.setIndex(index)
      geo.computeVertexNormals()
      add(forearm, geo, c, 0, 0, 0)
    }

    sleeve(0xc7c7c1, -77, -16, 41, 36, 24)
    sleeve(cloth, -451, -33, 70, 48, 33)
    for (let j = 0; j < 3; j++) {
      drum(forearm, -24, -51 - j * 17, 63, 5.6, 3, black)
      drum(forearm, -24, -51 - j * 17, 65, 2.8, 0.5, bronze)
    }
    if (!other) {
      box(forearm, 0, 0.5, 40, 68, 20, 6, 2, 0x36221c)
      for (let j = -3; j <= 3; j++) {
        if (Math.abs(j) >= 2) {
          box(forearm, j * 9, 0.5, 43, 8.7, 20, 4, 1, nickel)
          box(forearm, j * 9, 0.5, 45, 7, 8, 2, 0.8, bronze)
        }
      }
      drum(forearm, 0, 0, 47, 22.4, 9, nickel)
      hoop(forearm, 0, 0, 51.8, 20, 1.5, bronze)
      disk(forearm, 0, 0, 52.2, 18.7, watchDial())
      box(forearm, 0, 22, 47, 6, 5, 6, 1, gold)
    }
    return forearm
  }

  return { visitor }
}

function fist(): BufferGeometry {
  const size = 106
  const scale = 92
  const cY = -15
  const cZ = 32
  const step = (2 * scale) / size
  const scratchMat = new MeshBasicNodeMaterial()
  const mc = new MarchingCubes(size, scratchMat, false, false, 52000)
  mc.isolation = 0
  mc.field.fill(-40)
  const field = mc.field

  function join(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
    rotate = 0,
    mix = 4,
  ): void {
    const c = Math.cos(rotate)
    const s = Math.sin(rotate)
    const bounds = (center: number, r: number): [number, number] => [
      Math.max(1, Math.floor((center - r) / step + size * 0.5)),
      Math.min(size - 2, Math.ceil((center + r) / step + size * 0.5)),
    ]
    const [x0, x1] = bounds(x - 70, Math.abs(rx * c) + Math.abs(ry * s) + 10)
    const [y0, y1] = bounds(y - cY, Math.abs(ry * c) + Math.abs(rx * s) + 10)
    const [z0, z1] = bounds(z - cZ, rz + 10)
    for (let k = z0; k <= z1; k++) {
      for (let j = y0; j <= y1; j++) {
        const dy = j * step - scale + cY - y
        const dz = (k * step - scale + cZ - z) / rz
        for (let i = x0; i <= x1; i++) {
          const dx = i * step - scale + 70 - x
          const d =
            (1 -
              Math.sqrt(((dx * c + dy * s) / rx) ** 2 + ((dy * c - dx * s) / ry) ** 2 + dz * dz)) *
            Math.min(rx, ry, rz)
          const id = i + j * size + k * size * size
          const a = field[id]!
          const v = Math.max(0, mix - Math.abs(d - a))
          field[id] = Math.max(d, a) + (v * v) / (4 * mix)
        }
      }
    }
  }

  // Tripod grip. Flex the fingers independently around the inclined pen.
  function segment(nodes: readonly (readonly [number, number, number, number])[]): void {
    for (let j = 1; j < nodes.length; j++) {
      const a = nodes[j - 1]!
      const b = nodes[j]!
      const count = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 4)
      for (let i = 0; i <= count; i++) {
        const t = i / count
        const x = MathUtils.lerp(a[0], b[0], t)
        const y = MathUtils.lerp(a[1], b[1], t)
        const z = MathUtils.lerp(a[2], b[2], t)
        const r = MathUtils.lerp(a[3], b[3], t)
        join(x, y, z, r, r, r, 0, 1.36)
      }
    }
  }

  join(86, -17, 31, 48, 29, 29, -0.37, 10)
  join(116, -36, 25, 34, 29, 21, -0.32, 11)
  join(58, -4, 34, 32, 25, 29, -0.23, 9)
  join(70, -30, 24, 33, 19, 20, -0.13, 9)
  // Index, middle, ring, little finger, then the opposable thumb.
  segment([
    [68, 4, 49, 13],
    [49, 11, 53, 11],
    [32, 14, 51, 10.7],
    [17, 11, 38, 9.5],
    [11, 6, 26, 8.2],
  ])
  segment([
    [64, 14, 34, 12.1],
    [44, 16, 30, 10.8],
    [27, 10, 16, 9.5],
    [21, 3, 10.1, 8.8],
  ])
  segment([
    [73, 6, 18, 11],
    [56, 7, 12, 10.4],
    [43, 1, 9, 9],
    [35, -6, 8.6, 8],
  ])
  segment([
    [81, -9, 11, 9.5],
    [67, -8, 9, 9],
    [54, -13, 8, 7.6],
    [48, -19, 8, 7.1],
  ])
  segment([
    [73, -30, 30, 17],
    [52, -27, 34, 14],
    [37, -22, 31, 12],
    [24, -17, 25, 11],
    [14.6, -12.1, 22, 10.3],
  ])

  mc.update()
  const v = mc.positionArray.slice(0, mc.count * 3)
  const normals = mc.normalArray.slice(0, mc.count * 3)
  const colors = new Float32Array(v.length)
  const rng = random(80122)
  for (let i = 0; i < v.length; i += 3) {
    const x = v[i]! * scale + 70
    const y = v[i + 1]! * scale + cY
    const z = v[i + 2]! * scale + cZ
    v[i] = x
    v[i + 1] = y
    v[i + 2] = z
    const red = Math.exp(-((x - 23) ** 2 + (y + 18) ** 2 + (z - 26) ** 2) / 357) * 0.19
    const light = 0.62 + 0.37 * MathUtils.smoothstep(z, 2, 38) + rng() * 0.025
    colors[i] = light
    colors[i + 1] = light * (1 - red)
    colors[i + 2] = light * (1 - red * 0.82)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(v, 3))
  g.setAttribute('normal', new BufferAttribute(normals, 3))
  g.setAttribute('color', new BufferAttribute(colors, 3))
  g.normalizeNormals()
  mc.geometry.dispose()
  scratchMat.dispose()
  return g
}

export function signingHand(root: Object3D): Group {
  const grip = new Group()
  root.add(grip)
  const finish = (color: ColorRepresentation, roughness = 0.44, metalness = 0.02) =>
    new MeshStandardNodeMaterial({ color, roughness, metalness })
  const skin = createSigningSkinMaterial()
  const bone = finish(0xf2ede0, 0.64)
  const cloth = finish(0x1c2632, 0.84)
  const metal = finish(0xc68f47, 0.22, 0.71)
  const jet = finish(0x13171b, 0.21, 0.32)

  function add(
    parent: Object3D,
    g: BufferGeometry,
    m: Material,
    x: number,
    y: number,
    z: number,
  ): Mesh {
    const o = new Mesh(g, m)
    o.position.set(x, y, z)
    o.castShadow = true
    o.receiveShadow = true
    parent.add(o)
    return o
  }

  add(grip, fist(), skin, 0, 0, 0)
  const axis = new Vector3(1, -0.48, 0.109).normalize()
  const up = new Vector3(0, 1, 0)
  const cuffs: readonly (readonly [number, number, number, MeshStandardNodeMaterial])[] = [
    [64, 33.5, 11, bone],
    [321, 47, 177, cloth],
  ]
  for (const [len, radius, off, mat] of cuffs) {
    const g = new CylinderGeometry(radius * 1.1, radius, len, 36)
    const pos = axis
      .clone()
      .multiplyScalar(off)
      .add(new Vector3(132, -43, 32))
    const o = add(grip, g, mat, pos.x, pos.y, pos.z)
    o.quaternion.setFromUnitVectors(up, axis)
  }

  const pen = new Group()
  grip.add(pen)
  pen.quaternion.setFromUnitVectors(up, new Vector3(0.525, -0.113, 0.844).normalize())
  function barrel(y: number, h: number, r: number, mat: Material, r2 = r): void {
    add(pen, new CylinderGeometry(r2, r, h, 36), mat, 0, y, 0)
  }
  barrel(7.1, 14, 0.28, metal, 4.16)
  barrel(14.5, 2.18, 4.9, metal)
  barrel(27, 24, 4.95, jet, 5.21)
  barrel(40, 2.0, 5.43, metal)
  barrel(85, 89, 5.44, jet, 5.89)
  barrel(97, 2.3, 5.83, metal)
  barrel(100, 1, 5.9, metal)
  barrel(129, 4.8, 5.9, metal)
  barrel(133, 5, 5.57, jet, 4.21)
  add(pen, new RoundedBoxGeometry(2.13, 25, 1.88, 2, 0.7), metal, -5.7, 114, 1.74)
  return grip
}
