import {
  abs,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  cos,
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
  normalize,
  normalLocal,
  positionGeometry,
  positionLocal,
  positionWorld,
  pow,
  reflect,
  sin,
  smoothstep,
  step,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
  vertexColor,
} from 'three/tsl'
import {
  AdditiveBlending,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  Object3D,
  PlaneGeometry,
  type Texture,
  type UniformNode,
} from 'three/webgpu'

/**
 * B3 server rack face material with per-instance phase-shifted blinking LEDs in TSL.
 */
export function createRackMaterial(
  rackTexture: Texture,
  timeUniform: UniformNode<'float'>,
): MeshStandardNodeMaterial {
  const mat = new MeshStandardNodeMaterial({
    map: rackTexture,
    metalness: 0.32,
    roughness: 0.37,
  })

  mat.emissiveNode = Fn(() => {
    const led = texture(rackTexture, uv()).rgb
    const g = max(max(led.r, led.g), led.b)
    const phase = dot(positionWorld.xz, vec2(3.585, 7.954))
    const blink = sin(
      phase
        .add(floor(uv().y.mul(64.0)).mul(12.71))
        .add(floor(uv().x.mul(11.0)).mul(16.54))
        .add(floor(timeUniform.mul(5.0)).mul(0.99)),
    )
    return led.mul(
      float(0.037).add(smoothstep(0.096, 0.69, g).mul(float(1.91).add(blink.mul(1.39)))),
    )
  })()

  return mat
}

/**
 * Animated liquid cooling pipe fluid with rising micro-bubbles & specular streaks.
 */
export function createCoolingFluidMaterial(
  timeUniform: UniformNode<'float'>,
): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({ color: 0xffffff })

  mat.colorNode = Fn(() => {
    const st = uv()
    const u = st.x.mul(29.0)
    const h = fract(sin(floor(u).mul(71.0)).mul(864.0))
    const b = fract(
      st.y
        .mul(6.0)
        .sub(timeUniform.mul(h.mul(0.27).add(0.21)))
        .add(h),
    )
    const bubble = float(1.0).sub(
      smoothstep(0.16, 0.48, length(vec2(fract(u).sub(0.5), b.sub(0.5).mul(19.0)))),
    )
    const streak = abs(sin(st.x.mul(6.283185)))
    const base = vec3(1.0).mul(
      float(0.12).add(streak.mul(streak).mul(0.99)).add(step(0.71, h).mul(bubble).mul(0.93)),
    )
    return base.add(vec3(0.5, 0.7, 0.86).mul(pow(streak, 11.0)))
  })()

  return mat
}

/**
 * B3 raised service floor tiles with world-space UV mapping, safety caution stripes,
 * bay ambient occlusion, analytical ceiling light reflections and slatted light shafts.
 */
export function createDatacenterFloorMaterial(tileMap: Texture): MeshStandardNodeMaterial {
  const mat = new MeshStandardNodeMaterial({
    metalness: 0.51,
    roughness: 0.284,
    bumpMap: tileMap,
    bumpScale: 0.0027,
  })

  const worldTileUv = positionWorld.xz.div(2.4)

  mat.colorNode = Fn(() => {
    const dcPos = positionWorld
    const sampled = texture(tileMap, worldTileUv).rgb
    const noiseF = sampled.g
    const x = abs(dcPos.x)
    const z = dcPos.z.negate()
    const bayDist = abs(mod(z.sub(2.48), 10.4).sub(5.2))
    const side = min(abs(x.sub(2.956)), abs(x.sub(6.926)))
    const occ = smoothstep(-0.08, 0.88, max(bayDist.sub(3.4), side.sub(0.6)))
    const aisleEdge = dcPos.y.greaterThan(0.43).select(float(1.285), float(1.974))
    const stripe = min(min(abs(x.sub(aisleEdge)), abs(x.sub(5.94))), abs(bayDist.sub(3.8)))
    const caution = float(1.0).sub(smoothstep(0.022, fwidth(stripe).add(0.029), stripe))
    const withLine = mix(
      sampled,
      vec3(0.95, 0.446, 0.066),
      caution.mul(smoothstep(0.056, 0.171, noiseF)),
    )
    return withLine.mul(mix(0.162, 0.796, occ))
  })()

  mat.emissiveNode = Fn(() => {
    const dcPos = positionWorld
    const noiseF = texture(tileMap, worldTileUv).g
    const x = abs(dcPos.x)
    const z = dcPos.z.negate()
    const bayDist = abs(mod(z.sub(2.48), 10.4).sub(5.2))
    const side = min(abs(x.sub(2.956)), abs(x.sub(6.926)))
    const occ = smoothstep(-0.08, 0.88, max(bayDist.sub(3.4), side.sub(0.6)))

    const dir = reflect(normalize(dcPos.sub(cameraPosition)), vec3(0.0, 1.0, 0.0))
    const proj = dcPos.xz
      .add(dir.xz.div(max(0.08, dir.y)).mul(float(3.33).sub(dcPos.y)))
      .add(noiseF.sub(0.18).mul(1.684))
    const lx = abs(proj.x)
    const slots = abs(mod(proj.y.negate().sub(2.48), 10.4).sub(5.2))
    const activeBars = float(1.0)
      .sub(smoothstep(2.94, 4.0, slots))
      .mul(step(-32.0, proj.y))
      .mul(step(proj.y, -4.0))

    const reflected = vec3(0.33, 0.683, 1.0)
      .mul(0.41)
      .mul(exp(abs(lx.sub(2.437)).mul(-3.41)))
      .mul(activeBars)
      .add(
        vec3(1.0, 0.332, 0.057)
          .mul(0.387)
          .mul(exp(abs(lx.sub(8.52)).mul(-2.83)))
          .mul(activeBars),
      )
      .add(
        vec3(0.051, 0.139, 0.256)
          .mul(exp(abs(x.sub(2.363)).mul(-2.26)))
          .mul(float(1.0).sub(smoothstep(2.922, 3.789, bayDist))),
      )
      .add(
        vec3(0.84, 0.175, 0.033).mul(
          exp(
            abs(proj.x)
              .mul(-0.592)
              .sub(abs(proj.y.add(33.35)).mul(0.404)),
          ),
        ),
      )

    const slatCoord = z.add(dcPos.x.mul(0.473))
    const distanceToLamp = abs(mod(slatCoord.sub(0.397), 10.4).sub(5.2))
    const slats = smoothstep(0.05, 0.28, abs(fract(slatCoord.mul(1.673)).sub(0.5)))
    const shaft = float(0.27)
      .add(slats.mul(0.73))
      .mul(exp(distanceToLamp.mul(distanceToLamp).mul(-2.54)))

    const floorShaft = vec3(0.56, 0.218, 0.042)
      .mul(shaft)
      .mul(exp(abs(dcPos.x.sub(1.72)).mul(-0.92)))
      .mul(noiseF)
      .mul(3.66)
    const floorReflect = reflected
      .mul(float(1.0).sub(dir.y.mul(0.896)))
      .mul(smoothstep(0.045, 0.198, noiseF))
      .mul(float(0.22).add(occ.mul(0.662)))
    return floorShaft.add(floorReflect)
  })()

  return mat
}

