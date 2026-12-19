import {
  abs,
  atan,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  cos,
  cross,
  dot,
  exp,
  Fn,
  float,
  floor,
  fract,
  instanceColor,
  Loop,
  length,
  max,
  min,
  mix,
  mod,
  modelViewMatrix,
  modelWorldMatrix,
  normalize,
  normalWorld,
  positionGeometry,
  positionLocal,
  positionWorld,
  pow,
  reflect,
  sign,
  sin,
  smoothstep,
  step,
  texture,
  uniform,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import {
  AdditiveBlending,
  DoubleSide,
  MeshBasicNodeMaterial,
  type Node,
  type Texture,
  type UniformNode,
  Vector3,
} from 'three/webgpu'

export interface TheatreUniforms {
  now: UniformNode<'float'>
  fire: UniformNode<'float'>
  awe: UniformNode<'float'>
  collapse: UniformNode<'float'>
  flash: UniformNode<'float'>
  sweep: UniformNode<'float'>
  burstTime: UniformNode<'float'>
  fit: UniformNode<'float'>
  shutters: UniformNode<'float'>
  wash: UniformNode<'vec3'>
  titleTexture: Texture
}

export function createTheatreUniforms(titleTexture: Texture): TheatreUniforms {
  return {
    now: uniform(0),
    fire: uniform(0),
    awe: uniform(0),
    collapse: uniform(0),
    flash: uniform(0),
    sweep: uniform(0),
    burstTime: uniform(-1),
    fit: uniform(1),
    shutters: uniform(0),
    wash: uniform(new Vector3(0, 0, 0)),
    titleTexture,
  }
}

const hash2 = Fn(([p]: [Node<'vec2'>]) => {
  const q = fract(vec3(p.x, p.y, p.x).mul(vec3(0.1031, 0.103, 0.0973))).toVar()
  q.addAssign(dot(q, vec3(q.y, q.z, q.x).add(33.33)))
  return fract(q.x.add(q.y).mul(q.z))
})

function buildGestureOffset(seatPos: Node<'vec3'>, u: TheatreUniforms): Node<'vec3'> {
  const row = floor(seatPos.z.add(seatPos.x.mul(seatPos.x).mul(0.008)).add(1.6).div(1.044))
  const col = floor(abs(seatPos.x).sub(0.544).div(0.625))
  const phase = col.mul(3.72).add(row.mul(1.64)).add(sign(seatPos.x).mul(1.23))
  const amp = float(0.88).add(cos(phase).mul(0.13))
  const settle = smoothstep(row.mul(0.02), row.mul(0.02).add(0.79), u.collapse)
  const lift = u.awe.mul(float(1.0).sub(settle))
  return vec3(
    sin(phase.add(u.now.mul(0.68)))
      .mul(0.008)
      .add(sin(phase).mul(settle).mul(0.059)),
    sin(phase.add(u.now.mul(1.7)))
      .mul(0.004)
      .add(amp.mul(lift.mul(0.076).sub(settle.mul(0.178)))),
    sin(phase.add(u.now.mul(0.57)))
      .mul(0.013)
      .add(settle.mul(0.109))
      .sub(lift.mul(0.074)),
  )
}

function buildLightField(st: Node<'vec2'>, u: TheatreUniforms): Node<'vec3'> {
  return Fn(() => {
    const q = st.sub(0.5).mul(vec2(2.53, 1.0))
    const t = u.now.mul(0.26)
    const x = q.x
    const y = q.y
    const radial = length(q)
    const f = sin(x.mul(3.5).add(t))
    const blue = vec3(0.018, 0.117, 1.0)
    const violet = vec3(0.46, 0.075, 1.0)
    const frost = vec3(0.06, 0.72, 1.0)

    const col = vec3(0.001, 0.002, 0.012)
      .add(blue.mul(0.009).mul(exp(abs(y).mul(-3.0))))
      .toVar()
    const curve = float(-0.266).add(x.mul(x).mul(0.19)).add(f.mul(0.052))
    const e = y.sub(curve)
    const tint = mix(blue, violet, smoothstep(-0.24, 0.94, x))
    const strength = float(0.6).add(cos(x.mul(3.54).add(t).add(0.6)).mul(0.35))
    col.addAssign(tint.mul(float(0.056).add(strength.mul(0.16))).mul(exp(abs(e).mul(-7.0))))

    Loop(3, ({ i }) => {
      const layer = float(i)
      const wave = curve
        .add(layer.mul(0.076).mul(sin(x.mul(4.7).sub(layer.mul(1.8)).sub(t.mul(0.7)))))
        .add(layer.mul(0.032))
      const h = y.sub(wave)
      const width = float(0.039).add(
        float(0.5)
          .add(cos(x.mul(4.75).add(t).add(layer)).mul(0.5))
          .mul(0.046),
      )
      const k = abs(h).div(width)
      const strokes = pow(
        float(0.5).add(cos(h.mul(338.0).add(layer.mul(1.4)).add(x.mul(16.0))).mul(0.5)),
        10.0,
      )
      const fringe = smoothstep(-0.02, 0.01, h)
      const sheet = mix(tint, frost, layer.mul(0.16).add(sin(x.mul(4.0).sub(layer)).mul(0.17)))
      col.addAssign(sheet.mul(float(0.013).add(strokes.mul(0.128))).mul(exp(k.mul(-1.32))))
      col.addAssign(
        sheet
          .mul(exp(k.mul(-2.45)))
          .mul(float(0.4).sub(layer.mul(0.069)))
          .mul(fringe),
      )
      col.addAssign(
        mix(sheet, vec3(1.0), 0.48)
          .mul(exp(abs(h).mul(-338.0)))
          .mul(float(0.67).sub(layer.mul(0.18))),
      )
    })

    const top = y
      .sub(0.521)
      .add(x.mul(x).mul(0.13))
      .sub(sin(x.mul(2.6).sub(t)).mul(0.06))
    const edge = min(1.0, x.mul(x).mul(0.61).add(0.039))
    col.addAssign(
      mix(violet, blue, smoothstep(-1.0, 1.0, x))
        .mul(edge)
        .mul(
          exp(abs(top).mul(-10.0))
            .mul(0.117)
            .add(exp(abs(top).mul(-69.0)).mul(0.18)),
        ),
    )

    const dust = q.add(vec2(t.mul(0.036), t.mul(-0.016))).mul(vec2(106.0, 102.0))
    const grain = hash2(floor(dust))
    const scatter = vec2(0.2).add(
      vec2(hash2(floor(dust).add(0.21)), hash2(floor(dust).add(0.37))).mul(0.6),
    )
    const particle = pow(grain, 13.0).mul(
      max(0.0, float(1.0).sub(length(fract(dust).sub(scatter)).mul(4.0))),
    )
    col.addAssign(
      particle.mul(float(0.24).add(edge.mul(0.7))).mul(mix(vec3(0.52, 0.66, 1.0), tint, 0.5)),
    )

    // Golden peak burst state when fire > 0.
    const theta = atan(y, x)
    const rays = pow(
      float(0.5).add(sin(theta.mul(149.0).add(sin(theta.mul(79.0)).mul(3.4))).mul(0.5)),
      6.0,
    )
    const core = max(0.0, radial.sub(0.1))
    const spread = float(0.65).add(sin(u.now.mul(1.75).sub(radial.mul(5.0))).mul(0.24))
    const halo = exp(abs(radial.sub(spread)).mul(-8.0))
    const amber = vec3(1.0, 0.36, 0.054)
    const fireCol = mix(col, vec3(col.z, col.y, col.x).mul(vec3(0.88, 0.67, 0.15)), u.fire)
      .add(
        amber.mul(u.fire).mul(
          halo
            .mul(0.44)
            .add(rays.mul(0.17))
            .add(exp(core.mul(-2.0)).mul(0.2)),
        ),
      )
      .add(
        vec3(1.0, 0.72, 0.29)
          .mul(u.fire)
          .mul(pow(grain, 11.0))
          .mul(smoothstep(0.6, 1.0, rays)),
      )

    const finalCol = u.fire.greaterThan(0.0).select(fireCol, col)
    return finalCol.add(u.wash.mul(finalCol.z).mul(float(1.0).sub(u.fire)))
  })()
}

function buildLetters(st: Node<'vec2'>, u: TheatreUniforms): Node<'vec4'> {
  const p = st.sub(0.5).div(vec2(u.fit, 1.0)).add(0.5)
  const inBounds = p.x.greaterThanEqual(0.0).and(p.x.lessThanEqual(1.0))
  const sampled = texture(u.titleTexture, clamp(p, vec2(0.0), vec2(1.0)))
  return inBounds.select(sampled, vec4(0.0))
}

export function createLedWallMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()
  mat.colorNode = Fn(() => {
    const col = buildLightField(uv(), u)
    const ink = buildLetters(uv(), u)
    return mix(col, ink.rgb, ink.a)
  })()
  return mat
}

