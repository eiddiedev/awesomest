import {
  CanvasTexture,
  DoubleSide,
  MeshLambertNodeMaterial,
  RepeatWrapping,
  type Scene,
  SRGBColorSpace,
  Vector3,
} from 'three/webgpu'
import { type City, randomStream, Surface, tau } from './geometry'
import { coast } from './landscape'

function facade(style: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')!
  const rand = randomStream(121 + style)
  c.fillStyle = ['#f8f7f1', '#94a6ae', '#42525f', '#fcf9ef'][style]!
  c.fillRect(0, 0, 512, 512)
  for (let j = 0; j < 32; j++) {
    const floor = rand()
    for (let i = 0; i < 32; i++) {
      const value = 0.48 + floor * 0.24 + rand() * 0.28
      const glass = style === 0 || style === 3 ? '#3d5059' : style === 1 ? '#55809a' : '#355469'
      c.fillStyle = glass
      c.globalAlpha = value
      const margin = [3, 0.7, 0.4, 1][style]!
      c.fillRect(
        i * 16 + margin,
        j * 16 + 1,
        16 - 2 * margin,
        style === 0 ? 9 : style === 3 ? 10 : 14,
      )
      c.fillStyle = '#e8faff'
      c.globalAlpha = rand() * 0.22
      c.fillRect(i * 16 + margin, j * 16 + 1, 16 - 2 * margin, rand() * 9)
      c.fillStyle = '#0c1e28'
      c.globalAlpha = 0.28
      c.fillRect(i * 16 + margin, j * 16 + 1, 16 - 2 * margin, 2)
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.anisotropy = 4
  return new MeshLambertNodeMaterial({ map, vertexColors: true, side: DoubleSide })
}

export function districts(scene: Scene, city: City) {
  const walls = [new Surface(), new Surface(), new Surface(), new Surface()]
  const { rand } = city
  function block(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    h: number,
    style: number,
    color: number,
    taper = 1,
    sides = 4,
  ) {
    const ring = (i: number, top: boolean) => {
      const angle = (tau * (i + 0.5)) / sides
      const scale = ((top ? taper : 1) * 0.5) / Math.cos(Math.PI / sides)
      return new Vector3(
        x + w * scale * Math.sin(angle),
        top ? y + h : y,
        z + d * scale * Math.cos(angle),
      )
    }
    for (let i = 0; i < sides; i++) {
      const a = ring(i, false),
        b = ring(i + 1, false),
        c = ring(i + 1, true),
        e = ring(i, true)
      walls[style]!.quad(
        a,
        b,
        c,
        e,
        color,
        Math.round(a.distanceTo(b) / (style === 0 ? 3.2 : 2.1)) / 32,
        Math.ceil(h / 3.6) / 32,
        y > 5 ? 1 + y / 205 : 0.48,
        style === 1 || style === 2 ? 1 + (y + h) / 130 : 1.21,
      )
      if (sides !== 4)
        city.structure.quad(c, e, new Vector3(x, y + h, z), new Vector3(x, y + h, z), 0xdfdfd9)
    }
  }
  function tower(x: number, z: number, w: number, d: number, h: number, far = false) {
    const glass = h > 73 && rand() < 0.7
    const style = glass ? (rand() < 0.55 ? 1 : 2) : rand() < 0.58 ? 0 : 3
    const tint = glass
      ? city.pick([0xffffff, 0xaccbd5, 0x8db2bb, 0xd5e8ff, 0x96b5ce])
      : city.pick([0xfffdfa, 0xf7e9d8, 0xd6d4c9, 0xe9ddd0, 0xbfc8c7, 0xe7c6ac, 0xc1aca1, 0xe5e5e1])
    const roof = city.pick([0xacaea8, 0x8d979b, 0xe0e0d9, 0xa7a4a0, 0xc3b7a7])
    block(x, z, w, d, 2, h, style, tint)
    const top = h + 2
    city.box(x, top, z, w + 0.4, 0.9, d + 0.4, roof, 0, !far)
    if (far) return
    if (h > 105 && rand() < 0.7) {
      const crown = 8 + rand() * 20
      block(x, z, w * 0.82, d * 0.81, top, crown, style, tint)
      city.box(x, top + crown, z, w * 0.84, 1, d * 0.83, roof)
      city.box(x, top + crown + 3, z, w * 0.5, 6, d * 0.49, 0xd0d1cb)
    }
    // Lift core, air handlers and parapets
    city.box(x - w * 0.17, top + 1.55, z, w * 0.32, 3, d * 0.43, 0xd9d8ce)
    for (let j = 0; j < 3; j++)
      city.box(
        x + w * 0.21,
        top + 1,
        z + d * (j - 1) * 0.19,
        w * 0.16,
        1.7,
        d * 0.13,
        0x818682,
        0,
        false,
      )
    for (const s of [-1, 1]) {
      city.box(x, top + 0.48, z + (s * d) / 2, w, 1, 0.65, tint, 0, false)
      city.box(x + (s * w) / 2, top + 0.48, z, 0.65, 1, d, tint, 0, false)
    }
    if (h > 70) {
      const trim = city.pick([0xf2efe5, 0x8c9da7, 0x4d6471])
      const ribs = rand() < 0.45 ? 6 : 1
      for (const sign of [-1, 1]) {
        for (let i = 0; i <= ribs; i++) {
          city.box(x + (i / ribs - 0.5) * w, top / 2, z + (sign * d) / 2, 0.95, top + 2, 1, trim)
          city.box(x + (sign * w) / 2, top / 2, z + (i / ribs - 0.5) * d, 0.95, top + 2, 1, trim)
        }
      }
      if (ribs === 1) {
        for (let y = 12; y < h; y += 24) city.box(x, y, z, w + 0.9, 1.2, d + 0.9, trim)
      }
      if (rand() < 0.35) city.box(x, top + 8, z, 0.85, 16, 0.85, 0xc4c2b7)
    }
  }
  function landmark(x: number, z: number, pyramid: boolean) {
    if (pyramid) {
      block(x, z, 55, 55, 2, 220, 0, 0xfffffa, 0.13)
      for (const i of [-1, 1]) {
        for (const j of [-1, 1])
          city.beam(
            new Vector3(x + i * 27.5, 2, z + j * 27.5),
            new Vector3(x + i * 3.6, 222, z + j * 3.6),
            2,
            0xfff9ec,
          )
        city.box(x + i * 14, 98, z, 8, 189, 11, 0xece5d3)
      }
      block(x, z, 7.2, 7.2, 222, 45, 3, 0xffffff, 0.03)
    } else {
      let y = 2,
        w = 66
      for (let i = 0; i < 9; i++) {
        const h = i < 7 ? 42 : 16
        const next = w - (i < 3 ? 0.8 : i < 7 ? 3.5 : 6)
        block(x, z, w, w, y, h, 1, 0xbbdce5, next / w, 24)
        for (let j = 0; j < 24; j += 2) {
          const a = (tau * (j + 0.5)) / 24
          const p = (r: number, alt: number) =>
            new Vector3(x + Math.sin(a) * r * 0.505, alt, z + Math.cos(a) * r * 0.505)
          city.beam(p(w, y), p(next, y + h), 0.85, 0xb4cbd2)
        }
        w = next
        y += h
      }
    }
  }

  for (let i = -19; i <= 19; i++) {
    const x = i * 108
    const limit = Math.min(coast(x - 48), coast(x + 48), coast(x)) - 81
    for (let j = -13; j * 108 < limit; j++) {
      const z = j * 108
      if (x > 475 && z > 54 && x < 1110) continue
      const dist = Math.hypot(x - 160, z + 35)
      const far = Math.abs(x) > 1200 || z < -810
      if (
        (x < -240 && Math.hypot(x + 737, (z + 427) * 1.4) < 370) ||
        (z < -580 && Math.abs(x + 150 * Math.sin(z / 128)) < 140)
      ) {
        for (let n = 0; n < 68; n++) city.tree(x + rand() * 100 - 50, z + rand() * 100 - 50, 1.6)
        continue
      }
      if (
        !far &&
        ((i === -2 && j === -2) || (i === 3 && j === 1) || (dist > 395 && rand() < 0.095))
      ) {
        for (let n = 0; n < 59; n++) city.tree(x + rand() * 80 - 40, z + rand() * 80 - 40)
        city.box(x, 2.21, z, 4, 0.24, 88, 0xe9d7b6, 0, false)
        city.box(x, 2.22, z, 88, 0.24, 4, 0xe9d7b6, 0, false)
        continue
      }
      city.box(
        x,
        2.12,
        z,
        91,
        0.28,
        91,
        city.pick([0xb9b6a7, 0xc9c6b9, 0xb1ada2, 0xb4b6af]),
        0,
        false,
      )
      if ((i === 2 && j === 0) || (i === 0 && j === 0)) {
        landmark(x, z, i === 0)
      } else {
        const center = dist < 307 && j <= 0
        const peak = center && rand() < 0.64
        const tall = 119 + rand() * 126
        const cols = peak || rand() < 0.17 ? 1 : 2
        for (let a = 0; a < cols; a++)
          for (let b = 0; b < 2; b++) {
            const bx = x + (a - (cols - 1) / 2) * 42
            const bz = z + (b - 0.5) * 42
            const h =
              peak && b === 0
                ? tall
                : (8 + rand() ** 2 * 39 + Math.exp(-dist / 302) * rand() ** 1.5 * 192) *
                  (far ? 0.55 : 1)
            tower(bx, bz, (cols === 1 ? 44 : 17) + rand() * 17, 17 + rand() * 20, h, far)
          }
      }
      if (!far)
        for (const side of [-1, 1]) {
          for (let n = -2; n <= 2; n++) {
            city.tree(x + n * 17, z + side * 42, 0.78)
            if (rand() < 0.7) city.tree(x + side * 42, z + n * 16, 0.73)
          }
        }
    }
  }
  for (const [i, surface] of walls.entries()) surface.add(scene, facade(i))
}
