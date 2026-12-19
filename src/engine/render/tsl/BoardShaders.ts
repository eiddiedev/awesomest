import {
  abs,
  add,
  attribute,
  cameraPosition,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  cos,
  dot,
  exp,
  Fn,
  float,
  floor,
  fract,
  Loop,
  length,
  max,
  min,
  mix,
  modelWorldMatrix,
  normalize,
  positionGeometry,
  positionLocal,
  positionWorld,
  pow,
  sin,
  smoothstep,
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
  InstancedBufferAttribute,
  InstancedMesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  type Node,
  Object3D,
  PlaneGeometry,
  type Texture,
  type UniformNode,
} from 'three/webgpu'

/**
 * Adds diagonal sunlight shafts & table window reflection to a boardroom PBR material
 * using native TSL emissiveNode (WebGPU & WebGL 2 compatible, replacing onBeforeCompile).
 */
export function applyBoardroomHaze(material: MeshStandardNodeMaterial): MeshStandardNodeMaterial {
  if (material.userData.hasHaze) return material
  material.userData.hasHaze = true

  const sunlight = Fn(([p]: [Node<'vec3'>]) => {
    const dx = p.x.add(4.51)
    const top = p.y.add(dx.mul(0.344))
    const left = p.z.sub(dx.mul(0.492))
    const edge = min(
      min(top.sub(0.22), float(3.4).sub(top)),
      min(left.add(14.306), float(-3.624).sub(left)),
    )
    const pane = abs(fract(left.add(14.306).div(1.7803)).sub(0.5))
    const mask = smoothstep(0.018, 0.169, edge).mul(smoothstep(0.052, 0.145, abs(top.sub(2.813))))
    return mask.mul(float(1.0).sub(smoothstep(0.421, 0.497, pane)))
  })

  const shaftRadiance = Fn(() => {
    const hit = positionWorld
    const ray = hit.sub(cameraPosition)
    const d = min(length(ray), 16.0)
    const active = smoothstep(0.12, 0.25, d)
    const dir = normalize(ray)
    const scatter = pow(max(0.0, dot(normalize(vec3(-1.0, 0.344, -0.492)), dir)), 6.0)
    const sum = float(0.0).toVar()

    Loop(10, ({ i }) => {
      const pt = cameraPosition.add(dir.mul(float(i).add(0.5).mul(d).div(10.0)))
      sum.addAssign(sunlight(pt))
    })

    const density = sum
      .mul(d.div(10.0))
      .mul(float(0.00215).add(scatter.mul(0.024)).add(pow(scatter, 6.0).mul(0.082)))

    // Specular reflection of front curtain wall onto the polished walnut conference table.
    const onTable = hit.y
      .lessThan(0.772)
      .and(hit.y.greaterThan(0.754))
      .and(abs(hit.x).lessThan(0.937))
      .and(hit.z.lessThan(-6.15))
      .and(hit.z.greaterThan(-11.72))
    const reflected = dir.mul(vec3(1.0, -1.0, 1.0))
    const front = hit.add(
      reflected.mul(min(hit.z.add(14.2).div(max(0.0001, reflected.z.negate())), 22.0)),
    )
    const pane = smoothstep(0.14, 0.9, front.y)
      .mul(float(1.0).sub(smoothstep(3.0, 3.48, front.y)))
      .mul(float(1.0).sub(smoothstep(4.32, 4.56, abs(front.x))))
      .mul(
        float(1.0).sub(smoothstep(0.39, 0.52, abs(fract(front.x.add(4.58).div(1.831)).sub(0.5)))),
      )
    const tableBounce = onTable.select(
      vec3(0.079, 0.081, 0.105)
        .mul(pane)
        .mul(pow(float(1.0).sub(clamp(abs(reflected.y), 0.0, 1.0)), 2.0)),
      vec3(0.0),
    )

    return vec3(1.0, 0.56, 0.23)
      .mul(density)
      .add(vec3(0.00053, 0.00071, 0.0011).mul(d))
      .add(tableBounce)
      .mul(active)
  })()

  material.emissiveNode = material.emissiveNode
    ? add(material.emissiveNode as Node<'vec3'>, shaftRadiance)
    : shaftRadiance

  return material
}

/**
 * Floating sunlight dust motes as WebGPU-friendly instanced billboards.
 */
export function createBoardMotesMesh(
  positions: number[],
  tick: UniformNode<'float'>,
): InstancedMesh {
  const count = Math.floor(positions.length / 3)
  const geo = new PlaneGeometry(1, 1)
  geo.setAttribute('aOrigin', new InstancedBufferAttribute(new Float32Array(positions), 3))

  const aOrigin = attribute<'vec3'>('aOrigin', 'vec3')
  const vStrength = varying(float(0.0), 'vBoardMoteStrength')

  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })

  mat.vertexNode = Fn(() => {
    const p = aOrigin.add(
      vec3(
        sin(tick.mul(0.7).add(aOrigin.z)),
        cos(tick.mul(0.37).add(aOrigin.x)),
        sin(tick.mul(0.44)),
      ).mul(0.035),
    )
    const height = p.y.add(p.x.add(4.51).mul(0.41))
    const z = p.z.sub(p.x.add(4.51).mul(0.492))
    vStrength.assign(
      float(1.0)
        .sub(smoothstep(3.05, 3.39, height))
        .mul(smoothstep(-14.17, -14.0, z))
        .mul(float(0.19).add(sin(tick.mul(0.37).add(aOrigin.x.mul(4.0))).mul(0.13))),
    )
    const viewPos = cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(p, 1.0))).toVar()
    const size = clamp(float(0.015), 0.008, 0.025)
    viewPos.xy.addAssign(positionGeometry.xy.mul(size))
    return cameraProjectionMatrix.mul(viewPos)
  })()

  mat.colorNode = vec3(1.0, 0.79, 0.42)
  mat.opacityNode = Fn(() => {
    const r = length(uv().sub(0.5))
    return vStrength.mul(float(1.0).sub(smoothstep(0.05, 0.49, r)))
  })()

  const mesh = new InstancedMesh(geo, mat, count)
  const identity = new Object3D()
  identity.updateMatrix()
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, identity.matrix)
  mesh.frustumCulled = false
  mesh.raycast = () => {}
  return mesh
}