export function createPhoneScreenMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()
  const aSeat = attribute<'vec3'>('aSeat', 'vec3')

  mat.positionNode = positionLocal.add(buildGestureOffset(aSeat, u))
  mat.colorNode = Fn(() => {
    const st = uv()
    const lens = vec2(st.x, float(0.5).add(st.y.sub(0.56).mul(2.73)))
    const lab = buildLetters(lens, u)
    const inFrame = lens.y.greaterThan(0.0).and(lens.y.lessThan(1.0))
    const capture = vec3(0.016, 0.039, 0.089).add(
      inFrame.select(buildLightField(lens, u).add(lab.rgb.mul(lab.a)), vec3(0.0)),
    )
    const shutterBtn = length(st.sub(vec2(0.5, 0.13)).mul(vec2(1.0, 1.8))).lessThan(0.088)
    return shutterBtn.select(vec3(0.9, 0.94, 1.0), capture)
  })()
  return mat
}

export function createStageFloorMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()
  mat.colorNode = Fn(() => {
    const stagePos = positionWorld.sub(vec3(0.0, -1.7, -16.0))
    const r = reflect(normalize(positionWorld.sub(cameraPosition)), vec3(0.0, 1.0, 0.0))
    const hit = stagePos.add(r.mul(float(-8.0).sub(stagePos.z).div(min(r.z, -0.001))))
    const g = hash2(floor(positionWorld.xz.mul(vec2(170.0, 300.0))))
    const st = hit.xy
      .sub(vec2(0.0, 1.62))
      .div(vec2(15.6, 6.15))
      .add(vec2(0.5, g.sub(0.5).mul(0.022)))
    const mask = smoothstep(-0.16, 0.04, st.y).mul(
      float(1.0).sub(smoothstep(0.471, 0.527, abs(st.x.sub(0.5)))),
    )
    const ink = buildLetters(st, u)
    const offset = vec2(st.x, st.y.mul(1.5).add(0.045))
    const col = vec3(0.003, 0.004, 0.01)
      .add(g.mul(0.00094))
      .add(buildLightField(offset, u).add(ink.rgb.mul(ink.a).mul(0.38)).mul(mask).mul(0.36))
      .add(vec3(0.031, 0.055, 0.125).mul(exp(abs(stagePos.z.add(7.0)).mul(-0.95))))
      .mul(float(0.97).add(step(0.013, fract(positionWorld.x.mul(1.2))).mul(0.03)))
      .toVar()
    const f = abs(positionWorld.x)
    const shine = exp(abs(f.sub(8.76)).mul(-1.32)).add(exp(abs(f.sub(9.7)).mul(-1.66)))
    col.addAssign(
      mix(vec3(0.02, 0.06, 0.27), vec3(0.38, 0.15, 0.03), u.fire)
        .mul(shine)
        .mul(0.55),
    )
    col.addAssign(vec3(0.077, 0.029, 0.008).mul(exp(abs(f.sub(9.156)).mul(-7.0))))
    col.mulAssign(float(0.53).add(smoothstep(0.0, 4.8, stagePos.z.negate().sub(2.8)).mul(0.47)))
    return col
  })()
  return mat
}

