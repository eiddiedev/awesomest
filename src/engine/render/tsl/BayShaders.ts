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
  modelViewMatrix,
  modelWorldMatrix,
  normalGeometry,
  normalize,
  normalWorld,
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

export type BayPreset = 'default' | 'office' | 'board'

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

export function createSkyMaterial(
  tick: UniformNode<'float'>,
  preset: BayPreset = 'default',
): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false })

  mat.colorNode = Fn(() => {
    const ray = normalize(positionWorld.sub(cameraPosition))
    const alt = max(0.0, ray.y)
    const west = gauss(ray.x.sub(0.36).mul(2.24))
    const zenith = preset === 'office' ? vec3(0.062, 0.159, 0.293) : vec3(0.022, 0.093, 0.197)

    const c = mix(zenith, vec3(0.129, 0.289, 0.542), exp(alt.mul(-6.4))).toVar()
    c.assign(mix(c, vec3(0.473, 0.391, 0.618), exp(alt.mul(-20.0))))
    c.addAssign(vec3(0.142, 0.033, 0.047).mul(gauss(alt.sub(0.042).mul(20.0))))
    c.assign(
      mix(c, mix(vec3(0.774, 0.441, 0.553), vec3(1.21, 0.67, 0.398), west), exp(alt.mul(-31.0))),
    )
    c.addAssign(
      vec3(0.12, 0.036, 0.018)
        .mul(gauss(alt.sub(0.015).mul(67.0)))
        .mul(west),
    )

    const cloudUv = vec2(
      ray.x.mul(5.4).add(tick.mul(0.0008)),
      ray.y.mul(59.0).add(ray.x.mul(0.72)),
    ).toVar()
    cloudUv.y.addAssign(noise2(cloudUv.mul(0.37)).mul(1.2))
    const cloud = fbm2(cloudUv.add(fbm2(cloudUv.mul(0.73)).mul(0.35)))
    const edge = fbm2(cloudUv.add(vec2(0.018, -0.17)))
    c.mulAssign(
      float(1.0).sub(
        smoothstep(0.5, 0.84, cloud)
          .mul(smoothstep(0.009, 0.076, alt))
          .mul(0.243),
      ),
    )
    c.addAssign(
      max(edge.sub(cloud), 0.0)
        .mul(vec3(0.65, 0.345, 0.27))
        .mul(gauss(alt.sub(0.047).mul(13.0))),
    )
    c.addAssign(hash2(screenCoordinate).sub(0.5).mul(0.008))

    if (preset === 'office') {
      const theta = length(ray.sub(normalize(vec3(0.52, 0.209, -1.0))))
      const gold = exp(theta.mul(-2.92))
      c.assign(mix(c, vec3(1.17, 0.751, 0.417), gold.mul(0.95)))
      c.addAssign(
        vec3(1.0, 0.613, 0.311).mul(
          exp(theta.mul(-6.0))
            .mul(0.58)
            .add(exp(theta.mul(-18.0)).mul(0.55))
            .add(
              float(1.0)
                .sub(smoothstep(0.015, 0.018, theta))
                .mul(1.7),
            ),
        ),
      )
      c.addAssign(vec3(0.183, 0.128, 0.092).mul(exp(abs(ray.y).mul(-6.4))))
    } else if (preset === 'board') {
      const sun = normalize(vec3(-1.0, 0.344, -0.492))
      const disc = length(ray.sub(sun))
      const facing = pow(max(dot(ray, sun), 0.0), 3.0)
      const veil = exp(max(alt.sub(0.016), 0.0).mul(-6.1))
      c.assign(mix(c, vec3(0.47, 0.565, 0.705).add(vec3(0.395, 0.175, 0.032).mul(veil)), 0.67))
      c.addAssign(vec3(0.28, 0.174, 0.087).mul(veil))
      c.addAssign(vec3(0.4, 0.209, 0.062).mul(facing).add(facing.mul(cloud).mul(0.14)))
      c.addAssign(vec3(0.58, 0.41, 0.206).mul(exp(disc.mul(-7.3))))
      c.addAssign(vec3(1.62, 1.44, 0.83).mul(float(1.0).sub(smoothstep(0.019, 0.023, disc))))
    }

    return encodeSrgbToLinear(c)
  })()

  return mat
}

