import {
  A,
  angle,
  bar,
  box,
  dist,
  glass,
  lerp,
  lit,
  loop,
  matte,
  mesh,
  offset,
  PI,
  pick,
  pole,
  pt,
  put,
  rnd,
  slab,
  T,
} from './core.js'
import { crowns, leaf } from './foliage.js'
import { clear, footprint, shade } from './map.js'
import { brickwork, concreteMat, roof, stucco } from './materials.js'

const pale = 0xeeeae1,
  rail = 0xbcc6c7
const colors = [0xe0d9ca, 0xcac1ac, 0xc1b59c, 0xd6d4c9, 0xb78169, 0x9c6853, 0xebe3cf]
const windows = [0x34414a, 0x58636a, 0x54565a, 0x92918a, 0x4a4944, 0x30404b, 0x737871]
function equipment(p, y, w, d, a) {
  for (let i = 0; i < Math.max(2, Math.floor((w * d) / 900)); i++) {
    const q = offset(p, rnd(-w * 0.28, w * 0.28), rnd(-d * 0.28, d * 0.28), a)
    const at = (x, z) => offset(q, x, z, a)
    const vent = (Math.round(p[0]) * 11 + i) % 4
    box(q, y, 11, 0.45, 7, 0x625f58, a)
    if (i === 0 || vent === 1) {
      const height = 3 + vent * 0.72
      box(q, y + 0.4, 10, height, 6, 0xacaeac, a)
      for (const side of [-1, 1]) {
        box(at(0, side * 3.03), y + 1, 8.8, height - 1, 0.25, 0x42525b, a)
        for (let l = 1; l < height; l += 0.83)
          box(at(0, side * 3.2), y + l, 9, 0.24, 0.5, 0x8e9493, a)
      }
      box(q, y + height + 0.45, 10.4, 0.37, 6.4, 0xcaccc6, a)
      for (const x of [-2.4, 2.4]) {
        pole(at(x, 0), y + height + 0.82, 2, 0.31, 0x484b4a)
        pole(at(x, 0), y + height + 1.13, 0.53, 0.2, 0x9fa4a4)
      }
      for (const z of [-1.3, 1.3]) bar(at(-5, z), at(-10, z), y + 1, 0.53, 0.6, 0x9fa29f)
      if (i === 0 && Math.round(p[0]) % 3) {
        const antenna = at(5, 2)
        pole(antenna, y, 0.22, 13, 0x878989)
        for (let j = 0; j < 3; j++) box(antenna, y + 10 + j * 0.85, 3 + j, 0.16, 0.22, 0xe3e3dd, a)
      }
      continue
    }
    if (vent === 3) {
      for (const k of [-3, 0, 3]) {
        pole(at(k, 0), y + 0.4, 1.25, 2.6, 0x676e6f)
        pole(at(k, 0), y + 3, 1.66, 0.46, 0xd3d0c9)
      }
      continue
    }
    box(q, y, 10, 1, 6, 0x888887, a)
    box(q, y + 1, 8, 2.7, 5, 0xd1cec3, a)
    for (const k of [-2, 2]) pole(offset(q, k, 0, a), y + 3.7, 1.7, 0.3, 0x595b5b)
  }
}
function rim(p, y, w, d, a, h = 2, c = pale) {
  for (const i of [-1, 1]) {
    box(offset(p, (i * w) / 2, 0, a), y, 1.5, h, d + 1, c, a)
    box(offset(p, 0, (i * d) / 2, a), y, w, h, 1.5, c, a)
  }
}
function garden(p, y, w, d, a) {
  box(p, y, w, 0.9, d, 0x7b8c46, a)
  for (let i = 0; i < (w * d) / 25; i++) {
    const q = offset(p, rnd(-w / 2, w / 2), rnd(-d / 2, d / 2), a)
    put(
      pick(crowns),
      leaf,
      q,
      y + 1.4,
      rnd(1, 3),
      rnd(1, 3),
      2,
      pick([0x687737, 0x465a28, 0x809445]),
      a,
    )
  }
}
function solar(p, y, w, d, a) {
  for (let j = -d / 2 + 2; j < d / 2; j += 5)
    for (let k = -w / 2 + 2; k < w / 2; k += 6)
      box(offset(p, k, j, a), y, 5.7, 1, 4.65, 0x405574, a, glass)
}
// Recessed upper floors leave room for trees and a walk around the podium.
function terraces(p, y, w, d, floors, a, bronze) {
  const trim = bronze ? 0xad7651 : 0x819da1
  const height = floors * 10
  box(p, y, w, height, d, bronze ? 0x2a4d57 : 0x356071, a, glass)
  for (let side = 0; side < 4; side++) {
    const b = a + (side * PI) / 2
    const length = side % 2 ? d : w
    const depth = side % 2 ? w : d
    const at = (u, v) => offset(p, u, depth / 2 + v, b)
    const bays = Math.ceil(length / 5)
    for (let i = 0; i <= bays; i++) {
      const q = at(length * (i / bays - 0.5), 0.55)
      box(q, y, i % 3 ? 0.58 : 1.35, height, 1.8, trim, b)
    }
    for (let i = 1; i <= floors; i++) {
      const level = y + i * 10
      if (i % 3 && i !== floors) {
        box(at(0, 0.15), level, length, 1.35, 0.9, 0x668183, b)
        continue
      }
      box(at(0, 2), level - 1, length + 8, 1.45, 4.2, pale, b)
      box(at(0, 3.8), level + 0.45, length + 8, 1.8, 0.36, 0x486b70, b, glass)
      box(at(0, 3.8), level + 2.25, length + 8, 0.3, 0.5, rail, b)
      const x = (i + side) % 2 ? -length / 4 : length / 4
      box(at(x, 3.2), level + 0.5, length * 0.49, 1.8, 2, pale, b)
      for (let k = 0; k < length * 0.47; k += 3) {
        const q = at(x - length * 0.22 + k, 3.1)
        put(
          crowns[(k + side) % crowns.length],
          leaf,
          q,
          level + 2.9,
          2.6,
          1.6 + Math.sin(k),
          2,
          k % 2 ? 0x78923d : 0x476331,
          b + k,
        )
      }
    }
  }
  const top = y + height
  box(p, top, w, 0.65, d, 0xc9c9b8, a, roof)
  const penthouse = offset(p, -w * 0.12, -d * 0.12, a)
  box(penthouse, top + 0.6, w * 0.6, 7, d * 0.58, trim, a)
  for (let i = 0; i < 5; i++)
    rim(penthouse, top + 1 + i * 1.32, w * 0.6, d * 0.58, a, 0.6, 0x566063)
  box(penthouse, top + 7.6, w * 0.65, 1, d * 0.62, pale, a)
  solar(penthouse, top + 8.6, w * 0.52, d * 0.45, a)
}

