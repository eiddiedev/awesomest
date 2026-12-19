import { type DatacenterContext, H, palette } from './context'

export function buildHallShell(ctx: DatacenterContext): void {
  const { box, panel, pipe, light, flare, mats, signs } = ctx
  const { dark, iron, silver, zinc, copper, petrol, frost, full } = palette
  const half = 12.4
  const roofY = 8.9

  box(0, -0.139, -17, 24.8, 0.27, 34, 0x1d252a, mats.satin)
  panel(0, 0, -17, 24.8, 34, mats.floors, 0, -H)
  box(0, roofY + 0.11, -17, 24.8, 0.22, 34, 0x262f34, mats.steel)
  box(0, roofY * 0.5, -34.11, 24.8, roofY, 0.22, full, mats.concrete)
  box(0, (roofY + 2.55) * 0.5, 0.12, 1.96, roofY - 2.55, 0.24, full, mats.aprons)
  for (const s of [-1, 1] as const) {
    box(s * (half + 0.98) * 0.5, roofY * 0.5, 0.12, half - 0.98, roofY, 0.24, full, mats.concrete)
    box(s * (half + 0.11), roofY * 0.5, -17, 0.22, roofY, 34, full, mats.concrete)
    box(s * half, 0.29, -17, 0.12, 0.58, 34, 0x374953, mats.satin)
    box(s * half, 1.85, -17, 0.057, 0.14, 34, 0x9d6427, mats.aged)
    box(s * (half + 0.98) * 0.5, 0.21, -0.04, half - 0.98, 0.42, 0.08, dark, mats.satin)
    for (let i = 0; i < 5; i++) {
      const x = s * (1.937 + i * 2.45)
      box(x, 4.633, -0.064, 0.158, 8.63, 0.159, 0xa2acae, mats.posts)
      for (const y of [3.876, 6.099]) box(x, y, -0.119, 0.292, 0.184, 0.148, dark, mats.satin)
      for (let k = 0; k < 3; k++)
        pipe(x + s * (0.153 + 0.155 * k), 4.737, -0.141, 0.042, 8.299, k === 0 ? copper : silver)
    }
    for (const y of [3.671, 3.836, 6.233]) {
      pipe(s * 6.2, y, -0.283, 0.069, 12.4, y < 3.8 ? petrol : zinc, 0, H)
      for (let i = 0; i < 5; i++) pipe(s * (1.962 + i * 2.453), y, -0.283, 0.093, 0.163, iron, 0, H)
    }
    box(s * 3.502, 3.363, -0.235, 1.784, 0.178, 0.37, dark)
    light(s * 3.502, 3.257, -0.301, 1.386, 0.044, 0.141, frost)
    flare(s * 3.502, 3.246, -0.411, 2.083, 1.091, 0x72bde8, Math.PI)
    for (let i = 0; i < 4; i++) {
      const x = s * (2.061 + 2.832 * i)
      box(x, 5.048, -0.162, 2.22, 1.411, 0.212, iron, mats.satin)
      panel(x, 5.048, -0.273, 2.089, 1.321, signs.ventilation, Math.PI)
    }
    panel(s * 3.6, 1.94, -0.012, 2.2, 1.72, signs.station, Math.PI)
    for (let j = 0; j < 8; j++) box(s * half, 3.94, -1.24 - j * 4.3, 0.055, 7.88, 0.043, iron)
  }
  panel(0, 2.93, -0.022, 0.91, 0.327, signs.exit, Math.PI)
  box(0, 0.24, -33.96, 24.8, 0.48, 0.08, dark, mats.satin)
}

