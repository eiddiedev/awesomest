import {
  abs,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  dot,
  exp,
  Fn,
  float,
  floor,
  fract,
  fwidth,
  length,
  max,
  min,
  mix,
  mod,
  modelWorldMatrix,
  normalGeometry,
  normalize,
  normalWorld,
  output,
  positionGeometry,
  positionWorld,
  pow,
  reflect,
  screenCoordinate,
  smoothstep,
  step,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import {
  AdditiveBlending,
  BackSide,
  Color,
  type ColorRepresentation,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicNodeMaterial,
  type Node,
  Object3D,
  PlaneGeometry,
  type UniformNode,
} from 'three/webgpu'

const hash2 = Fn(([p]: [Node<'vec2'>]) => {
  const p3 = fract(vec3(p.x, p.y, p.x).mul(0.1031)).toVar()
  p3.addAssign(dot(p3, vec3(p3.y, p3.z, p3.x).add(33.33)))
  return fract(p3.x.add(p3.y).mul(p3.z))
})

const noise2 = Fn(([p]: [Node<'vec2'>]) => {
  const i = floor(p)
  const f0 = fract(p)
  const f = f0.mul(f0).mul(float(3.0).sub(f0.mul(2.0)))
  return mix(
    mix(hash2(i), hash2(i.add(vec2(1.0, 0.0))), f.x),
    mix(hash2(i.add(vec2(0.0, 1.0))), hash2(i.add(vec2(1.0, 1.0))), f.x),
    f.y,
  )
})

const fbm2 = Fn(([p]: [Node<'vec2'>]) => {
  return noise2(p)
    .mul(0.54)
    .add(noise2(p.mul(2.11)).mul(0.247))
    .add(noise2(p.mul(4.53)).mul(0.136))
    .add(noise2(p.mul(9.2)).mul(0.077))
})

const gauss = Fn(([x]: [Node<'float'>]) => exp(x.mul(x).negate()))

const encodeSrgbToLinear = Fn(([c]: [Node<'vec3'>]) =>
  pow(max(c.add(0.055), vec3(0.0)).div(1.055), vec3(2.4)),
)

// All exterior geometry uses the same scale, including the bridge and the shoreline.
export const BAY_SCALE = 3.8

const horizon = Fn(([ray]: [Node<'vec3'>]) => {
  const rose = gauss(ray.x.sub(0.4).mul(3.6)).add(gauss(ray.x.add(0.84).mul(5.0)).mul(0.7))
  return mix(vec3(0.084, 0.266, 0.37), vec3(0.35, 0.166, 0.32), rose)
})

export function createSkyMaterial(tick: UniformNode<'float'>): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false })
  mat.colorNode = Fn(() => {
    const ray = normalize(positionWorld.sub(cameraPosition))
    const alt = max(0, ray.y)
    const p = ray.xz
      .div(alt.add(0.14))
      .mul(1.6)
      .add(vec2(tick.mul(0.021), 0))
    const cloud = fbm2(p.add(fbm2(p.mul(0.54)).mul(2.5)))
    const cover = smoothstep(0.24, 0.75, cloud)
    const overhead = mix(vec3(0.011, 0.024, 0.064), vec3(0.046, 0.103, 0.155), cover)
    const mist = exp(alt.mul(cover.mul(3.5).sub(6.8)))
    return mix(overhead, horizon(ray), mist).add(hash2(screenCoordinate).sub(0.5).mul(0.002))
  })()
  return mat
}

// Apply after instance colour so that the roofs, lamps' supports and walls can
// disappear into the same moving fog without affecting the room or its lighting.
export function inBayFog(
  mat: MeshBasicNodeMaterial,
  tick: UniformNode<'float'>,
  gain = 1,
): MeshBasicNodeMaterial {
  mat.outputNode = Fn(() => {
    const delta = positionWorld.sub(cameraPosition)
    const dist = length(delta).div(BAY_SCALE)
    const ray = normalize(delta)
    const p = positionWorld.div(BAY_SCALE)
    const bank = noise2(p.xz.mul(0.14).add(vec2(tick.mul(0.041), p.y.mul(0.38))))
    const low = float(1).sub(smoothstep(-4.2, -0.1, p.y.add(bank.mul(2))))
    const high = smoothstep(4, 9, p.y.add(bank.mul(2)))
    const density = float(0.022).add(bank.mul(0.029)).add(low.mul(0.042)).add(high.mul(0.07))
    const visibility = exp(max(0, dist.sub(5)).mul(density).negate())
    const tint = horizon(ray).mul(float(1).sub(high.mul(0.56)))
    const fog = tint.mul(mix(0.24, 1, smoothstep(4, 49, dist))).mul(bank.mul(0.55).add(0.725))
    return vec4(mix(fog, output.rgb.mul(gain), visibility), output.a)
  })()
  return mat
}