/**
 * Contract paper material with real-time pen-nib contact shadow in TSL.
 */
export function createContractPageMaterial(
  pageMap: Texture,
  nibUniform: UniformNode<'vec3'>,
): MeshStandardNodeMaterial {
  const mat = new MeshStandardNodeMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.01,
  })
  const vPaper = varying(positionLocal.xy.add(vec2(119.0, 0.0)), 'vPaperCoord')

  mat.colorNode = Fn(() => {
    const base = texture(pageMap, uv()).rgb
    const d = vPaper.sub(nibUniform.xy)
    const dist = length(d.sub(vec2(56.0, -16.0)).div(vec2(54.0, 27.0)))
    const contact = exp(dist.mul(dist).negate()).mul(0.38)
    const dir = normalize(vec2(2.95, -1.3))
    const k = dot(d, dir)
    const pen = abs(dot(d, vec2(dir.y.negate(), dir.x)))
    const blur = float(1.5).add(max(k, 0.0).mul(0.12))
    const shadow = exp(pen.mul(pen).negate().div(blur.mul(blur)))
      .mul(0.37)
      .mul(smoothstep(-1.0, 1.6, k))
    const tip = exp(length(d).mul(-0.65)).mul(0.51)
    const occlusion = clamp(contact.add(shadow).add(tip), 0.0, 0.83).mul(
      float(1.0).sub(smoothstep(0.0, 29.0, nibUniform.z)),
    )
    return base.mul(float(1.0).sub(occlusion))
  })()

  return mat
}

/**
 * Procedural signing hand skin with vertex color shading, fingernails, cuticle,
 * subtle skin grain and knuckle wrinkles in TSL.
 */
export function createSigningSkinMaterial(): MeshStandardNodeMaterial {
  const mat = new MeshStandardNodeMaterial({
    color: 0xcd9b7b,
    roughness: 0.63,
    metalness: 0.02,
  })
  const vPalm = varying(positionLocal, 'vHandPalm')

  mat.colorNode = Fn(() => {
    const baseTint = vec3(0.617, 0.328, 0.198).mul(vertexColor().rgb).toVar()
    const a = vPalm.sub(vec3(15.32, -19.79, 28.86))
    const b = vPalm.sub(vec3(4.92, 5.98, 27.59))
    const thumb = vec2(dot(a, vec3(0.86, -0.29, 0.411)), dot(a, vec3(0.02, 0.69, 0.724)))
    const index = vec2(dot(b, vec3(0.06, -0.921, 0.382)), dot(b, vec3(0.459, 0.359, 0.813)))
    const u = length(thumb.div(vec2(8.51, 6.23))).add(
      max(0.0, float(-3.0).sub(dot(a, vec3(-0.56, -0.608, 0.53)))),
    )
    const v = length(index.div(vec2(5.05, 7.12))).add(max(0.0, b.x.sub(3.0)))
    const r = min(u, v)
    const crease = exp(pow(abs(r.sub(1.0)).mul(16.0), 2.0).negate())
    const cuticle = float(1.0).sub(smoothstep(0.89, 1.0, r))

    baseTint.assign(mix(baseTint, vec3(0.718, 0.408, 0.33), cuticle.mul(0.76)))
    baseTint.mulAssign(float(1.0).sub(crease.mul(0.225)))
    baseTint.addAssign(cuticle.mul(smoothstep(0.66, 0.8, thumb.x.negate().div(8.0))).mul(0.0335))

    const xy = vPalm.xy.mul(7.0).add(vPalm.z)
    const freckles = fract(sin(dot(floor(xy), vec2(12.9898, 78.233))).mul(43758.54)).sub(0.5)
    baseTint.mulAssign(float(1.0).add(freckles.mul(0.05)))

    const wrinkles = pow(
      float(0.5).add(
        cos(
          a.x
            .mul(4.0)
            .add(sin(a.y.mul(0.32)))
            .sub(a.y.mul(0.38))
            .sub(a.z.mul(0.22)),
        ).mul(0.5),
      ),
      12.0,
    )
    const knuckleMask = exp(pow(abs(a.x.sub(16.0)).mul(0.175), 2.0).negate()).mul(
      float(1.0).sub(smoothstep(0.0, 4.0, a.y)),
    )
    baseTint.mulAssign(float(1.0).sub(wrinkles.mul(knuckleMask).mul(0.135)))
    return baseTint
  })()

  return mat
}