const hip = new T.CylinderGeometry(0.46, Math.SQRT1_2, 1, 4).rotateY(PI / 4)
function mansard(p, h, w, d, a) {
  const slate = 0x535e67
  put(hip, matte, p, h + 7, w + 3, 13, d + 3, slate, a)
  box(p, h + 13.5, w * 0.69, 0.9, d * 0.69, 0x747d81, a)
  for (let side = 0; side < 4; side++) {
    const b = a + (side * PI) / 2
    const length = side % 2 ? d : w
    const depth = side % 2 ? w : d
    const count = Math.max(2, Math.floor(length / 12))
    for (let j = 0; j < count; j++) {
      const x = length * ((j + 0.5) / count - 0.5) * 0.79
      const q = offset(p, x, depth / 2 - 3.5, b)
      box(q, h + 2, 5.5, 6.9, 6, pale, b)
      box(offset(q, 0, 3.09, b), h + 3, 4, 5, 0.4, 0x364e59, b, glass)
      box(q, h + 8.9, 6.6, 1, 7.2, 0x858d90, b)
    }
  }
  for (const sign of [-1, 1]) {
    const q = offset(p, sign * w * 0.29, -d * 0.2, a)
    box(q, h + 9, 4, 9, 5, 0x9c5941, a, brickwork)
    box(q, h + 18, 5, 0.8, 6, pale, a)
  }
}

function storefront(p, w, d, a, color) {
  const awning = new T.Quaternion().setFromEuler(new T.Euler(0.29, -a, 0, 'YXZ'))
  const bays = 2 * Math.max(1, Math.floor((w - 15) / 20))
  const step = (w - 15) / bays
  for (let j = 0; j < bays; j++) {
    const x = step * (j + 0.5 - bays / 2) + (j < bays / 2 ? -6 : 6)
    const at = (u, v) => offset(p, x + u, d / 2 + v, a)
    box(at(0, 0.34), 1, step - 1, 5, 0.65, 0x283c40, a, glass)
    box(at(0, 2.5), 5.65, step - 0.5, 0.48, 5.4, color, awning)
    box(at(0, 5), 4.3, step - 0.5, 1.1, 0.33, color, a)
    box(at(0, 5.16), 4.45, step - 0.5, 0.22, 0.1, pale, a)
  }
}

