import { Vector3 } from 'three/webgpu'
import { type City, tau } from './geometry'
import { coast } from './landscape'

export function harbor(city: City) {
  const white = 0xfff8eb
  const blue = 0x304554
  const pier = (x: number, z: number, w: number, d: number) => {
    city.box(x, 1.8, z, w, 1.8, d, 0xc9b79c)
    for (const s of [-1, 1]) {
      city.box(x + s * w * 0.5, 3.1, z, 0.6, 1, d, white)
      for (let i = 0; i < d; i += 9)
        city.box(x + s * w * 0.47, 0.75, z - d * 0.5 + i, 1.6, 3, 1.6, 0x4d4c45)
    }
  }
  // Wheel on the end of a boardwalk.
  const x = 122,
    z = 396
  pier(x, 353, 64, 134)
  city.box(x, 5, z, 45, 5, 23, white)
  for (let i = 0; i < 7; i++) {
    city.box(x - 21, 7, 302 + i * 11, 12, 9, 10, i % 2 ? 0xd49772 : white)
    city.box(x - 21, 12, 302 + i * 11, 13, 1.3, 10, 0x834735)
    city.tree(x + 20, 302 + i * 11, 0.9, 3)
  }
  const point = (i: number, r: number, off: number) =>
    new Vector3(x + Math.sin((tau * i) / 36) * r, 57 + Math.cos((tau * i) / 36) * r, z + off)
  for (const s of [-1, 1]) {
    const hub = point(0, 0, s * 4)
    for (const j of [-1, 1]) city.beam(new Vector3(x + 18 * j, 7, z + 8 * s), hub, 2.6, white)
    for (let i = 0; i < 36; i++) {
      const a = point(i, 44, s * 2)
      city.beam(a, point(i + 1, 44, s * 2), 1, white)
      city.beam(point(i, 40, s * 2), point(i + 1, 40, s * 2), 0.68, white)
      city.beam(a, point(i + 1, 40, s * 2), 0.6, white)
      city.beam(a, hub, 0.32, white)
      if (s === 1) {
        city.box(a.x, a.y, a.z - 2, 4, 4, 6, blue)
        city.box(a.x, a.y + 2, a.z - 2, 4.2, 0.9, 6.2, i % 3 ? white : 0xf34624)
      }
    }
  }
  city.box(x, 57, z, 6, 6, 13, white)
  // Finger piers and rows of moored yachts
  for (const px of [204, 247, 290, 333]) {
    const start = coast(px) - 4
    pier(px, (start + 384) / 2, 6, 384 - start)
    for (let j = 0; j < 9; j++) {
      const pz = 372 - j * 11
      if (pz < start + 22) break
      for (const side of [-1, 1]) {
        if (city.rand() < 0.28) continue
        const bx = px + side * 11
        city.box(bx, 1, pz, 13, 2.5, 4.8, white)
        city.box(bx, 2.8, pz, 8, 1.4, 3.9, blue)
        city.box(bx, 3.65, pz, 7, 0.48, 3.9, white)
        city.box(bx, 10, pz, 0.36, 17, 0.36, white)
      }
    }
  }
  pier(275, 390, 159, 5)
  for (const px of [-347, -293, -239]) {
    const start = coast(px) - 6
    pier(px, start + 66, 33, 138)
    city.box(px, 9, start + 63, 24, 13, 100, 0xf1dec5)
    city.box(px, 12, start + 63, 24.5, 3, 98, blue)
    city.box(px, 16, start + 63, 26, 2, 103, 0x954937)
    for (let i = 0; i < 8; i++) city.box(px, 17, start + 20 + i * 11, 5, 1, 8, white)
  }
  for (const [px, pz, size] of [
    [-173, 365, 1],
    [-100, 338, 0.72],
    [-205, 410, 0.66],
    [151, 661, 1.2],
    [242, 712, 0.8],
    [558, 550, 0.95],
    [-720, 640, 1.2],
  ] as const) {
    city.box(px, 1, pz, 18 * size, 2.7, 5 * size, white)
    city.box(px, 2.6, pz, 8 * size, 1.8, 4 * size, blue)
    city.box(px, 14 * size, pz, 0.45, 28 * size, 0.45, white)
    const top = new Vector3(px, 28 * size, pz)
    for (const s of [-1, 1]) {
      const b = new Vector3(px + s * size, 4, pz)
      city.structure.quad(
        b,
        new Vector3(px + s * size * 10, 4, pz),
        new Vector3(px + s * size * 7, 10 * size, pz + 0.8),
        top,
        s === 1 ? 0xfff9e5 : 0xf0d5a4,
      )
    }
  }
}
