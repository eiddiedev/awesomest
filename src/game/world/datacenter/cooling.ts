import {
  CircleGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardNodeMaterial,
  Shape,
  ShapeGeometry,
  TorusGeometry,
} from 'three/webgpu'
import { bayZ, type DatacenterContext, H, paint, palette, v } from './context'

export function buildSideInfrastructure(ctx: DatacenterContext): void {
  const { put, box, light, pipe, panel, flare, block, curve, geoms, mats, signs } = ctx
  const { black, dark, iron, silver, zinc, copper, petrol, signal, frost } = palette

  const barrel = new CylinderGeometry(1, 1, 1, 28)
  const elbow = curve(
    [
      [0, 0, 0],
      [0, 0.607, 0],
      [-0.119, 0.929, 0],
      [-0.439, 1.063, 0],
      [-1.239, 1.063, 0],
    ],
    0.176,
    17,
    12,
  )

  for (let k = 0; k < 3; k++) {
    const z0 = bayZ[k]!
    panel(-12.367, 5.398, z0, 3.94, 3.032, signs.north, H)
    panel(12.367, 2.46, z0 + 2.652, 1.534, 1.18, signs.watt, -H)
    for (const a of [-1, 1] as const) {
      const z = z0 + a * 1.722
      const x = -11.077
      block(x, z, 2.638, 2.127)
      box(x, 0.155, z, 2.187, 0.307, 2.136, iron, mats.satin)
      put(barrel, mats.abrasion, 0xc0cdd6, x, 1.61, z, 0.873, 2.667, 0.873)
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * i) / 8
        box(x + Math.sin(ang) * 0.874, 1.581, z + Math.cos(ang) * 0.874, 0.017, 2.173, 0.019, iron)
        pipe(x + Math.sin(ang) * 0.851, 2.928, z + Math.cos(ang) * 0.851, 0.026, 0.092, silver)
      }
      for (const y of [0.903, 2.126]) put(barrel, mats.steel, zinc, x, y, z, 0.886, 0.036, 0.886)
      for (let i = 0; i < 18; i++)
        box(
          x + 1.053,
          0.836 + i * 0.087,
          z + 0.141,
          0.037,
          0.013,
          i % 5 === 0 ? 0.116 : 0.055,
          silver,
        )
      flare(x + 1.133, 1.619, z, 0.629, 2.718, 0x3dc9f5, H)
      panel(x + 0.771, 1.534, z + 0.437, 0.241, 0.186, signs.tag, H + 0.54)
      for (const [y, h, r, c] of [
        [0.466, 0.126, 0.901, black],
        [0.58, 0.102, 0.913, silver],
        [2.455, 0.086, 0.885, petrol],
        [2.79, 0.211, 0.925, silver],
        [2.973, 0.12, 0.781, zinc],
        [3.081, 0.151, 0.312, iron],
      ] as const) {
        put(barrel, mats.steel, c, x, y, z, r, h, r)
      }
      put(elbow, mats.enamel, a < 0 ? petrol : signal, x, 3.1, z)
      pipe(x + 0.919, 1.601, z, 0.11, 2.042, black)
      pipe(x + 1.035, 1.603, z, 0.064, 1.722, frost, 0, 0, mats.glass)
      for (const y of [0.721, 2.448]) {
        pipe(x + 1.035, y, z, 0.119, 0.142, silver)
        pipe(x + 0.908, y, z, 0.093, 0.337, iron, 0, H)
      }
      box(x + 0.932, 1.595, z - 0.365, 0.212, 0.367, 0.557, dark)
      panel(x + 1.049, 1.594, z - 0.365, 0.495, 0.295, signs.valve, H)
      for (let i = 0; i < 3; i++)
        pipe(
          x + 0.803 + (i & 1) * 0.077,
          1.745,
          z + 0.612 + i * 0.182,
          0.065,
          3.417,
          i ? iron : copper,
        )
      put(geoms.ring, mats.enamel, signal, x + 1.013, 1.368, z + 0.832, 0.189, 0.189, 0.369, 0, H)
      for (const angle of [0, Math.PI / 3, (Math.PI * 2) / 3]) {
        box(x + 1.013, 1.368, z + 0.832, 0.029, 0.37, 0.025, signal, mats.enamel, angle)
      }
      pipe(x + 0.968, 1.368, z + 0.832, 0.047, 0.216, zinc, 0, H)
    }

    box(12.103, 5.413, z0, 0.562, 2.734, 8.68, 0x344554, mats.satin)
    for (let i = 0; i < 7; i++) {
      const z = z0 + (i - 3) * 1.172
      const tone = paint(
        k === 1 ? 0x71b4de : 0xffbd71,
        (i % 4 === 0 ? 0.36 : 1) * (i % 3 === 0 ? 1.58 : 1),
      )
      light(11.815, 5.479, z, 0.049, 2.021, 1.108, tone)
      box(11.736, 5.432, z - 0.569, 0.118, 2.242, 0.086, black)
      for (let j = 0; j < ((i % 4) + 1) * 2; j++) {
        box(11.682, 6.489 - j * 0.113, z, 0.162, 0.057, 1.141, iron, mats.steel, 0, 0, -0.362)
      }
      for (const y of [4.469, 5.793, 6.511]) box(11.699, y, z, 0.224, 0.073, 1.174, zinc)
    }
    box(11.622, 4.287, z0, 0.673, 0.16, 8.805, iron, mats.satin)
    const x = 11.748
    block(x, z0 - 0.931, 1.284, 5.04)
    for (let i = 0; i < 5; i++) {
      const z = z0 + 0.998 - i * 0.98
      box(x, 1.497, z, 1.249, 2.994, 0.978, 0x939c9c, mats.satin)
      box(x - 0.655, 1.54, z, 0.079, 2.675, 0.913, 0x99aeb1, mats.posts)
      panel(x - 0.697, 0.655, z, 0.695, 0.719, signs.ventilation, -H)
      panel(x - 0.698, 2.446, z, 0.337, 0.245, signs.tag, -H)
      box(x - 0.72, 1.626, z - 0.287, 0.063, 0.376, 0.049, black)
      for (let b = 0; b < 3; b++)
        light(x - 0.699, 1.934, z + 0.082 * b, 0.02, 0.043, 0.043, b ? 0x7ac768 : 0xff9729)
    }
  }
  const sidePipeColors = [iron, signal, zinc] as const
  for (const s of [-1, 1] as const) {
    for (let i = 0; i < 3; i++)
      pipe(s * 11.864, 3.369 + i * 0.235, -17, 0.096, 34, sidePipeColors[i]!, H)
  }
}

