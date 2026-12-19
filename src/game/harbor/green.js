import {
  A,
  angle,
  cos,
  dist,
  lerp,
  mesh,
  offset,
  PI,
  pick,
  pole,
  pt,
  put,
  rnd,
  rod,
  S,
  sin,
  T,
} from './core.js'
import { crowns, leaf } from './foliage.js'
import { clear, crossings, rect, shade, streets, widths } from './map.js'
import { terrainMaterial } from './materials.js'

const palette = [
  0x748749, 0x596f3a, 0x495f30, 0x7a8b41, 0x4c672f, 0x81944a, 0x506d31, 0x71863e, 0x829249,
  0x5b7130,
]
export function tree(p, r = 9, y = 0, shrub = false) {
  const h = shrub ? r * 0.71 : r * rnd(1.27, 1.61)
  if (!shrub) {
    pole(p, y - 1, r * 0.095, h + 1, 0x65503b)
    if (r > 6)
      for (const a of [0, 2, 4])
        rod(p, y + h * 0.39, offset(p, r * 0.5, 0, a), y + h, 0.42, 0x675444)
  }
  put(pick(crowns), leaf, p, y + h, r, r * rnd(0.93, 1.19), r, pick(palette), rnd(0, 6.28))
  if (y === 0) shade(p, r * 1.83, 0.58)
}
const palmLeaf = (() => {
  const g = new T.BufferGeometry(),
    arr = []
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4,
      h = rnd(0.2, 0.8),
      len = rnd(0.69, 1.19)
    const point = (t, d, l) => {
      const [x, z] = offset([0, 0], t * len, d, a)
      return [x, h * t * 2 - t * t + l, z]
    }
    for (let j = 0; j < 19; j++) {
      const t = j / 19,
        s = t + 1 / 19,
        w = 0.165 * sin(t * PI) ** 0.6
      for (const k of [-1, 1])
        arr.push(
          ...point(t, 0, 0),
          ...point(s, 0, 0),
          ...point(s + 0.1, w * k, -0.148),
          ...point(t, 0, 0),
          ...point(s + 0.1, w * k, -0.148),
          ...point(t, 0.013 * k, 0),
        )
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
  g.computeVertexNormals()
  return g
})()
const palmMat = new T.MeshLambertMaterial({ side: T.DoubleSide })
function palm(p) {
  const h = rnd(18, 25)
  pole(p, 0, 0.72, h, 0x7b6343)
  pole(p, h - 3, 1.05, 3, 0x665332)
  put(palmLeaf, palmMat, p, h, 10, 10, 10, pick([0x6e892f, 0x66812d, 0x85a445]), rnd(0, 6))
  shade(p, 7, 0.65)
}
export function along(pts, spacing, fn) {
  let d = spacing * 0.5
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1],
      q = pts[i],
      L = dist(p, q)
    while (d < L) {
      fn(lerp(p, q, d / L), angle(p, q))
      d += spacing
    }
    d -= L
  }
}
function terrain() {
  const height = (x, z) => {
    const v = z * S
    let border = Math.min(
      1,
      Math.max(0, (0.403 * x - 147 - v) / 34),
      Math.max(0, (x - 346 + v * 0.42) / 50),
    )
    border *= Math.max(
      0,
      Math.min(1, (Math.max(93 + 11 * sin(x * 0.043), 462 - x * 0.395) - v) / 35),
    )
    const valley = Math.min(1, Math.max(0, (Math.abs(x - 962 + v * 0.95) - 65) / 41))
    const hill =
      29 +
      10 * sin(x * 0.02 + z * 0.009) +
      5 * cos(z * 0.05 + x * 0.025) +
      1.4 * sin(1.65 * x + 0.22 * z) +
      4 * sin(x * 0.095 + z * 0.04)
    return hill * border * valley
  }
  const g = new T.PlaneGeometry(1530, 950, 460, 280).rotateX(-PI / 2).translate(1065, 0, -40)
  const pos = g.attributes.position,
    col = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i),
      h = height(x, z)
    pos.setY(i, h > 0 ? h - 0.6 : -13)
    const steep = Math.hypot(h - height(x + 4, z), h - height(x, z + 4))
    const c = new T.Color(steep > 2.85 ? 0xc5ad91 : 0x95a45b).multiplyScalar(rnd(0.52, 1.31))
    col.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  mesh(g, terrainMaterial())
  for (let i = 0; i < 2800; i++) {
    const p = pt(rnd(341, 1570), rnd(-130, 215)),
      [x, z] = p,
      h = height(x, z)
    if (
      h < 3 ||
      z * S > Math.min(0.4 * x - 154, Math.max(95, 462 - x * 0.395)) ||
      (x > 630 && x < 915 && z * S > -78 && rnd() < 0.94) ||
      !clear(p, 5)
    )
      continue
    tree(p, rnd(7, 13), h - 2)
  }
  for (let i = 0; i < 380; i++) {
    const x = 640 + Math.sin(i * 34.76) * 236
    const p = pt(x, Math.abs(Math.cos(i * 13.1)) * 145 - 5)
    const h = height(...p)
    if (h > 2 && clear(p, 4) && (p[0] < 668 || p[0] > 816 || p[1] * S > 60))
      put(crowns[i % crowns.length], leaf, p, h + 6, 7, 8, 7, palette[i % 10], i)
  }
  // Vine rows follow the contour of the slope.
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 24; j++) {
      const p = offset(pt(638, 36), j * 5.7, i * 7, 0.58)
      const y = height(...p)
      if (y > 9)
        put(
          crowns[(j + i) % crowns.length],
          leaf,
          p,
          y + 1,
          3.2,
          2.85,
          3.1,
          palette[(j + i) % 10],
          i / 3,
        )
    }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 28; j++) {
      const p = offset(pt(693, 42), j * 5, -i * 8, 0.62),
        h = height(...p)
      if (h > 8) put(pick(crowns), leaf, p, h + 1, 3.1, 3, 3, pick(palette), 0)
    }
  for (const [x, v] of [
    [849, 75],
    [883, 85],
    [916, 74],
  ]) {
    const p = pt(x, v),
      h = height(...p)
    pole(p, h - 1, 1.6, 45, 0xffffff)
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3 + x
      rod(p, h + 44, offset(p, 16 * cos(a), 0), h + 44 + 16 * sin(a), 0.84, 0xffffff)
    }
  }
}
export function green() {
  terrain()
  for (let i = 0; i < 140; i++) {
    const p = pt(rnd(940, 1430), rnd(23, 111))
    if (clear(p, 4) && p[1] * S < Math.max(88, 456 - p[0] * 0.39)) tree(p, rnd(8, 14), 0)
  }
  const center = pt(387, 212)
  for (let i = 0; i < 1300; i++) {
    const p = pt(rnd(-95, 748), rnd(55, 373)),
      [x, z] = p,
      v = z * S,
      r = rnd(6, 14),
      R = dist(p, center)
    if (
      (R > 110 && R < 192) ||
      v < Math.max(48, 0.4 * x - 103, 195 - 0.39 * x) ||
      v > Math.min(123 + x * 0.436, 520 - 0.427 * x) ||
      !clear(p, 4)
    )
      continue
    if (
      [
        [144, 207],
        [403, 111],
        [616, 194],
      ].some((c) => dist(p, pt(...c)) < 45)
    )
      continue
    if (R < 95 && rnd() < 0.36) continue
    tree(p, r)
  }
  for (const [x, v] of [
    [390, 326],
    [33, 476],
    [102, 496],
    [304, 302],
    [646, 180],
    [608, 241],
    [512, 122],
    [89, 264],
    [203, 286],
    [141, 169],
    [865, 166],
    [751, 222],
    [1182, 308],
    [1081, 187],
  ]) {
    for (let i = 0; i < 21; i++) {
      const p = offset(pt(x, v), rnd(-43, 43), rnd(-38, 38))
      if (clear(p, 6) && Math.abs(dist(p, center) - 153) > 40) tree(p, rnd(4, 11))
    }
  }
  for (let i = 0; i < 38; i++) {
    const a = i * 2.4,
      p = offset(pt(387, 212), 65 + (i % 7) * 6, 0, a)
    put(crowns[i % crowns.length], leaf, p, 12, 8, 9, 8, palette[i % 10], a)
    pole(p, 0, 0.8, 11, 0x503e2d)
    shade(p, 15, 0.45)
  }
  streets.forEach((street, i) => {
    for (const sign of [-1, 1]) {
      along(street, i === 0 ? 31 : 26, (p, a) => {
        const q = offset(p, 0, sign * (widths[i] / 2 + 6.2), a)
        if (!clear(q, 4, i) || dist(q, center) < 189 || crossings.some((t) => dist(t.p, q) < 30))
          return
        if ((i === 0 && sign === 1) || (i === 4 && sign === -1 && q[0] < 350)) {
          palm(q)
          return
        }
        if (rnd() < 0.33) return
        rect(q, 8, 8, '#89944e', a)
        tree(q, rnd(5.9, 9.5))
        if (rnd() < 0.6)
          for (let j = 0; j < 5; j++)
            tree(offset(q, j * 3 - 6, rnd(-2, 2), a), rnd(1.5, 2.6), 0, true)
      })
    }
  })
  for (const [x, v, w, d, a] of [
    [913, 314, 53, 14, A],
    [1091, 404, 51, 13, A],
    [781, 247, 45, 12, -0.83],
    [1154, 348, 48, 12, -0.83],
    [681, 400, 29, 16, A],
    [571, 560, 33, 15, -0.83],
    [419, 516, 36, 12, A],
    [331, 349, 53, 17, A],
    [457, 556, 62, 18, A],
    [628, 539, 65, 17, -0.83],
    [545, 589, 32, 14, -0.83],
    [604, 615, 50, 10, -0.83],
    [925, 392, 130, 24, A],
    [1082, 466, 91, 14, A],
    [1253, 512, 135, 26, A],
  ]) {
    const p = pt(x, v)
    if (![-1, 0, 1].every((i) => clear(offset(p, (i * w) / 2, 0, a), d / 2))) continue
    rect(p, w, d, '#87974a', a)
    for (let i = -w / 2 + 6; i < w / 2; i += 17) tree(offset(p, i, 0, a), rnd(5, 8))
  }
}
