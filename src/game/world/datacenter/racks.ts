import { bayZ, type DatacenterContext, H, palette } from './context'

export function buildRacksAndOverhead(ctx: DatacenterContext): void {
  const { put, box, light, pipe, panel, flare, block, curve, label, mats, colors, signs } = ctx
  const { black, dark, iron, silver, zinc, copper, petrol } = palette

  const pitch = 0.85
  const count = 8
  const length = count * pitch
  const loom = curve(
    [
      [0, 2.44, 0],
      [0.122, 2.88, 0.02],
      [0.378, 3.17, 0.1],
      [0.611, 3.18, 0.22],
      [0.901, 3.66, 0.24],
    ],
    0.025,
    9,
    5,
  )
  const tail = curve(
    [
      [0, 2.34, 0],
      [0.082, 2.122, -0.066],
      [0.143, 1.221, 0.039],
      [0.134, 0.46, 0.095],
      [0, 0.342, 0.18],
    ],
    0.014,
    8,
    5,
  )
  const endCaps = label('SFO', 'CLUSTER   /   07', 'bay', 1.91)

  for (let k = 0; k < 3; k++) {
    for (const s of [-1, 1] as const) {
      for (let outer = 0; outer < 2; outer++) {
        const z0 = bayZ[k]!
        const x = s * (2.956 + outer * 3.97)
        const front = x - s * 0.601
        const back = x + s * 0.601
        const angle = -s * H
        const index = k * 4 + outer * 2 + (s + 1) / 2
        block(x, z0, 1.375, length + 0.2)
        box(x, 0.112, z0, 1.23, 0.224, length + 0.065, black, mats.satin)
        box(x, 2.587, z0, 1.231, 0.123, length + 0.05, 0x323e45, mats.satin)
        box(x, 2.716, z0, 1.08, 0.135, length - 0.089, dark)
        for (const d of [-1, 1] as const) {
          box(x + d * 0.577, 2.776, z0, 0.033, 0.079, length, silver)
          box(x + d * 0.587, 0.18, z0, 0.068, 0.037, length, zinc)
          if (!outer) light(x + d * 0.597, 0.162, z0, 0.038, 0.017, length - 0.081, 0x74b5d8)
        }
        for (let j = 0; j < count; j++) {
          const z = z0 + pitch * (j - (count - 1) * 0.5)
          box(x, 1.391, z, 1.19, 2.338, pitch - 0.011, 0x1b272e, mats.satin)
          panel(front, 1.389, z, 0.785, 2.28, mats.skins[(j + k + outer) % 3]!, angle)
          panel(back, 1.389, z, 0.782, 2.281, mats.skins[3]!, -angle)
          const latch = front - 0.038 * s
          box(front - s * 0.014, 1.397, z - 0.396, 0.07, 2.366, 0.045, dark)
          box(latch, 1.369, z + 0.351, 0.048, 0.306, 0.039, black)
          box(latch - s * 0.027, 1.395, z + 0.351, 0.035, 0.143, 0.036, silver)
          box(front - s * 0.027, 2.49, z, 0.025, 0.068, 0.722, iron)
          for (let u = 0; u < 4; u++)
            box(front - s * 0.016, 0.37 + 0.523 * u, z, 0.043, 0.018, 0.729, 0x415562)
          if (j % 2 === 0) {
            const loomColors = [copper, petrol, 0x253943] as const
            const tailColors = [dark, copper, petrol] as const
            for (let b = 0; b < 3; b++) {
              put(
                loom,
                mats.enamel,
                loomColors[b]!,
                x - s * 0.37,
                0,
                z + b * 0.078,
                1,
                1,
                1,
                0,
                s < 0 ? Math.PI : 0,
              )
              put(
                tail,
                mats.enamel,
                tailColors[b]!,
                back,
                0,
                z - 0.24 + b * 0.041,
                1,
                1,
                1,
                0,
                s < 0 ? Math.PI : 0,
              )
            }
          }
        }
        for (const end of [-1, 1] as const) {
          const z = z0 + end * length * 0.5
          const ry = end === 1 ? 0 : Math.PI
          box(x, 1.392, z, 1.19, 2.351, 0.047, 0xc2d7e4, mats.aged)
          for (const d of [-1, 1] as const)
            box(x + d * 0.546, 1.387, z + end * 0.029, 0.052, 2.351, 0.086, iron)
          box(x, 1.996, z + end * 0.042, 0.906, 0.899, 0.05, black, mats.satin)
          for (const d of [-1, 1] as const) {
            for (const y of [0.317, 1.214, 1.544, 2.464])
              pipe(x + d * 0.482, y, z + end * 0.051, 0.015, 0.049, silver, H)
          }
          for (let n = 0; n < 3; n++)
            box(x - 0.317 + n * 0.317, 0.318, z + end * 0.031, 0.244, 0.031, 0.02, black)
          panel(x, 0.236, z + end * 0.049, 0.761, 0.078, signs.hazard, ry)
          panel(x, 1.993, z + end * 0.07, 0.866, 0.846, signs.bays[index]!, ry)
          panel(x, 0.774, z + end * 0.032, 0.835, 0.7, signs.ventilation, ry)
          panel(x + s * 0.26, 1.34, z + end * 0.033, 0.219, 0.16, signs.tag, ry)
          panel(x - s * 0.216, 1.343, z + end * 0.033, 0.282, 0.147, endCaps, ry)
          box(x, 2.538, z + end * 0.095, 1.066, 0.068, 0.152, dark, mats.satin)
          light(
            x,
            2.508,
            z + end * 0.151,
            0.836,
            0.022,
            0.075,
            outer ? colors.yellow : colors.white,
          )
          flare(x, 2.491, z + end * 0.19, 1.51, 0.352, outer ? 0xf99129 : 0x9ed5f2, ry)
          for (const d of [-1, 1] as const) {
            const xx = x + d * 0.497
            box(xx, 0.228, z + end * 0.065, 0.108, 0.42, 0.109, 0xdb8628, mats.aged)
            for (let m = 0; m < 2; m++)
              box(xx, 0.17 + 0.129 * m, z + end * 0.065, 0.11, 0.062, 0.111, black)
          }
        }
      }
    }
  }

  for (const s of [-1, 1] as const) {
    for (const [row, x] of [
      [0, 3.49 * s],
      [1, 7.466 * s],
    ] as const) {
      const side = row === 0 ? s : -s
      for (const d of [-1, 1] as const) {
        box(x + d * 0.307, 3.699, -17, 0.046, 0.171, 33, iron)
        box(x + d * 0.305, 3.639, -17, 0.071, 0.049, 33.01, silver)
      }
      for (let i = 0; i < 81; i++) box(x, 3.641, -0.58 - i * 0.409, 0.583, 0.026, 0.056, zinc)
      const pipeColors = [dark, copper, iron, petrol, black] as const
      for (let i = 0; i < 5; i++)
        pipe(x + (0.106 * i - 0.213), 3.718, -17, 0.052, 33, pipeColors[i]!, H)
      for (let i = 0; i < 8; i++) {
        const z = -2.17 - i * 4.225
        box(x, 3.599, z, 0.799, 0.061, 0.108, dark)
        for (const d of [-1, 1] as const) pipe(x + d * 0.367, 5.295, z, 0.014, 3.377, zinc)
      }
      for (let k = 0; k < 3; k++) {
        const z = bayZ[k]!
        const X = x - side * 1.053
        for (let i = 0; i < 3; i++) {
          const zz = z - 2.36 + 2.36 * i
          box(X, 3.382, zz, 0.231, 0.092, 2.089, dark, mats.satin)
          box(X, 3.424, zz, 0.103, 0.081, 2.01, zinc)
          light(X, 3.328, zz, 0.128, 0.016, 1.96, row ? colors.yellow : colors.white)
          for (const d of [-1, 1] as const)
            box(X + side * 0.538, 3.51, zz + d * 0.766, 1.268, 0.109, 0.039, iron)
        }
      }
      for (let i = 0; i < 2; i++) {
        const X = x + side * (0.691 + 0.345 * i)
        const Y = 4.196 + row * 0.532
        pipe(X, Y, -17, 0.147, 33.96, i ? (s > 0 ? petrol : copper) : silver, H, 0, mats.enamel)
        for (let j = 0; j < 7; j++) {
          const z = -1.132 - j * 5.109
          pipe(X, Y, z, 0.162, 0.234, iron, H)
          for (const a of [-1, 1] as const) pipe(X, Y, z + 0.096 * a, 0.182, 0.049, silver, H)
        }
      }
    }
  }
}

