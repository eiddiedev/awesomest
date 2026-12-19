import {
  A,
  angle,
  bar,
  box,
  floatingGroup,
  glass,
  loop,
  mesh,
  offset,
  PI,
  pick,
  pole,
  pt,
  rnd,
  rod,
  slab,
  T,
  V,
} from './core.js'
import { hulls, pilings } from './current.js'
import { along, tree } from './green.js'
import { footprint, rect } from './map.js'

const ivory = 0xf5f2e7
function pier(x, y, u, v, w = 11) {
  const p = pt(x, y),
    q = pt(u, v)
  bar(p, q, -8.7, w, 2.4, 0xac8870)
  const a = angle(p, q)
  for (const i of [-1, 1]) {
    const start = offset(p, 0, i * w * 0.47, a),
      end = offset(q, 0, i * w * 0.47, a)
    bar(start, end, -6.3, 0.7, 0.5, 0xf1dec1)
    along([start, end], 14, (t) => {
      pilings.push(t)
      pole(t, -13, 0.85, 10, 0x52453c)
      pole(t, -3, 0.92, 0.5, ivory)
    })
  }
  along([p, q], 2.4, (t) => box(t, -6.29, 0.26, 0.07, w - 0.5, 0x856448, a))
}
function yacht(x, v, len, a, sail = 0, accent = 0xa8cce0) {
  const p = pt(x, v),
    w = len * 0.32
  const at = (u, z) => offset(p, u * len, z * w, a)
  const pts = [
    [-0.5, -0.4],
    [-0.26, -0.49],
    [0.15, -0.46],
    [0.35, -0.32],
    [0.55, 0],
    [0.35, 0.32],
    [0.15, 0.46],
    [-0.26, 0.49],
    [-0.5, 0.4],
  ].map((t) => at(...t))
  if (sail !== 2) hulls.push(pts)
  slab(pts, -11, 4.3, ivory)
  loop(pts, (l, r) => {
    bar(l, r, -8.8, 0.32, 0.9, 0x23405a)
    bar(l, r, -5.65, 0.33, 0.4, railColor)
  })
  box(at(-0.08, 0), -6.65, len * 0.74, 0.47, w * 0.68, 0xbd9570, a)
  if (!sail) {
    box(at(-0.02, 0), -6.3, len * 0.6, 1.7, w * 0.76, ivory, a)
    box(at(-0.02, 0), -4.6, len * 0.53, 2.6, w * 0.7, 0x273d4c, a, glass)
    box(at(-0.06, 0), -2, len * 0.54, 1, w * 0.76, ivory, a)
    box(at(-0.01, 0), -1, len * 0.31, 1.9, w * 0.48, 0x596666, a)
    box(at(-0.02, 0), 0.9, len * 0.32, 0.7, w * 0.53, ivory, a)
    pole(at(-0.15, 0), 1, 0.39, 5, 0xe7e7dc)
  } else {
    box(at(-0.05, 0), -6.4, len * 0.43, 1.7, w * 0.57, ivory, a)
    box(at(-0.07, 0), -4.7, len * 0.31, 0.7, w * 0.39, 0x3e5a63, a)
    pole(p, -6, 0.38, len * 1.08, ivory)
    for (const j of [-1, 1]) {
      const tip = at(j * 0.43, 0)
      rod(p, len - 6, tip, -6, 0.115, 0xc5c7c6)
      if (sail === 2) {
        bar(at(-0.39, -0.32), at(-0.12, -0.32), -5.8, 0.58, 0.62, 0xe7e2cf)
        bar(at(-0.39, 0.32), at(-0.12, 0.32), -5.8, 0.58, 0.62, 0xe7e2cf)
        rod(at(-0.41, 0), -5, at(-0.41, 0), -0.4, 0.19, ivory)
        rod(at(-0.41, 0), -0.4, at(-0.49, 0), -0.95, 0.45, 0xad5037)
        const g = new T.BufferGeometry(),
          pos = [],
          indices = []
        for (let i = 0; i <= 8; i++) {
          const q = at(j * (0.035 + i * 0.048), 0.34 * Math.sin((i * PI) / 8))
          pos.push(q[0], -3, q[1], q[0], -3 + (len - 5) * (1 - i / 8), q[1])
          const k = 2 * i
          if (i) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
        }
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
        g.setIndex(indices)
        g.computeVertexNormals()
        mesh(g, new T.MeshLambertMaterial({ color: j > 0 ? 0xfdf8e9 : accent, side: T.DoubleSide }))
      }
    }
  }
}
const railColor = 0xdadede
function cafe(x, y, a) {
  const p = pt(x, y)
  footprint(p, 61, 25, a)
  box(p, 0.4, 59, 12, 23, 0x465862, a, glass)
  box(p, 12, 66, 2.5, 28, ivory, a)
  box(p, 14.5, 61, 0.5, 23, 0x999b99, a)
  for (let i = -28; i < 29; i += 9) box(offset(p, i, 11.5, a), 0.4, 1.3, 12, 1.5, ivory, a)
  for (let i = -42; i <= 35; i += 13) {
    const q = offset(p, i, 25, a)
    pole(q, 0.1, 0.36, 6.4, 0x744938)
    pole(q, 6.5, 4.5, 0.6, pick([0xe0c19a, 0xf2e7cf]))
    pole(q, 1, 2.1, 0.5, 0x916c53)
    for (let j = 0; j < 4; j++) box(offset(q, 3, 0, (j * PI) / 2), 0.1, 1.7, 1.9, 1.9, 0x916c53, a)
  }
}
const vessels = []
export function harbor() {
  pier(222, 593, 119, 648, 10)
  pier(62, 630, 168, 676, 14)
  pier(110, 583, 217, 629, 9)
  pier(735, 653, 698, 675)
  pier(786, 675, 749, 697)
  pier(850, 702, 806, 730)
  pier(108, 130, 42, 102, 12)
  pier(93, 124, 154, 95, 8)
  pier(103, 79, 172, 109)
  pier(153, 56, 226, 89)
  for (const [x, v, l, a, s] of [
    [97, 593, 32, -0.7, 1],
    [116, 600, 32, -0.7, 1],
    [132, 609, 32, -0.7, 1],
    [148, 615, 32, -0.7, 1],
    [187, 651, 31, 0.83, 1],
    [157, 664, 43, 0.88],
    [198, 641, 28, 0.83, 1],
    [97, 635, 25, 0.83, 1],
    [294, 699, 30, 0.79, 2],
    [749, 694, 33, -0.91, 1],
    [777, 705, 39, -0.84],
    [707, 667, 26, -0.83, 1],
    [72, 90, 53, 0.66],
    [130, 75, 34, 0.65],
  ])
    vessels.push({
      root: floatingGroup(pt(x, v), () => yacht(x, v, l, a, s)),
      moving: s === 2,
      angle: a,
    })
  for (const [x, v, len, accent] of [
    [580, 740, 26, 0xc78453],
    [95, 41, 29, 0x6884a3],
  ]) {
    vessels.push({
      root: floatingGroup(pt(x, v), () => yacht(x, v, len, 0, 2, accent)),
      moving: true,
      angle: 0,
    })
  }
  cafe(223, 566, A)
  for (const [x, v, a = A] of [
    [149, 541],
    [88, 518],
    [335, 574],
    [380, 595],
    [429, 617],
    [492, 639],
    [545, 644],
    [590, 636, -0.54],
    [696, 610],
    [729, 623],
    [787, 646],
    [899, 695],
    [972, 722],
    [1010, 737],
    [187, 413],
    [698, 380],
  ]) {
    const p = pt(x, v)
    rect(p, 48, 15, '#afad98', a)
    rect(p, 45, 13, '#879250', a)
    for (const i of [-13, 0, 13]) tree(offset(p, i, 0, a), rnd(4, 7))
    for (let i = 0; i < 10; i++) tree(offset(p, rnd(-22, 22), rnd(-5, 5), a), rnd(1, 2.5), 0, true)
  }
  for (const [x, v] of [
    [853, 671],
    [177, 427],
  ]) {
    const p = pt(x, v)
    pole(p, 0, 11, 1, 0xb4aea1)
    pole(p, 1, 9, 1, ivory)
    pole(p, 2, 8, 0.1, 0x508697)
    pole(p, 2, 1, 5, 0xd4dfdb)
    pole(p, 6, 3, 1, 0xb8c8ce)
  }
  for (const x of [133, 151, 167]) {
    const q = pt(x, 421 + (x - 150) * 0.38)
    pole(q, 0, 0.45, 6, 0x554338)
    pole(q, 6, 6, 0.9, 0xba6450)
    for (let k = 0; k < 5; k++) box(offset(q, 4, 0, k * 1.257), 0, 2, 1.8, 2, 0x775540)
  }
}