export function createAudienceMaterial(u: TheatreUniforms, fabric = false): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial()
  const aSeat = attribute<'vec3'>('aSeat', 'vec3')

  mat.positionNode = positionLocal.add(buildGestureOffset(aSeat, u))

  mat.colorNode = Fn(() => {
    const n = normalize(normalWorld)
    const world = positionWorld.sub(modelWorldMatrix.mul(vec4(0.0, 0.0, 0.0, 1.0)).xyz)
    const v = normalize(cameraPosition.sub(positionWorld))
    const screenDir = normalize(
      vec3(world.x.negate(), float(5.2).sub(world.y), float(-8.0).sub(world.z)),
    )
    const edge = pow(float(1.0).sub(max(0.0, dot(v, n))), 2.3)
    const k = max(0.0, dot(screenDir, n))
    const up = max(0.0, n.y)
    const side = pow(abs(n.x), 3.0)
    const light = float(0.93).add(sin(u.now.mul(1.21)).mul(0.07))
    const key = mix(vec3(0.247, 0.413, 1.0), vec3(1.0, 0.45, 0.1), u.fire).mul(light)
    const albedo = instanceColor

    const c = albedo
      .mul(
        vec3(0.067, 0.076, 0.105)
          .add(key.mul(k.mul(0.69).add(up.mul(0.27))))
          .add(vec3(0.22, 0.15, 0.096).mul(side)),
      )
      .add(
        key.mul(
          edge
            .mul(float(0.066).add(k.mul(0.14)))
            .mul(smoothstep(-0.54, 0.37, n.y))
            .add(up.mul(up).mul(0.009)),
        ),
      )
      .add(vec3(0.67, 0.39, 0.24).mul(side).mul(edge).mul(0.031))
      .mul(float(0.74).add(up.mul(0.26)))
      .add(vec3(0.026, 0.044, 0.126).mul(clamp(float(7.0).sub(world.z).mul(0.009), 0.0, 0.18)))

    return fabric ? c.mul(0.65) : c
  })()

  return mat
}