export function buildServiceDeck(ctx: DatacenterContext): (x: number, z: number) => number {
  const { box, panel, pipe, light, strut, block, mats, signs } = ctx
  const { dark, iron, silver, zinc, copper, orange, frost } = palette
  const top = 0.896
  const rise = top / 7
  const run = 0.34
  const first = 2.76
  const last = 12.94
  const mid = -(first + last) / 2
  const span = last - first - 14 * run

  function height(x: number, z: number): number {
    if (Math.abs(x) > 1.54) return 0
    const d = Math.min(-z - first, last + z)
    return Math.max(0, Math.min(top, Math.ceil(d / run) * rise))
  }

  box(0, top - 0.151, mid, 3.04, 0.294, span, 0x445463, mats.grate)
  panel(0, top, mid, 3.04, span, mats.floors, 0, -H)
  panel(0, top + 0.003, mid - 0.635, 1.832, 0.527, mats.stencilled, 0, -H)
  for (const z of [-15.341, -25.735]) panel(0, 0.003, z, 2.109, 0.606, mats.stencilled, 0, -H)

  for (const end of [1, -1] as const) {
    const start = end > 0 ? -first : -last
    for (let step = 0; step < 7; step++) {
      const z = start - end * (step + 0.5) * run
      const y = (step + 1) * rise
      box(0, y - 0.035, z, 3.08, 0.07, 0.336, 0x95a3af, mats.aged)
      box(0, y - 0.042, z + end * 0.158, 3.04, 0.075, 0.023, silver)
      for (let i = 0; i < 3; i++)
        box(0, y + 0.003, z + end * (0.124 - i * 0.042), 2.97, 0.005, 0.015, i ? dark : 0xe7a82a)
      for (const s of [-1, 1] as const) {
        box(s * 1.241, y + 0.001, z, 0.243, 0.004, 0.238, 0xd49231, mats.aged)
        light(s * 0.995, y - 0.044, z + end * 0.171, 0.306, 0.013, 0.014, frost)
      }
    }
    for (const s of [-1, 1] as const) {
      const a = -end * 7 * run
      const x = s * 1.485
      strut([x, 0.04, start], [x, top - 0.06, start + a], 0.115, 0.203, dark, mats.satin)
      for (const u of [0.07, 0.54, 1]) pipe(x, top * u + 0.502, start + a * u, 0.036, 1.045, silver)
      for (const y of [0.51, 1.02]) {
        strut(
          [x, y, start],
          [x, top + y, start + a],
          0.039,
          0.039,
          y === 0.51 ? zinc : orange,
          y > 0.51 ? mats.abrasion : mats.steel,
          true,
        )
      }
      for (const u of [0, 0.538, 1]) {
        pipe(x, top * u + 0.506, start + a * u, 0.051, 0.108, iron, H + 0.342 * end)
        pipe(x, top * u + 0.967, start + a * u, 0.053, 0.066, zinc)
        box(x, top * u + 0.073, start + a * u, 0.122, 0.126, 0.135, dark)
      }
      for (const u of [0.209, 0.249, 0.289, 0.671, 0.711, 0.751]) {
        pipe(x, top * u + 1.02, start + a * u, 0.041, 0.046, 0x303338, H + 0.362 * end)
      }
      for (const u of [0.192, 0.772]) {
        pipe(x, top * u + 1.02, start + a * u, 0.042, 0.026, 0xecd7a2, H + 0.362 * end)
      }
      for (const u of [0.169, 0.581]) {
        strut(
          [x, top * u + 0.062, start + a * u],
          [x, top * (u + 0.34) + 0.467, start + a * (u + 0.34)],
          0.021,
          0.021,
          iron,
          mats.steel,
          true,
        )
      }
      for (const u of [0, 0.54, 1])
        pipe(x, top * u + 1.017, start + a * u, 0.05, 0.102, dark, H + 0.342 * end)
      pipe(x, 0.531, start, 0.039, 0.98, orange, 0, 0, mats.abrasion)
    }
    panel(0, 0.089, start + end * 0.006, 0.515, 0.064, signs.noStep, end === 1 ? 0 : Math.PI)
  }

  for (const s of [-1, 1] as const) {
    const x = s * 1.485
    block(x + 0.099 * s, mid, 0.328, last - first + 0.05)
    box(x, top - 0.105, mid, 0.11, 0.24, span + 0.06, dark, mats.satin)
    for (let i = 0; i <= 5; i++) {
      const z = mid + span * (i * 0.2 - 0.5)
      pipe(x, top + 0.519, z, 0.033, 1.036, silver)
      box(x, top + 0.062, z, 0.109, 0.133, 0.125, iron)
      pipe(x, top + 1.017, z, 0.052, 0.084, iron, H)
      pipe(x, top + 0.519, z, 0.045, 0.082, dark, H)
      pipe(x, top + 0.961, z, 0.047, 0.046, zinc)
      box(x, top - 0.47, z, 0.139, 0.873, 0.139, iron, mats.satin)
    }
    pipe(x, top + 1.02, mid, 0.039, span, orange, H, 0, mats.abrasion)
    pipe(x, top + 0.51, mid, 0.029, span, zinc, H)
    light(x, top - 0.135, mid, 0.125, 0.031, span - 0.067, frost)
    for (const y of [0.21, 0.36, 0.51]) pipe(x, y, mid, 0.053, span, y < 0.42 ? dark : copper, H)
    for (let i = 0; i < 2; i++) {
      strut(
        [x, 0.092, mid - span / 2 + (i * span) / 2],
        [x, top - 0.16, mid + (i * span) / 2],
        0.059,
        0.062,
        dark,
      )
    }
  }

  return height
}