/**
 * Slatted overhead volumetric lamp cone shell material in TSL.
 */
export function createLightConeMaterial(): MeshBasicNodeMaterial {
  const mat = new MeshBasicNodeMaterial({
    depthWrite: false,
    transparent: true,
    side: DoubleSide,
    blending: AdditiveBlending,
  })
  const vRay = varying(vertexColor().rgb, 'vDcRay')
  const vNorm = varying(normalLocal, 'vDcNorm')
  const vPos = varying(positionLocal, 'vDcPos')

  mat.colorNode = Fn(() => {
    const a = uv().x.mul(6.283185)
    const ribs = pow(float(0.5).add(cos(sin(a).mul(19.25)).mul(0.5)), 4.0)
    const rim = abs(dot(normalize(vNorm), normalize(cameraPosition.sub(vPos))))
    const falloff = pow(max(0.0, float(1.0).sub(uv().y)), 1.39)
    const density = float(0.147).add(ribs.mul(0.418)).mul(falloff).mul(rim).mul(rim)
    return vRay.mul(density)
  })()
  mat.opacityNode = float(1.0)

  return mat
}

/**
 * Instanced floating dust motes inside B3 volumetric light cones.
 */
export function createDatacenterDustMesh(
  positions: number[],
  colors: number[],
  timeUniform: UniformNode<'float'>,
): InstancedMesh {
  const count = Math.floor(positions.length / 3)
  const geo = new PlaneGeometry(1, 1)
  geo.setAttribute('aOrigin', new InstancedBufferAttribute(new Float32Array(positions), 3))
  geo.setAttribute('aTint', new InstancedBufferAttribute(new Float32Array(colors), 3))

  const aOrigin = attribute<'vec3'>('aOrigin', 'vec3')
  const aTint = attribute<'vec3'>('aTint', 'vec3')
  const vColor = varying(vec3(0.0), 'vDcDustColor')

  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })

  mat.vertexNode = Fn(() => {
    const p = vec3(
      aOrigin.x.add(sin(timeUniform.mul(0.51).add(aOrigin.y.mul(1.4)).add(aOrigin.z)).mul(0.151)),
      aOrigin.y.add(sin(timeUniform.mul(0.64).add(aOrigin.x.mul(8.0))).mul(0.211)),
      aOrigin.z,
    )
    vColor.assign(
      aTint.mul(float(0.38).add(sin(aOrigin.z.mul(2.0).add(timeUniform.mul(0.633))).mul(0.324))),
    )
    const viewPos = cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(p, 1.0))).toVar()
    viewPos.xy.addAssign(positionGeometry.xy.mul(0.018))
    return cameraProjectionMatrix.mul(viewPos)
  })()

  mat.colorNode = vColor
  mat.opacityNode = Fn(() => float(1.0).sub(smoothstep(0.2, 0.5, length(uv().sub(0.5)))))()

  const mesh = new InstancedMesh(geo, mat, count)
  const identity = new Object3D()
  identity.updateMatrix()
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, identity.matrix)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return mesh
}