export function createOceanMaterial(
  tick: UniformNode<'float'>,
  preset: BayPreset = 'default',
): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()

  mat.colorNode = Fn(() => {
    const d = positionWorld.sub(cameraPosition)
    const slope =
      preset === 'office' ? d.x.div(max(abs(d.z), 0.5)) : d.x.negate().div(d.z.add(0.0001))
    const depth = clamp(d.z.negate().sub(7.0).div(72.0), 0.0, 1.0)
    const oceanUv = preset === 'office' ? positionWorld.xz.mul(0.31) : positionWorld.xz
    const swell = noise2(oceanUv.mul(vec2(0.63, 3.97)).add(vec2(tick.mul(0.13), tick.mul(0.28))))
    const chop = noise2(oceanUv.mul(vec2(2.7, 19.0)).sub(vec2(tick.mul(0.21), tick.mul(0.56))))
    const wave = swell.mul(0.58).add(chop.mul(0.42)).sub(0.5)

    const c = mix(
      vec3(0.016, 0.073, 0.145),
      vec3(0.188, 0.256, 0.378),
      depth.mul(0.82).add(0.04),
    ).toVar()
    c.addAssign(
      vec3(0.11, 0.046, 0.03)
        .mul(gauss(slope.sub(0.43).mul(5.2)))
        .mul(depth),
    )
    c.addAssign(vec3(0.038, 0.084, 0.163).mul(wave))
    const x = slope.add(wave.mul(0.081))
    const pillars = gauss(x.sub(0.314).mul(74.0)).add(gauss(x.sub(0.56).mul(80.0)))
    const row = pow(noise2(vec2(x.mul(218.0), 1.18)), 6.0)
    const reflection = smoothstep(0.23, 0.69, chop.mul(0.66).add(swell.mul(0.34)))
    c.addAssign(
      vec3(1.18, 0.57, 0.174)
        .mul(reflection)
        .mul(row.mul(1.03).add(pillars.mul(0.71)))
        .mul(depth.add(0.34)),
    )
    c.addAssign(
      vec3(0.52, 0.71, 0.92)
        .mul(reflection)
        .mul(pow(noise2(vec2(x.mul(134.0), 7.7)), 10.0)),
    )
    c.addAssign(
      vec3(0.047, 0.115, 0.179)
        .mul(noise2(oceanUv.mul(vec2(0.5, 15.0))))
        .mul(depth),
    )

    if (preset === 'board') {
      const sunCol = exp(abs(normalize(d).z.add(0.413)).mul(-6.0))
      const haze = smoothstep(9.0, 77.0, length(d))
      c.assign(mix(c.mul(0.71), vec3(0.48, 0.48, 0.57), haze.mul(0.38).add(0.21)))
      c.addAssign(vec3(0.39, 0.237, 0.15).mul(sunCol).mul(wave.mul(0.41).add(0.84)))
    }

    return encodeSrgbToLinear(c)
  })()

  return mat
}