export function block(p, w, d, n, style = 0, a = A, color = pick(colors), roofStyle) {
  const floor = style === 1 ? 10 : 9,
    h = n * floor + 4,
    modern = style === 1,
    brick = style === 2
  const variant = Math.floor(p[0] * 0.519 + p[1] * 0.3) % 5
  footprint(p, w, d, a)
  box(p, 0, w + 4, 0.9, d + 4, 0xaaa99e, a)
  box(p, 0.9, w - 2, 5, d - 2, 0x41494b, a)
  box(
    p,
    5,
    w,
    h - 5,
    d,
    modern ? 0x334957 : color,
    a,
    brick || color === 0x9c6853 || color === 0xb78169 ? brickwork : stucco,
  )
  for (let side = 0; side < 4; side++) {
    const b = a + (side * PI) / 2,
      len = side % 2 ? d : w,
      depth = side % 2 ? w : d
    const at = (x, z = 0) => offset(p, x, depth / 2 + z, b)
    const count = Math.round(
        (len - 4) / (modern ? 4.1 : brick ? 10 : [9.5, 8, 7.6, 10.4, 8.4][variant]),
      ),
      s = (len - 4) / count
    for (let i = 0; i < count; i++) {
      const x = -len / 2 + 2 + (i + 0.5) * s
      if (modern) {
        box(
          at(x),
          5,
          s - 0.32,
          h - 6,
          0.55,
          pick([0x41606b, 0x365568, 0x45717c, 0x51646a, 0x4a626d]),
          b,
          glass,
          false,
        )
        box(at(x - s / 2, 0.5), 4, 0.48, h - 4, 0.7, 0xafb9b7, b, matte, false)
      } else {
        if (variant === 1 && !brick) box(at(x), 6, s * 0.72, h - 7, 0.45, 0x978e82, b, matte, false)
        if (variant === 3 || brick)
          box(at(x - s * 0.47, 0.3), 4, 1.35, h - 4, 2.2, color, b, brick ? brickwork : stucco)
        const opening = brick ? 0.59 : [0.42, 0.62, 0.48, 0.64, 0.51][variant]
        for (let j = 0; j < n - 1; j++) {
          const y = 7 + j * floor
          box(at(x, 0.27), y - 0.22, s * (opening + 0.08), 6.49, 0.43, 0x454849, b, matte, false)
          box(at(x, 0.61), y, s * opening, 5.85, 0.35, pick(windows), b, glass, false)
          if (j % 2 === 1 || brick)
            box(at(x, 0.84), y + 4.55, s * opening, 0.33, 0.33, 0x77736a, b, matte, false)
          if (!brick && variant === 3 && side % 2 === 0 && j > 0) {
            box(at(x, 1.3), y - 0.58, s * 0.96, 0.57, 3, 0xb9b3a6, b)
            box(at(x, 2.68), y, s * 0.92, 1.95, 0.21, 0x45616b, b, glass, false)
            box(at(x, 2.68), y + 2, s * 0.94, 0.28, 0.32, 0xbcb6a8, b)
          }
          box(at(x, 0.72), y - 0.4, s * 0.65, 0.52, 1, brick ? 0xc58767 : 0xe2ded4, b)
          if (!brick && i % 3 === 0) box(at(x, 0.94), y, 0.34, 6, 0.39, 0xc5c0b7, b, matte, false)
          if (brick) box(at(x, 0.94), y, 0.42, 6, 0.4, 0x986450, b)
        }
      }
      if (i % 2 === 0) box(at(x), 0.8, 1.8, 5, 1.6, color, b)
    }
    if (side === 0 || side === 3) {
      box(at(0, 0.8), 1, 11, 6.4, 1.8, 0x2b4149, b, glass)
      box(at(0, 2), 7.35, 14, 0.72, 6, brick ? 0x454141 : 0x879498, b)
      for (const i of [-1, 0, 1]) box(at(i * 5, 1.8), 1, 0.42, 6, 0.5, rail, b)
      for (const i of [-1, 1]) box(at(i * 6, 4), 1, 0.52, 6.4, 0.6, 0x55595b, b)
    }
    if (!modern && !brick) {
      for (const j of [5, h - 4]) box(at(0, 0.4), j, len, 1.2, 1.7, 0xdad5c8, b)
      if (side === 0 && Math.round(p[0]) % 3 === 0)
        box(at(0, 2), 5, len * 0.42, 0.8, 5, 0x907963, b)
    }
    if (modern) {
      for (let j = 0; j <= n; j++)
        box(at(0, 0.55), j * floor + 3, len + 2, j % 3 ? 1 : 2, 1.45, j % 3 ? 0xa2afad : pale, b)
      for (const sign of [-1, 1]) box(at(sign * (len / 2 - 1)), 3, 2.8, h - 3, 2.2, pale, b)
    }
  }
  box(p, h - 1, w + 1.8, 1.6, d + 1.8, brick ? 0xa4725b : pale, a)
  box(p, h + 0.6, w - 1, 0.35, d - 1, pick([0xb0ada6, 0xaba9a6, 0xcac7be, 0xa8a29b]), a, roof)
  if (roofStyle === 'mansard') {
    mansard(p, h, w, d, a)
    return
  }
  if (!brick) {
    for (const sign of [-1, 1]) {
      box(offset(p, 0, sign * (d / 2 - 1.8), a), h + 1, w - 2, 0.22, 1.28, 0x74746e, a)
      box(offset(p, sign * (w / 2 - 1.8), 0, a), h + 1, 1.28, 0.22, d - 2, 0x7d7c75, a)
    }
    if (!modern && variant % 2 === 0) {
      const q = offset(p, -w * 0.26, d * 0.18, a)
      box(q, h + 1, 12, 5.8, 11, 0xbcb7ad, a, concreteMat)
      box(q, h + 6.8, 13, 0.61, 12, 0xb2aea3, a)
      box(offset(q, 0, 5.65, a), h + 1, 3.3, 5, 0.47, 0x605e54, a)
    }
  }
  rim(p, h, w, d, a, 2.35, brick ? 0xa57865 : pale)
  if (brick) {
    const length = Math.max(w, d),
      width = Math.min(w, d),
      b = w > d ? a : a + PI / 2
    const side = width / 2 + 1,
      rise = 12
    const g = new T.BufferGeometry(),
      v = []
    for (const sign of [-1, 1]) {
      const x = (sign * length) / 2
      v.push(x, 0, -side, x, rise, 0, x, 0, side)
      const slope = Math.atan2(rise, side)
      const rot = new T.Quaternion().setFromEuler(new T.Euler(sign * slope, -b, 0, 'YXZ'))
      const depth = Math.hypot(side, rise)
      const q = offset(p, 0, (sign * side) / 2, b)
      box(q, h + rise / 2, length + 3, 1.3, depth + 1, 0x898482, rot, roof)
      for (let i = -length / 2; i <= length / 2; i += 3.4) {
        box(offset(q, i, 0, b), h + rise / 2 + 0.85, 0.7, 0.52, depth, 0xaca297, rot)
      }
      for (let i = -length / 2 + 21; i < length / 2; i += 32) {
        box(offset(q, i, 0, b), h + rise / 2 + 1, 12, 0.65, 9, 0x526071, rot, glass)
        for (const dx of [-6, -3, 0, 3, 6])
          box(offset(q, i + dx, 0, b), h + rise / 2 + 1.48, 0.35, 0.42, 9.25, 0x818b90, rot)
      }
    }
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.computeVertexNormals()
    const wall = mesh(g, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
    wall.rotation.y = -b
    wall.position.set(p[0], h, p[1])
    box(p, h + rise, length + 3, 2, 1.5, 0x70534a, b)
    for (const x of [-length * 0.4, length * 0.4]) {
      box(offset(p, x, 5, b), h + 7, 5, 10, 5, 0x946047, b)
      box(offset(p, x, 5, b), h + 17, 6, 0.8, 6, 0x825c4d, b)
    }
    return
  }
  if (roofStyle === 'bronze') {
    terraces(offset(p, -21, 0, a), h + 1, 73, 48, 9, a, true)
    garden(offset(p, 53, 0, a), h + 1, 27, 46, a)
    equipment(offset(p, -65, 0, a), h + 1, 18, 39, a)
  } else if (roofStyle === 'solar') {
    terraces(offset(p, 29, 0, a), h + 1, 65, 44, 6, a, false)
    solar(offset(p, -44, -9, a), h + 1, 47, 24, a)
    garden(offset(p, -44, 16, a), h + 1, 49, 12, a)
  } else if (roofStyle === 'setback') {
    terraces(p, h + 1, 35, 40, 5, a, false)
  } else if (modern && w > 70) {
    box(p, h + 1, w * 0.64, 6, d * 0.45, 0xd0ccc5, a, concreteMat)
    rim(p, h + 7, w * 0.64, d * 0.45, a, 1)
    equipment(p, h + 7, w * 0.65, d * 0.48, a)
  } else {
    equipment(p, h + 1, w, d, a)
    if (!brick && rnd() > 0.69) solar(offset(p, 0, -d * 0.21, a), h + 1.2, w * 0.74, d * 0.37, a)
    if (!brick && rnd() > 0.44) garden(offset(p, 0, d * 0.38, a), h + 1, w * 0.84, 8, a)
  }
}
function ring() {
  const p = pt(387, 212)
  function annulus(r, R, y, h, col, material = matte) {
    const s = new T.Shape()
    s.absarc(0, 0, R, 0, 2 * PI, false)
    const hole = new T.Path()
    hole.absarc(0, 0, r, 0, 2 * PI, true)
    s.holes.push(hole)
    const g = new T.ExtrudeGeometry(s, {
      depth: h,
      bevelEnabled: false,
      curveSegments: 100,
    }).rotateX(-PI / 2)
    const mat = material.clone()
    mat.color.set(col)
    mesh(g, mat).position.set(p[0], y, p[1])
  }
  annulus(129, 175, 0, 36, 0x152938, glass)
  for (let i = 0; i < 4; i++) {
    const y = i * 8.6
    annulus(126, 178, y + 2.8, 2.8, 0xeeeae0)
    annulus(126, 179, y + 4.95, 0.7, rail)
    annulus(128, 176, y + 7.4, 0.38, 0xebeae7)
  }
  for (let i = 0; i < 300; i++) {
    const a = (i * PI) / 150
    for (const r of [129, 173]) box(offset(p, r, 0, a), 0, 1, 35, 0.55, 0x92a2a8, a, matte, false)
  }
  annulus(125, 179, 35, 1.7, 0xdad9d4)
  annulus(126, 178, 36.7, 1, 0x293341)
  for (const r of [127, 145, 149, 157, 176]) annulus(r, r + 0.9, 37.7, 0.7, 0xb8babc)
  for (const r of [128, 150, 158]) annulus(r, r + (r === 150 ? 6 : 16), 37.7, 0.25, 0x394960, glass)
  for (let i = 0; i < 240; i++) {
    const a = (i * PI) / 120
    box(
      offset(p, 152, 0, a),
      38,
      49,
      0.28,
      i % 10 ? 0.19 : 0.82,
      i % 10 ? 0x566174 : 0x959da0,
      a,
      matte,
      false,
    )
  }
}
function tower() {
  const p = pt(518, 515),
    a = 0.727,
    at = (u, v) => offset(p, u, v, a),
    cyan = 0x8addf4
  footprint(p, 145, 151, a)
  for (let j = 0; j < 4; j++) box(p, j * 0.75, 166 - j * 6, 0.75, 169 - j * 6, 0xd5d4ca, a)
  const w = 137,
    d = 146
  box(p, 3, w - 10, 32, d - 10, 0x354c5a, a, glass)
  for (let side = 0; side < 4; side++) {
    const b = a + (side * PI) / 2
    for (let x = -60; x < 66; x += 20)
      box(offset(p, x, side % 2 ? 66 : 70, b), 3, 4, 128, 5, 0xbab8b0, b)
  }
  function section(u, v, W, D, y, H) {
    const q = at(u, v)
    box(q, y, W, H, D, 0x264b5d, a, glass)
    for (let side = 0; side < 4; side++) {
      const b = a + (side * PI) / 2,
        L = side % 2 ? D : W,
        Z = (side % 2 ? W : D) / 2
      const count = Math.ceil(L / 4.3),
        s = L / count
      for (let i = 0; i < count; i++) {
        const x = -L / 2 + s * (i + 0.5)
        box(
          offset(q, x, Z, b),
          y,
          s - 0.2,
          H,
          0.65,
          pick([0x34586b, 0x3c6476, 0x4f7780, 0x294e62, 0x47697a, 0x2e5366]),
          b,
          glass,
          false,
        )
        box(offset(q, x + s / 2, Z + 0.6, b), y, 0.64, H, 0.65, 0x859699, b, matte, false)
      }
      for (let i = 9; i < H - 3; i += 10)
        box(offset(q, 0, Z + 1, b), y + i, L, 1.3, 1.8, i % 20 === 9 ? 0x63818a : 0x788b90, b)
      for (const sign of [-1, 1]) box(offset(q, (sign * L) / 2, Z, b), y, 2.6, H, 2.6, 0xbdcecc, b)
    }
    for (const j of [y, y + H - 2]) {
      box(q, j, W + 4, 2, D + 4, 0xc9d4d1, a)
      box(q, j + 0.1, W + 4.6, 1.1, D + 4.6, cyan, a, lit)
    }
    box(q, y + H, W, 0.6, D, 0xc5bdb0, a, roof)
    rim(q, y + H, W, D, a, 1.9)
  }
  section(0, 0, w, d, 34, 50)
  box(p, 84, w - 10, 25, d - 10, 0x142b41, a, glass)
  for (const side of [0, 1, 2, 3]) {
    const b = a + (side * PI) / 2
    const atFace = (x, z) => offset(p, x, (side % 2 ? 66 : 70) + z, b)
    box(atFace(0, 0), 13.5, 128, 1.25, 2, 0x929b99, b)
    box(atFace(0, 2), 13, 31, 1, 11, 0x52656a, b)
    box(atFace(0, 3), 13.9, 33, 0.47, 10, 0x9ca4a4, b)
    box(atFace(0, -0.25), 3, 16, 10, 2.3, 0x182836, b, glass)
    for (const i of [-1, 0, 1]) box(atFace(i * 7.5, 1), 3, 0.64, 10, 0.83, 0xbdc6c6, b)
    for (const i of [-1, 1]) box(atFace(i * 14, 6.8), 3, 0.93, 10, 0.93, 0xaeb7b6, b)
    for (let i = 0; i < 10; i++) box(atFace(0, 1.8), 85 + i * 2.23, 126, 0.42, 0.5, 0x44617a, b)
  }
  for (let j = 0; j < 5; j++) rim(p, 86 + j * 4, w - 8, d - 8, a, 0.56, 0x416487)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) box(at(i * 68, j * 72), 33, 3, 114, 3, 0x77c6d9, a, lit)
  for (let side = 0; side < 4; side++) {
    const b = a + (side * PI) / 2
    for (let i = -60; i < 65; i += 4)
      box(offset(p, i, side % 2 ? 64 : 69, b), 3, 0.49, 29, 1, 0xacb7b6, b)
  }
  for (let side = 0; side < 4; side++) {
    const b = a + (side * PI) / 2
    for (let i = -57; i < 64; i += 11) {
      const q = offset(p, i, side % 2 ? 64 : 68, b)
      box(q, 85, 3, 23, 4, 0x234969, b)
      box(offset(q, 0, 2.1, b), 87, 0.8, 19, 0.5, 0x69b2de, b, lit)
    }
  }
  section(0, 0, w, d, 108, 39)
  section(0, -30, w, 86, 147, 41)
  section(-30, 43, 77, 60, 147, 41)
  for (const [u, v, W, D, y] of [
    [30, 68, 53, 5, 148],
    [63, 43, 4, 46, 148],
    [-34, 65, 60, 7, 189],
    [63, -27, 5, 65, 189],
    [-60, -5, 6, 104, 189],
  ])
    garden(at(u, v), y, W, D, a)
  box(at(-22, -23), 189, 59, 26, 55, 0xe4e2dc, a, stucco)
  rim(at(-22, -23), 215, 59, 55, a, 1.8)
  equipment(at(-22, -23), 215, 57, 50, a)
  box(at(-22, -23), 215.1, 56, 0.4, 52, 0x999b98, a, roof)
  for (const k of [-2, -1, 0, 1, 2]) {
    box(at(-22 + k * 10, -23), 189, 0.34, 26, 55.3, 0xb8b9b7, a)
    box(at(-22, -23 + k * 10), 189, 59.3, 26, 0.34, 0xb3b4ae, a)
  }
  for (const side of [-1, 1]) {
    box(at(7.6, -23 + 8 * side), 192, 0.45, 12, 7, 0xc7c6bb, a)
    for (let y = 195; y < 207; y += 1.2) box(at(-22 + 10 * side, 4.8), y, 8, 0.6, 0.6, 0x8c9391, a)
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      box(at(40 + i * 9, -21 + j * 12), 189, 6, 3, 4, 0xd5c3a1, a)
      box(at(-35 + i * 8, 40 + j * 12), 189, 6, 3, 4, 0xd5c3a1, a)
    }
  for (const [u, v] of [
    [39, -22],
    [-38, 39],
  ]) {
    const q = at(u, v)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) box(offset(q, i * 11, j * 17, a), 189, 1.5, 10, 1.5, 0x73543d, a)
    for (let i = -17; i <= 17; i += 3) box(offset(q, 0, i, a), 199, 25, 1.1, 1.8, 0x865e43, a)
  }
  for (const [u, v, y] of [
    [-54, 40, 189],
    [-32, 61, 189],
    [48, -47, 189],
    [56, -19, 189],
    [46, 57, 148],
    [59, 17, 148],
  ]) {
    const q = at(u, v)
    pole(q, y, 0.57, 6, 0x705638)
    for (let i = 0; i < 13; i++)
      put(
        pick(crowns),
        leaf,
        offset(q, rnd(-3, 3), rnd(-3, 3)),
        y + rnd(5, 10),
        2.3,
        2.4,
        2.2,
        pick([0x516c32, 0x8a9a3f, 0x476527]),
      )
  }
  for (const [u, v] of [
    [21, 35],
    [44, 29],
    [40, 53],
  ]) {
    const q = at(u, v)
    pole(q, 148, 0.5, 6, rail)
    pole(q, 154, 6, 1, u === 21 ? 0xc34d32 : 0xe3dbbc)
    pole(q, 150, 2.5, 0.55, 0x855f41)
    for (let i = 0; i < 4; i++) {
      const dir = (i * PI) / 2 + a
      box(offset(q, 4.25, 0, dir), 148, 2, 2, 2.25, 0xb79569, dir)
      box(offset(q, 5.2, 0, dir), 150, 0.44, 1.6, 2.3, 0x765440, dir)
    }
  }
}
function pavilion(x, v, a) {
  const p = pt(x, v)
  const corners = [
    [-80, -57],
    [67, -57],
    [96, -22],
    [85, 44],
    [51, 69],
    [-69, 69],
    [-96, 35],
    [-96, -30],
  ]
  const pts = (k = 1) => corners.map(([u, v]) => offset(p, u * k, v * k, a))
  shade(p, 143)
  slab(pts(), 0, 40, 0x497172, glass)
  for (const y of [2, 14, 28, 39]) slab(pts(1.035), y, 3, pale)
  loop(pts(), (l, r, i) => {
    const s = dist(l, r) / 5
    for (let j = 0; j < s; j++) box(lerp(l, r, j / s), 1, 0.8, 40, 1, 0xa3afaa, angle(l, r))
    bar(l, r, 42, 2, 1, rail)

    // Diagonal framing wrapping the facades
    for (let j = 0; j < 3; j++) {
      const u = lerp(l, r, j / 3),
        v = lerp(l, r, (j + 1) / 3)
      const w = dist(u, v),
        dh = (i % 2 ? 1 : -1) * 11
      const dir = new T.Vector3(v[0] - u[0], dh, v[1] - u[1])
      const rotation = new T.Quaternion().setFromUnitVectors(
        new T.Vector3(1, 0, 0),
        dir.normalize(),
      )
      box(lerp(u, v, 0.5), 19 + dh * (j - 1), Math.hypot(w, 11), 4, 4, pale, rotation)
    }
  })
  slab(pts(0.97), 42, 0.7, 0xe4e7e3, concreteMat)
  slab(pts(1.036), 36.1, 2.5, 0x408983, glass)
  const roof = [
    [-48, -29],
    [31, -29],
    [56, 33],
    [-55, 33],
  ].map(([u, v]) => offset(p, u, v, a))
  slab(roof, 42.8, 0.55, 0x628291, glass)
  loop(roof, (l, r, i) => {
    bar(l, r, 43.3, 3, 0.7, pale)
    if (i < 2)
      for (let t = 0; t < 8; t++) {
        const m = lerp(l, r, t / 8),
          q = lerp(roof[(i + 3) % 4], roof[i + 2], (t + 1) / 8)
        bar(m, q, 43.75, 0.38, 0.25, 0xc0ced1)
      }
    if (i < 2)
      for (let j = 1; j < 8; j++)
        bar(lerp(l, r, j / 8), lerp(roof[(i + 3) % 4], roof[i + 2], j / 8), 43.4, 0.7, 0.5, rail)
  })
  for (const i of [0, 3, 5, 7]) {
    const poly = pts(0.93),
      l = poly[i],
      r = poly[(i + 1) % 8]
    const corners = [l, r, lerp(r, p, 0.29), lerp(l, p, 0.29)]
    slab(corners, 42.9, 0.4, 0x587281, glass)
    loop(corners, (s, t) => bar(s, t, 43.3, 2, 0.7, pale))
    for (let j = 1; j < 12; j++)
      bar(lerp(l, r, j / 12), lerp(lerp(l, r, j / 12), p, 0.29), 43.4, 0.6, 0.5, rail)
  }
}
export function architecture() {
  ring()
  tower()
  pavilion(926, 256, 0.25)
  pavilion(1099, 322, 0.29)
  const lots = [
    [24, 329, 46, 52, 5],
    [65, 348, 43, 50, 5],
    [107, 363, 55, 52, 8, 0, { roofStyle: 'mansard' }],
    [43, 389, 54, 48, 5, 0, { roofStyle: 'mansard', awning: 0xb55136 }],
    [136, 408, 47, 60, 5, 0, { awning: 0x246455 }],
    [193, 383, 53, 55, 5, 0, { roofStyle: 'mansard', awning: 0xc49046 }],
    [246, 396, 42, 41, 5],
    [235, 375, 47, 38, 3],
    [285, 490, 48, 60, 6, 0, { awning: 0x23646b }],
    [329, 474, 50, 68, 7, 0, { roofStyle: 'mansard', awning: 0xac4630 }],
    [373, 449, 53, 49, 5],
    [621, 342, 53, 60, 6, 1],
    [661, 323, 47, 55, 6, 1, { roofStyle: 'setback' }],
    [733, 369, 58, 45, 9, 1],
    [649, 448, 48, 54, 6, 0, { awning: 0x2b605b }],
    [701, 465, 47, 49, 6, 0, { roofStyle: 'mansard' }],
    [743, 481, 46, 48, 5, 0, { awning: 0xb8763f }],
    [797, 435, 46, 46, 6, 1],
    [777, 391, 61, 59, 5],
    [858, 421, 79, 56, 6, 1],
    [1015, 506, 159, 64, 7, 1, { roofStyle: 'bronze' }],
    [1107, 539, 68, 55, 5, 1],
    [1186, 574, 158, 62, 7, 1, { roofStyle: 'solar' }],
    [1045, 663, 130, 65, 4, 1],
    [1116, 621, 65, 127, 6, 1],
    [843, 589, 143, 57, 6, 2, { awning: 0x225453 }],
    [880, 546, 56, 110, 6, 2],
    [930, 521, 94, 46, 6, 2],
    [1175, 421, 54, 55, 6, 0, { awning: 0xaa4833 }],
    [1227, 437, 44, 52, 6, 0, { roofStyle: 'mansard' }],
    [1286, 457, 52, 50, 9],
    [1331, 469, 47, 57, 6],
    [1300, 355, 54, 59, 7],
    [1247, 370, 39, 49, 5],
    [1365, 327, 56, 56, 6],
    [1020, 152, 44, 48, 6],
    [1064, 173, 42, 48, 6, 0, { roofStyle: 'mansard', awning: 0x8e3c28 }],
    [1105, 184, 47, 54, 6],
    [1201, 223, 64, 46, 7, 0, { roofStyle: 'mansard', awning: 0x2d6357 }],
    [1273, 242, 55, 51, 6, 0, { roofStyle: 'mansard' }],
    [1320, 230, 47, 49, 5],
    [1070, 120, 64, 60, 8],
    [1141, 142, 48, 49, 6, 0, { roofStyle: 'mansard' }],
    [1188, 153, 49, 50, 10],
    [1255, 179, 53, 54, 8],
    [1301, 193, 47, 45, 6],
    [1347, 201, 46, 51, 5],
    [1191, 744, 60, 47, 6, 0, { awning: 0xb05f34 }],
    [1260, 710, 61, 59, 5],
    [1323, 658, 66, 60, 6],
    [180, 108, 43, 22, 2, 1],
  ]
  for (const [x, v, w, d, n, style, { roofStyle, awning } = {}] of lots) {
    const p = pt(x, v)
    block(p, w, d, n, style, A, style === 2 ? 0xa66c50 : undefined, roofStyle)
    if (awning) storefront(p, w, d, A, awning)
  }
  // Leave a two-unit setback beyond the corners of each outlying block.
  const radius = Math.hypot(70, 55) / 2 + 2
  for (let x = 1420; x < 1880; x += 110) {
    for (let v = 240; v < 850; v += 70) {
      const p = pt(x, v)
      if (clear(p, radius)) block(p, 70, 55, Math.floor(rnd(4, 8)))
    }
  }
}