export function createOceanMaterial(tick: UniformNode<'float'>): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()
  mat.colorNode = Fn(() => {
    const p = positionWorld.xz.div(BAY_SCALE)
    const wave = noise2(p.mul(vec2(2, 18)).add(tick.mul(0.53)))
    const ray = positionWorld.sub(cameraPosition)
    const x = ray.x
      .div(max(1, abs(ray.z)))
      .mul(29)
      .add(wave.sub(0.5).mul(1.7))
    const lights = pow(noise2(vec2(x.mul(2.4), 3.2)), 4)
    const reflection = lights
      .mul(2.5)
      .add(gauss(x.sub(11).mul(1.3)))
      .mul(smoothstep(0.32, 0.74, wave))
    const light = mix(vec3(0.09, 0.68, 0.9), vec3(0.97, 0.08, 0.34), noise2(vec2(x, 0)))
    return vec3(0.012, 0.034, 0.059).add(light.mul(reflection))
  })()
  return inBayFog(mat, tick, 1.35)
}

// The wet surface is fixed to each pane. Rain outside has a separate depth
// offset, so moving past the window changes its position against the droplets.
export function createRainGlass(tick: UniformNode<'float'>): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false })
  const pane = vec2(positionWorld.x.add(positionWorld.z), positionWorld.y)
  const rain = Fn(([p]: [Node<'vec2'>]) => {
    const cell = floor(p)
    const id = hash2(cell)
    const offset = fract(p).sub(vec2(id.mul(0.86).add(0.07), fract(id.mul(71)).mul(0.46).add(0.27)))
    const width = max(0.019, fwidth(p.x).mul(0.58))
    return gauss(offset.x.div(width))
      .mul(gauss(offset.y.mul(5)))
      .mul(min(1, float(0.026).div(width)))
      .mul(smoothstep(0.12, 0.9, fract(id.mul(17))))
  })
  const wet = Fn(() => {
    const view = normalize(positionWorld.sub(cameraPosition))
    const behind = pane.add(vec2(view.x.add(view.z), view.y).mul(1.7))
    const wind = behind.x.add(behind.y.mul(0.13))
    const streaks = rain(vec2(wind.mul(8), behind.y.mul(1.9).add(tick.mul(10)))).add(
      rain(vec2(wind.mul(13), behind.y.mul(3.7).add(tick.mul(14)))).mul(0.54),
    )
    const grid = pane.mul(vec2(18, 7))
    const lane = hash2(vec2(floor(grid.x), 3.2))
    const speed = smoothstep(0.68, 1, lane).mul(1.45)
    const drift = grid.add(vec2(0, tick.mul(speed).add(lane)))
    const id = hash2(floor(drift))
    const offsetY = fract(id.mul(37.5)).mul(0.57).add(0.15)
    const d = fract(drift).sub(vec2(id.mul(0.72).add(0.14), offsetY))
    const size = fract(id.mul(13.74)).mul(0.086).add(0.033)
    const shape = vec2(d.x, d.y.mul(2.57).div(speed.add(1)))
    const r = length(shape)
    const aa = max(0.012, fwidth(grid.x).mul(0.55))
    const bead = float(1).sub(smoothstep(size, aa.add(size), r))
    const glint = gauss(length(shape.add(vec2(0.024, 0.045))).div(aa.add(0.045)))
    const trail = gauss(d.x.div(aa.add(0.023)))
      .mul(smoothstep(0, 0.13, d.y))
      .mul(float(1).sub(smoothstep(0.15, 0.28, d.y)))
      .mul(speed)
    const fade = smoothstep(0.15, 0.9, fract(id.mul(8.1))).mul(min(1, float(0.046).div(aa)))
    const tint = mix(vec3(0.01, 0.025, 0.052), vec3(0.57, 0.9, 1), glint)
    const alpha = bead.mul(0.55).add(trail.mul(0.14)).mul(fade)
    const drops = streaks.mul(0.23)
    const color = tint.mul(alpha).add(vec3(0.46, 0.76, 0.95).mul(drops))
    return vec4(color.div(max(0.001, alpha.add(drops))), alpha.add(drops))
  })()
  mat.colorNode = wet.rgb
  mat.opacityNode = wet.a
  return mat
}