export function createStageBeamsMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
  const aSource = attribute<'vec3'>('aSource', 'vec3')
  const aTarget = attribute<'vec3'>('aTarget', 'vec3')
  const aMeta = attribute<'vec2'>('aMeta', 'vec2')
  const vWeight = varying(float(0.0), 'vBeamWeight')

  mat.vertexNode = Fn(() => {
    const phase = aMeta.y
    const s = positionGeometry.y
    const shape = sin(u.now.mul(1.38).add(phase.mul(0.63)))
    const aim = vec3(
      aTarget.x.add(sign(aTarget.x).mul(u.sweep).mul(shape.mul(2.8).sub(2.0))),
      aTarget.y,
      aTarget.z.add(u.sweep.mul(1.05).mul(cos(u.now.mul(1.22).add(phase.mul(0.78))))),
    )
    const p0 = mix(aSource, aim, s)
    const rootPos = modelWorldMatrix.mul(vec4(0.0, 0.0, 0.0, 1.0)).xyz
    const sideDir = normalize(cross(aim.sub(aSource), cameraPosition.sub(rootPos).sub(p0)))
    const p = p0.add(
      sideDir
        .mul(positionGeometry.x)
        .mul(aMeta.x)
        .mul(float(0.063).add(s.mul(0.937))),
    )
    vWeight.assign(phase.greaterThan(14.0).select(float(0.18), float(0.72).add(shape.mul(0.28))))
    return cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(p, 1.0)))
  })()

  mat.colorNode = Fn(() => {
    const tint = instanceColor
    return mix(tint.add(u.wash.mul(tint.z)), vec3(1.0, 0.51, 0.16), u.fire)
  })()

  mat.opacityNode = Fn(() => {
    const st = uv()
    const d = abs(st.x.sub(0.5)).mul(2.0)
    const cone = pow(float(1.0).sub(st.y), 1.34).mul(float(1.0).sub(smoothstep(0.08, 1.0, d)))
    return float(0.12)
      .add(u.sweep.mul(0.33))
      .add(u.flash.mul(0.31))
      .mul(vWeight)
      .mul(cone)
      .mul(float(0.63).add(exp(d.mul(d).mul(-13.0))))
  })()

  return mat
}