// An arc-length parameter prevents unnatural acceleration on the turns.
const route = new T.CatmullRomCurve3(
  Array.from({ length: 96 }, (_, k) => {
    const t = (2 * PI * k) / 96 - 0.285
    const x = 386 + 328 * Math.sin(t)
    return new T.Vector3(x, -10, 1627 + 0.175 * (x - 386) - 62 * Math.cos(t))
  }),
  true,
)
// The western passage runs outside the yacht club and its breakwater.
const passage = new T.CatmullRomCurve3(
  Array.from({ length: 96 }, (_, k) => {
    const t = (2 * PI * k) / 96 + 3.26
    const x = 111 + 157 * Math.sin(t)
    return V(pt(x, 16 - 22 * Math.cos(t) - 0.166 * (x - 111)), -10)
  }),
  true,
)
const voyages = [
  { path: route, speed: 9.8, phase: 0 },
  { path: route, speed: 9.8, phase: 0.59 },
  { path: passage, speed: 7.7, phase: 0 },
]
const courses = voyages.map(() => new T.Vector4())
export function sail(time) {
  let index = 0
  for (const { root, moving, angle } of vessels) {
    if (moving) {
      const { path, speed, phase: offset } = voyages[index]
      const phase = (offset + (time * speed) / path.getLength()) % 1
      const direction = path.getTangentAt(phase)
      root.position.copy(path.getPointAt(phase))
      root.rotation.y = angle - Math.atan2(direction.z, direction.x)
      courses[index++].set(root.position.x, root.position.z, direction.x, direction.z)
    }
    const { x, z } = root.position
    const pitch = (z - 840) * 0.12 + (x - 672) * 0.044 + time * 1.64
    const roll = (x - 672) * 0.082 - (z - 840) * 0.088 + time * 1.37
    root.position.y = -10 + 0.26 * Math.sin(pitch) + 0.14 * Math.sin(roll)
    root.rotation.order = 'YXZ'
    root.rotation.x = -0.017 * Math.cos(pitch) + 0.013 * Math.cos(roll)
    root.rotation.z =
      (moving ? 0.06 * Math.sin(root.rotation.y + 1.1) : 0) +
      0.015 * Math.cos(pitch) +
      0.013 * Math.cos(roll)
  }
  return courses
}