export function createGlazingMaterial(options: { instanced: boolean }): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()
  const vDimen = options.instanced
    ? varying(attribute<'vec3'>('aDimen', 'vec3'), 'vBayDimen')
    : vec3(1.0, 1.0, 1.0)
  const vLocal = varying(positionGeometry.mul(vDimen), 'vBayLocal')
  const vFace = varying(normalGeometry, 'vBayFace')

  mat.colorNode = Fn(() => {
    const world = positionWorld
    const axis = normalize(normalWorld)
    const altitude = world.y.div(BAY_SCALE)
    const id = hash2(floor(vDimen.xz.add(vDimen.y).mul(117.0)))
    const glass = step(0.42, id)
    const isFrontBack = abs(vFace.z).greaterThan(0.7)
    const u = isFrontBack.select(vLocal.x, vLocal.z)
    const width = isFrontBack.select(vDimen.x, vDimen.z)

    const grid = vec2(u.mul(id.mul(6.35).add(14.0)), altitude.add(4.0).mul(id.mul(1.55).add(8.55)))
    const cell = floor(grid)
    const f = fract(grid)
    const aa = min(vec2(0.25), fwidth(grid).mul(0.42))
    const suite = hash2(floor(cell.mul(vec2(0.147, 1.0))).add(id.mul(19.0)))
    const b = hash2(cell.add(id.mul(7.0)))
    const floorId = hash2(vec2(cell.y, id))
    const panel = hash2(vec2(cell.x, id))

    const border = mix(vec2(0.074, 0.146), vec2(0.128, 0.214), float(1.0).sub(glass))
    const coverage = vec2(1.0).sub(
      smoothstep(vec2(0.5).sub(border).sub(aa), vec2(0.5).sub(border).add(aa), abs(f.sub(0.5))),
    )
    const openGlass = coverage.x.mul(coverage.y)
    const view = normalize(cameraPosition.sub(world))
    const side = clamp(axis.x.mul(0.56).add(axis.z.mul(0.28)).add(0.26), 0.0, 1.0)
    const edge = smoothstep(0.018, 0.09, width.mul(0.5).sub(abs(u)))
    const floorShade = clamp(altitude.add(4.0).div(5.0), 0.0, 1.0)
    const frame = mix(vec3(0.041, 0.063, 0.11), vec3(0.113, 0.167, 0.232), id)
    const c = frame.mul(side.mul(0.51).add(0.49)).toVar()

    const isWall = abs(vFace.y).lessThan(0.7)
    const wallColor = c.toVar()
    const reflectivity = gauss(reflect(view.negate(), axis).y.add(0.11).mul(6.6))
    const tint = mix(vec3(0.02, 0.055, 0.119), vec3(0.044, 0.116, 0.196), id).add(
      vec3(0.04, 0.19, 0.26).mul(reflectivity).mul(max(0.0, axis.x)),
    )
    wallColor.assign(
      mix(
        wallColor,
        tint.mul(float(0.39).add(floorId.mul(0.35)).add(panel.mul(0.42)).add(suite.mul(0.23))),
        openGlass,
      ),
    )
    const tenancy = suite.mul(0.455).add(floorId.mul(0.325)).add(b.mul(0.22))
    const lit = smoothstep(id.mul(0.1).add(0.51), id.mul(0.08).add(0.62), tenancy)
    const lampHue = hash2(floor(cell.mul(vec2(0.184, 0.31))).add(id.mul(15.0)))
    const cool = mix(vec3(0.047, 0.46, 0.74), vec3(0.64, 1.12, 1.28), b)
    const warm = mix(vec3(1.0, 0.431, 0.097), vec3(1.0, 0.896, 0.668), panel)
    const light = mix(cool, warm, step(0.72, lampHue))
    const blind = mix(0.66, 1.0, smoothstep(0.21, 0.72, f.y)).mul(
      float(0.52).add(smoothstep(0.02, 0.1, panel).mul(0.48)),
    )
    wallColor.addAssign(
      openGlass.mul(light).mul(lit).mul(b.mul(0.89).add(0.22)).mul(blind).mul(edge),
    )
    wallColor.addAssign(light.mul(lit.mul(0.048).add(0.036)).mul(lit))
    wallColor.addAssign(
      vec3(0.073, 0.12, 0.17)
        .mul(smoothstep(0.975, 1.0, f.y))
        .mul(glass),
    )
    const invEdge = float(1.0).sub(edge)
    wallColor.addAssign(
      vec3(0.11, 0.165, 0.24).mul(invEdge).mul(invEdge).mul(glass.mul(0.5).add(0.38)),
    )
    wallColor.mulAssign(floorShade.mul(0.3).add(0.7))

    c.assign(isWall.select(wallColor, c.add(vec3(0.043, 0.061, 0.086))))

    return encodeSrgbToLinear(c)
  })()

  return mat
}