export function createCameraFlashesMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const aLoc = attribute<'vec3'>('aLoc', 'vec3')
  const vPower = varying(float(0.0), 'vFlashPower')

  mat.vertexNode = Fn(() => {
    const phase = aLoc.x.mul(26.61).add(aLoc.z.mul(49.17))
    const period = float(3.4).add(float(0.5).add(cos(phase).mul(0.5)).mul(2.7))
    const elapsed = mod(u.now.add(phase), period)
    vPower.assign(exp(elapsed.mul(-21.0)).mul(u.shutters))
    const viewPos = cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(aLoc, 1.0))).toVar()
    viewPos.xy.addAssign(positionGeometry.xy.mul(vec2(1.52, 0.69)))
    return cameraProjectionMatrix.mul(viewPos)
  })()

  mat.colorNode = vec3(0.71, 0.88, 1.0)
  mat.opacityNode = Fn(() => {
    const p = uv().mul(2.0).sub(1.0)
    const r = length(p.mul(vec2(2.23, 1.0)))
    const spark = exp(r.mul(-13.0))
      .mul(2.0)
      .add(exp(r.mul(-4.0)).mul(0.31))
      .add(
        exp(abs(p.y).mul(-47.0))
          .mul(max(0.0, float(1.0).sub(abs(p.x))))
          .mul(0.42),
      )
    return vPower.mul(spark)
  })()

  return mat
}

export function createSparkFountainMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  })
  const aStart = attribute<'vec4'>('aStart', 'vec4')
  const aVelocity = attribute<'vec4'>('aVelocity', 'vec4')
  const vAlpha = varying(float(0.0), 'vSparkAlpha')
  const vColor = varying(vec3(1.0), 'vSparkColor')

  mat.vertexNode = Fn(() => {
    const t = u.burstTime.sub(aStart.w)
    const pos = aStart.xyz
      .add(aVelocity.xyz.mul(t))
      .sub(vec3(0.0, t.mul(t).mul(5.8), 0.0))
      .toVar()
    const dir = aVelocity.xyz.sub(vec3(0.0, t.mul(11.6), 0.0))
    const r = aVelocity.w
    const across = normalize(cross(dir, vec3(0.0, 0.0, 1.0)))
    pos.addAssign(
      dir
        .mul(positionGeometry.y)
        .mul(float(0.01).add(r.mul(0.012)))
        .add(across.mul(positionGeometry.x).mul(float(0.012).add(r.mul(0.022)))),
    )
    vAlpha.assign(
      step(0.0, t)
        .mul(float(1.0).sub(smoothstep(0.61, 1.02, t.div(float(0.75).add(r.mul(0.87))))))
        .mul(step(1.06, pos.y)),
    )
    vColor.assign(mix(vec3(1.0, 0.34, 0.024), vec3(1.0, 1.0, 0.59), r))
    return cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(pos, 1.0)))
  })()

  mat.colorNode = vColor
  mat.opacityNode = vAlpha
  return mat
}