export function buildCoolingFanAndRearDoors(ctx: DatacenterContext): void {
  const {
    scene,
    updates,
    put,
    box,
    light,
    pipe,
    panel,
    flare,
    strut,
    block,
    geoms,
    mats,
    colors,
    signs,
  } = ctx
  const { black, dark, iron, silver, zinc, orange, petrol, signal, frost } = palette

  const fan = v(0, 3.697, -33.575)
  const wheel = new Group()
  scene.add(wheel)
  wheel.position.copy(fan)
  const circle = new CircleGeometry(1, 64)
  const perimeter = new TorusGeometry(2.429, 0.164, 14, 76)
  put(perimeter, mats.abrasion, 0x9ca7aa, 0, fan.y, -33.389)
  box(0, fan.y, -33.781, 5.625, 5.527, 0.132, 0x7c9198, mats.posts)
  for (const s of [-1, 1] as const) {
    const x = 2.753 * s
    box(x, 3.268, -33.542, 0.217, 6.497, 0.294, 0x757e81, mats.satin)
    box(x, 0.487, -33.47, 0.631, 0.972, 0.831, 0xb6c2c2, mats.aprons)
    box(x, 0.986, -33.47, 0.724, 0.108, 0.857, dark)
    block(x, -33.533, 0.729, 0.869)
    for (const d of [-1, 1] as const) {
      box(x, fan.y + 1.597 * d, -33.372, 0.116, 1.488, 0.067, orange, mats.abrasion)
      strut(
        [x, fan.y + d * 0.866, -33.486],
        [s * 0.931, fan.y + d * 2.712, -33.486],
        0.134,
        0.111,
        iron,
      )
      panel(s * 2.333, fan.y + d * 2.292, -33.535, 0.349, 0.257, signs.tag)
    }
    box(s * 1.454, 0.692, -33.426, 2.573, 0.627, 0.548, 0x728088, mats.posts)
    panel(s * 1.454, 0.691, -33.142, 1.924, 0.521, signs.ventilation)
    for (const a of [-1, 1] as const) {
      box(s * 1.456 + a * 0.869, 1.148, -33.353, 0.221, 0.162, 0.196, iron)
      light(s * 1.456 + a * 0.869, 1.148, -33.236, 0.176, 0.079, 0.048, colors.yellow)
      flare(s * 1.456 + a * 0.869, 1.148, -33.177, 0.895, 1.377, 0xff5c1b)
    }
  }
  box(0, 6.453, -33.45, 5.804, 0.192, 0.277, zinc)
  box(0, 1.036, -33.45, 5.804, 0.126, 0.277, orange, mats.abrasion)
  for (let i = 0; i < 44; i++) {
    const a = (i * Math.PI) / 22
    pipe(2.423 * Math.sin(a), fan.y + 2.423 * Math.cos(a), -33.219, 0.048, 0.101, iron, H)
  }
  for (let i = 0; i < 3; i++)
    put(
      geoms.ring,
      mats.steel,
      dark,
      0,
      fan.y,
      -33.237,
      0.873 + 0.566 * i,
      0.873 + 0.566 * i,
      0.347,
    )
  for (let i = 0; i < 9; i++) {
    pipe(
      0,
      fan.y - 1.783 + i * 0.444,
      -33.691,
      0.052,
      Math.sqrt(4.905 - (i - 4) * (i - 4) * 0.197) * 2,
      dark,
      0,
      H,
    )
  }
  put(circle, mats.flat, paint(0xffa04b, 3.74), 0, fan.y, -33.699, 2.231, 2.231)
  const fanRadii = [2.282, 2.178, 1.776, 1.252, 0.677] as const
  for (let i = 0; i < 5; i++) {
    const r = fanRadii[i]!
    put(
      geoms.ring,
      mats.steel,
      i === 1 ? orange : silver,
      0,
      fan.y,
      -33.315,
      r,
      r,
      i < 2 ? 4.3 : 0.597,
    )
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(0, fan.y, -33.353, 0.025, 4.398, 0.033, dark, mats.steel, 0, 0, a)
  }
  pipe(0, fan.y, -33.422, 0.453, 0.462, dark, H)
  pipe(0, fan.y, -33.166, 0.299, 0.118, orange, H)
  pipe(0, fan.y, -33.103, 0.177, 0.037, zinc, H)
  block(0, -33.573, 4.721, 0.993)

  const vane = new Shape()
  vane.moveTo(-0.17, 0.26)
  vane.quadraticCurveTo(-0.35, 1.241, -0.756, 1.945)
  vane.lineTo(0.259, 2.105)
  vane.quadraticCurveTo(0.113, 1.388, 0.074, 0.267)
  vane.closePath()
  const blades = new InstancedMesh(
    new ShapeGeometry(vane, 6),
    new MeshStandardNodeMaterial({ color: 0x192226, metalness: 0.4, side: DoubleSide }),
    10,
  )
  for (let i = 0; i < 10; i++) blades.setMatrixAt(i, new Matrix4().makeRotationZ(i * Math.PI * 0.2))
  blades.instanceMatrix.needsUpdate = true
  wheel.add(blades)
  updates.push((t) => {
    wheel.rotation.z = -0.533 * t
  })

  for (const s of [-1, 1] as const) {
    const x = s * 5.305
    box(x, 1.755, -33.928, 2.592, 3.511, 0.135, black, mats.satin)
    for (const a of [-1, 1] as const) {
      box(x + a * 0.559, 1.612, -33.821, 1.093, 3.221, 0.102, 0x627384, mats.posts)
      box(x + a * 0.548, 2.124, -33.754, 0.414, 0.421, 0.05, black)
      light(x + a * 0.548, 2.132, -33.722, 0.344, 0.363, 0.029, frost)
      box(x + a * 0.552, 1.062, -33.749, 0.83, 0.088, 0.098, iron)
    }
    panel(x, 3.705, -33.8, 0.913, 0.326, signs.exit)
    panel(x - 0.549, 1.528, -33.745, 0.405, 0.203, signs.seal)
    for (const X of [3.521, 7.126, 9.239, 10.982]) {
      pipe(s * X, 4.434, -33.578, 0.264, 8.784, X < 4 ? petrol : iron)
      for (const y of [0.581, 3.421, 6.545]) pipe(s * X, y, -33.578, 0.292, 0.176, zinc)
      block(s * X, -33.582, 0.571, 0.835)
    }
    const signX = s * 8.013
    panel(signX, 1.638, -0.037, 1.462, 0.423, signs.seal, Math.PI)
    for (let i = 0; i < 3; i++) {
      const xx = s * (5.49 + 0.472 * i)
      box(xx, 1.216, -0.248, 0.457, 2.446, 0.489, 0x8d989d, mats.satin)
      panel(xx, 1.879, -0.496, 0.246, 0.18, signs.tag, Math.PI)
      box(xx, 1.017, -0.519, 0.147, 0.277, 0.103, signal)
      pipe(xx, 3.721, -0.126, 0.033, 2.537, zinc)
    }
    block(s * 5.96, -0.273, 1.475, 0.573)
  }
}