export interface LampSpec {
  x: number
  y: number
  z: number
  color: ColorRepresentation
  diameter?: number
  power?: number
  speed?: number
}

/**
 * Instanced billboard light emitters (beacons & moving bridge traffic).
 * Uses instanced quads rather than GL_POINTS so emitter diameters work identically
 * under WebGPU (where point primitives are fixed at 1px) and WebGL 2.
 */
export function createLightFieldMesh(lamps: LampSpec[], tick: UniformNode<'float'>): InstancedMesh {
  const count = lamps.length
  const geo = new PlaneGeometry(1, 1)
  const origins = new Float32Array(count * 3)
  const tints = new Float32Array(count * 3)
  const lensData = new Float32Array(count * 3)
  const color = new Color()

  for (let i = 0; i < count; i++) {
    const spec = lamps[i]!
    origins[i * 3] = spec.x
    origins[i * 3 + 1] = spec.y
    origins[i * 3 + 2] = spec.z
    color.set(spec.color)
    tints[i * 3] = color.r
    tints[i * 3 + 1] = color.g
    tints[i * 3 + 2] = color.b
    lensData[i * 3] = spec.diameter ?? 0.16
    lensData[i * 3 + 1] = spec.power ?? 1
    lensData[i * 3 + 2] = spec.speed ?? 0
  }

  geo.setAttribute('aOrigin', new InstancedBufferAttribute(origins, 3))
  geo.setAttribute('aTint', new InstancedBufferAttribute(tints, 3))
  geo.setAttribute('aLens', new InstancedBufferAttribute(lensData, 3))

  const aOrigin = attribute<'vec3'>('aOrigin', 'vec3')
  const aTint = attribute<'vec3'>('aTint', 'vec3')
  const aLens = attribute<'vec3'>('aLens', 'vec3')

  const vColor = varying(aTint, 'vLampColor')
  const vPower = varying(
    aLens.y.mul(
      exp(length(cameraPosition.sub(modelWorldMatrix.mul(vec4(aOrigin, 1)).xyz)).mul(-0.006)),
    ),
    'vLampPower',
  )

  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  })

  mat.vertexNode = Fn(() => {
    const moving = abs(aLens.z).greaterThan(0.001)
    const movedX = mod(aOrigin.x.add(tick.mul(aLens.z)).add(30.5), 61.0).sub(30.5)
    const p = vec3(moving.select(movedX, aOrigin.x), aOrigin.y, aOrigin.z)
    const worldCenter = modelWorldMatrix.mul(vec4(p, 1.0))
    const viewCenter = cameraViewMatrix.mul(worldCenter).toVar()
    const dist = max(viewCenter.z.negate(), 0.05)
    // Scale quad so emitters remain legible at skyline distances without exploding near camera.
    const size = clamp(aLens.x.mul(2.25).max(dist.mul(0.0045)), 0.04, 3.2)
    viewCenter.xy.addAssign(positionGeometry.xy.mul(size))
    viewCenter.z.addAssign(min(0.045, dist.mul(0.001)))
    return cameraProjectionMatrix.mul(viewCenter)
  })()

  mat.colorNode = vColor
  mat.opacityNode = Fn(() => {
    const d = uv().mul(2.0).sub(1.0)
    const rr = dot(d, d)
    const core = exp(rr.mul(-24.0)).mul(1.35)
    const aura = exp(rr.mul(-4.4)).mul(0.33)
    return clamp(core.add(aura).mul(vPower), 0.0, 1.0)
  })()

  const mesh = new InstancedMesh(geo, mat, count)
  const identity = new Object3D()
  identity.updateMatrix()
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, identity.matrix)
  }
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return mesh
}