export function createHillsMaterial(): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()

  mat.colorNode = Fn(() => {
    const layer = clamp(positionWorld.z.negate().sub(77.0).div(36.0), 0.0, 1.0)
    const c = mix(vec3(0.071, 0.111, 0.198), vec3(0.331, 0.248, 0.388), layer).toVar()
    const t = fbm2(positionWorld.xy.mul(vec2(0.36, 0.72)))
    c.addAssign(vec3(0.035, 0.043, 0.082).mul(t.sub(0.35)))
    c.addAssign(
      vec3(0.245, 0.146, 0.069)
        .mul(gauss(positionWorld.y.add(3.8).mul(0.534)))
        .mul(t.add(0.35)),
    )
    c.addAssign(vec3(0.095, 0.043, 0.039).mul(gauss(positionWorld.x.sub(32.0).mul(0.048))))
    c.addAssign(
      vec3(0.098, 0.049, 0.039)
        .mul(gauss(positionWorld.y.add(1.0).mul(0.49)))
        .mul(t.mul(0.5).add(0.5)),
    )
    return encodeSrgbToLinear(c)
  })()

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
    const depth = length(world.sub(cameraPosition))
    const id = hash2(floor(vDimen.xz.add(vDimen.y).mul(117.0)))
    const glass = step(0.42, id)
    const isFrontBack = abs(vFace.z).greaterThan(0.7)
    const u = isFrontBack.select(vLocal.x, vLocal.z)
    const width = isFrontBack.select(vDimen.x, vDimen.z)

    const grid = vec2(u.mul(id.mul(6.35).add(14.0)), world.y.add(4.0).mul(id.mul(1.55).add(8.55)))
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
    const floorShade = clamp(world.y.add(4.0).div(5.0), 0.0, 1.0)
    const frame = mix(vec3(0.041, 0.063, 0.11), vec3(0.113, 0.167, 0.232), id)
    const c = frame.mul(side.mul(0.51).add(0.49)).toVar()

    const isWall = abs(vFace.y).lessThan(0.7)
    const wallColor = c.toVar()
    const reflectivity = gauss(reflect(view.negate(), axis).y.add(0.11).mul(6.6))
    const tint = mix(vec3(0.02, 0.055, 0.119), vec3(0.044, 0.116, 0.196), id).add(
      vec3(0.14, 0.069, 0.051).mul(reflectivity).mul(max(0.0, axis.x)),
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
    const cool = mix(vec3(0.167, 0.405, 0.721), vec3(0.776, 0.924, 1.0), b)
    const warm = mix(vec3(1.0, 0.431, 0.097), vec3(1.0, 0.896, 0.668), panel)
    const light = mix(cool, warm, step(0.33, lampHue))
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

    const distanceHaze = min(0.56, max(depth.sub(14.0), 0.0).mul(0.009))
    c.assign(mix(c, vec3(0.185, 0.228, 0.338), distanceHaze))
    c.addAssign(vec3(0.086, 0.041, 0.02).mul(gauss(world.y.add(3.7).mul(0.8))))
    c.addAssign(
      vec3(0.029, 0.046, 0.092)
        .mul(gauss(world.y.sub(1.6).mul(0.55)))
        .mul(side),
    )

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
  const vPower = varying(aLens.y, 'vLampPower')

  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  })

  mat.vertexNode = Fn(() => {
    const moving = abs(aLens.z).greaterThan(0.001)
    const movedX = mod(aOrigin.x.add(tick.mul(aLens.z)).add(26.0), 65.0).sub(26.0)
    const p = vec3(moving.select(movedX, aOrigin.x), aOrigin.y, aOrigin.z)
    const worldCenter = modelWorldMatrix.mul(vec4(p, 1.0))
    const viewCenter = cameraViewMatrix.mul(worldCenter).toVar()
    const dist = max(viewCenter.z.negate(), 0.05)
    // Scale quad so emitters remain legible at skyline distances without exploding near camera.
    const size = clamp(aLens.x.mul(1.15).max(dist.mul(0.0045)), 0.04, 3.2)
    viewCenter.xy.addAssign(positionGeometry.xy.mul(size))
    viewCenter.z.addAssign(min(0.045, dist.mul(0.001)))
    return cameraProjectionMatrix.mul(viewCenter)
  })()

  mat.colorNode = vColor
  mat.opacityNode = Fn(() => {
    const d = uv().mul(2.0).sub(1.0)
    const rr = dot(d, d)
    const core = exp(rr.mul(-24.0)).mul(1.35)
    const aura = exp(rr.mul(-4.4)).mul(0.24)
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

// Re-export modelViewMatrix reference so tree-shaker keeps module signature stable if needed.
export { modelViewMatrix }