export function createImpactWaveMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  })
  const vRadial = varying(positionGeometry.xy, 'vImpactRadial')

  mat.positionNode = vec3(
    positionLocal.x,
    positionLocal.y,
    positionLocal.z.add(u.burstTime.mul(3.3)),
  )

  mat.colorNode = Fn(() => {
    const x = length(vRadial)
    const t = max(0.0, u.burstTime)
    const radius = float(18.1).mul(float(1.0).sub(exp(t.mul(-2.23))))
    const d = abs(x.sub(radius))
    const flare = exp(x.mul(-0.208).sub(t.mul(7.1)))
    const ring = exp(d.mul(-1.95))
      .mul(0.7)
      .add(exp(d.mul(-15.0)).mul(1.9))
      .add(exp(abs(x.sub(radius.mul(0.84))).mul(-6.0)).mul(0.47))
    return mix(
      vec3(1.0, 0.41, 0.067),
      vec3(1.0, 0.95, 0.8),
      min(1.0, ring.mul(0.61).add(flare.mul(5.0))),
    )
  })()

  mat.opacityNode = Fn(() => {
    const x = length(vRadial)
    const t = max(0.0, u.burstTime)
    const theta = atan(vRadial.y, vRadial.x)
    const streaks = pow(
      float(0.5).add(cos(theta.mul(176.0).add(sin(theta.mul(81.0)).mul(4.2))).mul(0.5)),
      6.0,
    )
    const radius = float(18.1).mul(float(1.0).sub(exp(t.mul(-2.23))))
    const d = abs(x.sub(radius))
    const flare = exp(x.mul(-0.208).sub(t.mul(7.1)))
    const ring = exp(d.mul(-1.95))
      .mul(0.7)
      .add(exp(d.mul(-15.0)).mul(1.9))
      .add(exp(abs(x.sub(radius.mul(0.84))).mul(-6.0)).mul(0.47))
    const rays = streaks.mul(smoothstep(1.7, 3.4, x)).mul(exp(d.mul(-0.21)))
    return flare.mul(2.1).add(
      ring
        .mul(0.89)
        .add(rays.mul(0.31))
        .mul(float(1.0).sub(smoothstep(0.21, 0.99, t))),
    )
  })()

  return mat
}

export function createConfettiMaterial(u: TheatreUniforms): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    side: DoubleSide,
    depthWrite: false,
  })
  const aBegin = attribute<'vec4'>('aBegin', 'vec4')
  const aRandoms = attribute<'vec4'>('aRandoms', 'vec4')
  const vTint = varying(vec3(1.0), 'vFoilTint')
  const vAlpha = varying(float(0.0), 'vFoilAlpha')

  mat.vertexNode = Fn(() => {
    const t = u.burstTime.sub(aBegin.w)
    const phase = aRandoms.y.mul(62.8)
    const p = aBegin.xyz.toVar()
    p.y.subAssign(
      max(0.0, t.sub(float(0.18).mul(float(1.0).sub(exp(t.mul(-5.55)))))).mul(
        float(1.7).add(aRandoms.z.mul(1.1)),
      ),
    )
    p.x.addAssign(
      sin(phase.add(t.mul(3.7)))
        .mul(0.42)
        .sub(
          sign(p.x)
            .mul(float(0.08).add(aRandoms.w.mul(0.62)))
            .mul(t),
        ),
    )
    p.z.addAssign(
      cos(phase.add(t.mul(1.87)))
        .mul(0.27)
        .add(t.mul(0.31)),
    )
    const spin = phase.add(t.mul(float(3.6).add(aRandoms.w.mul(7.0))))
    const axis = vec2(cos(spin), sin(spin))
    const r = float(0.026).add(aRandoms.x.mul(0.082))
    p.xy.addAssign(
      axis
        .mul(positionGeometry.x)
        .mul(r)
        .add(
          vec2(axis.y.negate(), axis.x)
            .mul(positionGeometry.y)
            .mul(r)
            .mul(0.46)
            .mul(cos(spin.mul(1.7))),
        ),
    )
    const warm = mix(vec3(0.45, 0.16, 0.008), vec3(1.0, 0.71, 0.24), aRandoms.y)
    vTint.assign(mix(warm, vec3(0.97, 0.91, 0.81), pow(abs(cos(spin.mul(1.3))), 6.0)))
    vAlpha.assign(
      step(0.0, t)
        .mul(smoothstep(1.0, 2.0, p.y))
        .mul(float(1.0).sub(smoothstep(3.04, 3.88, u.burstTime))),
    )
    return cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(p, 1.0)))
  })()

  mat.colorNode = vTint
  mat.opacityNode = vAlpha
  return mat
}
