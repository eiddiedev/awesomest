import { glass } from './materials.js'

export { glass }

import * as T from 'three/webgpu'

export { T }
export const scene = new T.Scene(),
  PI = Math.PI,
  S = 0.45,
  A = 0.733,
  cos = Math.cos,
  sin = Math.sin
export const pt = (x, v) => [x, v / S],
  V = ([x, z], y = 0) => new T.Vector3(x, y, z)
export const offset = ([x, z], u, v, a = 0) => [
  x + u * cos(a) - v * sin(a),
  z + u * sin(a) + v * cos(a),
]
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
export const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const samples = (points, n = 120, closed = false) =>
  new T.CatmullRomCurve3(
    points.map((p) => V(p)),
    closed,
  )
    .getSpacedPoints(n)
    .map((v) => [v.x, v.z])
let seed = 918
export function rnd(l = 0, h = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return l + ((h - l) * seed) / 4294967296
}
export const pick = (list) => list[Math.floor(rnd() * list.length)]
export function mesh(geometry, material, cast = true, receive = true) {
  const m = new T.Mesh(geometry, material)
  m.castShadow = cast && parent === scene
  m.receiveShadow = receive
  parent.add(m)
  return m
}
export const matte = new T.MeshLambertMaterial(),
  lit = new T.MeshBasicMaterial()
const cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(1, 1, 1, 10),
  ball = new T.IcosahedronGeometry(1, 1)
let parent = scene
const batches = new Map(),
  mat4 = new T.Matrix4(),
  vec = new T.Vector3(),
  scale = new T.Vector3(),
  rot = new T.Quaternion(),
  axis = new T.Vector3(0, 1, 0)
export function put(g, material, p, y, w, h, d, c, a = 0, casts = true) {
  // A single city-wide bounding sphere keeps even distant trees in close-ups.
  // Split dense static batches only. Boat parts must stay in their hull's frame.
  const tile = 540
  const cell =
    parent === scene && g.attributes.position.count > 500
      ? Math.floor(p[0] / tile) + ',' + Math.floor(p[1] / tile)
      : ''
  const key = [g.id, material.id, casts, parent.id, cell].join('-')
  if (!batches.has(key)) batches.set(key, { g, material, casts, parent, items: [] })
  mat4.compose(
    vec.set(p[0], y, p[1]),
    typeof a === 'number' ? rot.setFromAxisAngle(axis, -a) : a,
    scale.set(w, h, d),
  )
  batches.get(key).items.push([mat4.clone(), c])
}
export function box(p, y, w, h, d, c, a = A, m = matte, casts = true) {
  put(cube, m, p, y + h / 2, w, h, d, c, a, casts)
}
export function oval(p, y, w, h, d, c, a = 0) {
  put(ball, matte, p, y, w, h, d, c, a)
}
export function pole(p, y, r, h, c) {
  put(cyl, matte, p, y + h / 2, r, h, r, c)
}
export function bar(p, q, y, width, height, c, m = matte, casts = true) {
  box(lerp(p, q, 0.5), y, dist(p, q) + 0.08, height, width, c, angle(p, q), m, casts)
}
export function rod(p, y, q, h, r, c) {
  const dir = V(q, h).sub(V(p, y))
  put(
    cyl,
    matte,
    lerp(p, q, 0.5),
    (y + h) / 2,
    r,
    dir.length(),
    r,
    c,
    new T.Quaternion().setFromUnitVectors(axis, dir.normalize()),
  )
}
export function finish() {
  const col = new T.Color()
  for (const { g, material, items, casts, parent } of batches.values()) {
    const m = new T.InstancedMesh(g, material, items.length)
    items.forEach(([matrix, c], i) => {
      m.setMatrixAt(i, matrix)
      m.setColorAt(i, col.set(c))
    })
    m.castShadow = casts && parent === scene
    m.receiveShadow = true
    parent.add(m)
  }
  batches.clear()
}
// Triangulated horizontal polygon, in ground coordinates.
export function slab(points, y, h, c, m = matte) {
  const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, -z)))
  const g = new T.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-PI / 2)
  const material = m.clone()
  material.color.set(c)
  const o = mesh(g, material)
  o.position.y = y
  return o
}
export function loop(points, fn) {
  points.forEach((p, i) => {
    fn(p, points[(i + 1) % points.length], i)
  })
}
export function strip(path, y, width, h, c, m = matte) {
  const pos = [],
    idx = []
  path.forEach((p, i) => {
    const a = angle(path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)])
    for (const k of [-1, 1]) {
      const [x, z] = offset(p, 0, (k * width) / 2, a)
      pos.push(x, y, z, x, y + h, z)
    }
    if (i) {
      const j = i * 4
      for (const [l, r] of [
        [0, 1],
        [1, 3],
        [3, 2],
        [2, 0],
      ])
        idx.push(j + l, j + r, j + r - 4, j + l, j + r - 4, j + l - 4)
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  const material = m.clone()
  material.color.set(c)
  material.side = T.DoubleSide
  return mesh(geometry, material)
}
export const shiftPath = (path, d) =>
  path.map((p, i) =>
    offset(p, 0, d, angle(path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)])),
  )

// Keep instancing within each hull, while allowing the whole vessel to move.
export function floatingGroup(p, build) {
  const pivot = new T.Group()
  pivot.position.set(p[0], -10, p[1])
  scene.add(pivot)
  const geometry = new T.Group()
  geometry.position.copy(pivot.position).negate()
  pivot.add(geometry)
  parent = geometry
  try {
    build()
  } finally {
    parent = scene
  }
  return pivot
}