export function buildCeilingAndBridges(ctx: DatacenterContext): void {
  const { box, panel, pipe, light, flare, strut, block, mats, colors, signs } = ctx
  const { black, dark, iron, silver, zinc, copper, orange, frost } = palette

  const columns = [-3.302, -13.026, -23.31, -31.567] as const
  for (const z of columns) {
    box(0, 7.928, z, 24.7, 0.679, 0.198, 0x435762, mats.posts)
    for (const y of [7.59, 8.252]) box(0, y, z, 24.719, 0.077, 0.522, silver, mats.satin)
    box(0, 6.392, z, 24.6, 0.171, 0.256, zinc, mats.satin)
    for (let i = 0; i < 16; i++) {
      strut(
        [-12.24 + i * 1.53, i % 2 ? 7.583 : 6.438, z],
        [-12.24 + (i + 1) * 1.53, i % 2 ? 6.438 : 7.583, z],
        0.148,
        0.175,
        iron,
      )
    }
    for (const s of [-1, 1] as const) {
      for (const n of [0, 1] as const) {
        const x = s * (4.812 + n * 5.765)
        block(x, z, 0.682, 0.634)
        box(x, 0.286, z, 0.682, 0.576, 0.632, 0xbcc1bc, mats.aprons)
        box(x, 3.883, z, 0.15, 7.766, 0.41, 0xc4d7e2, mats.aged)
        for (const a of [-1, 1] as const) {
          box(x, 3.848, z + a * 0.224, 0.433, 7.696, 0.078, 0xc9d7e1, mats.aged)
          box(x, 0.91, z + a * 0.274, 0.447, 0.742, 0.044, orange, mats.aged)
          panel(x, 0.962, z + a * 0.301, 0.421, 0.133, signs.hazard, a === 1 ? 0 : Math.PI)
          box(x, 1.884, z + a * 0.27, 0.391, 0.485, 0.017, dark)
          panel(x, 1.885, z + a * 0.283, 0.34, 0.261, signs.tag, a === 1 ? 0 : Math.PI)
          strut([x, 5.111, z], [x + a * 1.886, 6.383, z], 0.18, 0.229, iron, mats.satin)
          for (const b of [-1, 1] as const)
            box(x + a * 0.161, 0.391, z + b * 0.229, 0.098, 0.61, 0.096, orange, mats.enamel)
        }
        for (const y of [0.594, 1.298, 4.923, 6.278]) box(x, y, z, 0.505, 0.079, 0.572, dark)
        const X = x - s * 0.245
        box(X, 2.69, z, 0.189, 0.623, 0.196, black)
        light(X - s * 0.103, 2.729, z, 0.075, 0.392, 0.166, n ? frost : colors.yellow)
        for (const a of [-1, 1] as const) {
          flare(
            X - s * 0.152,
            2.731,
            z + a * 0.07,
            1.667,
            1.96,
            n ? 0x93c1eb : 0xf77919,
            a < 0 ? Math.PI - 0.666 * s : 0.666 * -s,
          )
        }
      }
    }
  }

  for (let i = 0; i < 21; i++) {
    const x = i * 1.18 - 11.8
    box(x, 8.622, -17, 0.125, 0.377, 34, iron)
    box(x, 8.449, -17, 0.274, 0.068, 34, 0x586a73)
    if (i % 3 === 0) {
      pipe(x + 0.319, 8.521, -17, 0.094, 34, silver, H)
      pipe(x + 0.552, 8.529, -17, 0.111, 34, copper, H)
    }
  }

  for (const z of [-13.026, -23.31] as const) {
    box(0, 4.523, z, 24.78, 0.177, 1.381, dark, mats.satin)
    for (const a of [-1, 1] as const) {
      const Z = z + a * 0.661
      box(0, 4.611, Z, 24.77, 0.221, 0.072, silver, mats.grate)
      box(0, 4.733, Z, 24.77, 0.093, 0.061, orange, mats.enamel)
      for (let i = 0; i < 19; i++) box(-11.73 + 1.3 * i, 5.148, Z, 0.042, 1.064, 0.053, zinc)
      for (const y of [5.14, 5.684])
        pipe(0, y, Z, 0.039, 24.77, y === 5.14 ? zinc : orange, 0, H, mats.abrasion)
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 8.09
        box(x, 4.415, Z, 0.409, 0.142, 0.196, dark, mats.satin)
        light(x, 4.354, Z, 0.282, 0.067, 0.091, colors.yellow)
        flare(x, 4.337, Z + a * 0.101, 1.489, 1.202, 0xff8327, a < 0 ? Math.PI : 0)
      }
    }
    for (const x of [-3.98, -1.99, 0, 1.99, 3.98]) box(x, 4.398, z, 0.077, 0.111, 1.388, zinc)
    for (const a of [-1, 1] as const)
      pipe(0, 4.201, z + a * 0.26, 0.119, 24.8, a === 1 ? copper : iron, 0, H)
  }
}