export function buildDiagnosticCart(ctx: DatacenterContext): void {
  const { put, box, pipe, panel, block, curve, label, mats } = ctx
  const { black, dark, silver, orange, signal } = palette

  const cx = -3.101
  const cz = -14.18
  block(cx, cz, 1.261, 0.676)
  for (const z of [cz - 0.269, cz + 0.269]) {
    for (const x of [cx - 0.502, cx + 0.502]) {
      pipe(x, 0.101, z, 0.077, 0.05, black, H)
      box(x, 0.53, z, 0.045, 0.794, 0.045, silver)
    }
  }
  for (const y of [0.222, 0.863]) box(cx, y, cz, 1.219, 0.086, 0.688, signal, mats.enamel)
  for (let i = 0; i < 4; i++) {
    box(cx, 0.317 + i * 0.145, cz, 0.998, 0.126, 0.534, 0x91371d)
    box(cx, 0.328 + i * 0.145, cz + 0.294, 0.804, 0.019, 0.063, silver)
  }
  box(cx, 0.931, cz, 0.578, 0.035, 0.371, dark)
  box(cx, 1.095, cz - 0.176, 0.571, 0.335, 0.027, black, mats.steel, -0.178)
  panel(
    cx,
    1.095,
    cz - 0.155,
    0.542,
    0.3,
    label('RACK A2', 'THERMAL LOAD', 'scope', 1.807),
    0,
    -0.178,
  )
  for (let i = 0; i < 6; i++) {
    for (let j = 0; j < 13; j++) {
      box(cx + (j - 6) * 0.037, 0.953, cz + i * 0.032 - 0.121, 0.03, 0.009, 0.026, black)
    }
  }
  box(cx, 0.95, cz + 0.121, 0.164, 0.006, 0.09, 0x67737b)
  for (let i = 0; i < 3; i++) {
    box(
      cx - 0.394,
      0.914 + i * 0.011,
      cz + 0.066,
      0.176,
      0.009,
      0.257,
      i === 0 ? orange : 0xb8b298,
      mats.satin,
      0,
      0.16 - i * 0.055,
    )
  }
  box(cx - 0.392, 0.953, cz + 0.037, 0.012, 0.012, 0.156, black, mats.steel, 0, 0.312)
  const diagnostic = curve(
    [
      [0, 0, 0],
      [0.241, -0.187, 0.076],
      [0.26, -0.658, 0.095],
      [0.414, -0.892, 0.123],
      [0.544, -0.978, -0.116],
      [0.441, -0.904, -0.289],
      [0.279, -0.781, -0.151],
      [0.396, -0.311, -0.179],
      [0.511, 0.154, -0.193],
    ],
    0.012,
    27,
    6,
  )
  put(diagnostic, mats.enamel, black, cx + 0.248, 0.925, cz - 0.135)
  pipe(cx + 0.442, 1.005, cz + 0.025, 0.055, 0.202, 0xd48326)
  pipe(cx + 0.442, 1.11, cz + 0.025, 0.046, 0.02, black)
}
