import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {
  abs,
  cameraViewMatrix,
  clamp,
  dot,
  float,
  floor,
  fract,
  materialColor,
  mix,
  normalWorldGeometry as N,
  normalize,
  positionWorld as P,
  pow,
  reflect,
  sin,
  smoothstep,
  texture,
  transformNormalToView,
  uv,
  vec2,
  vec3,
} from 'three/tsl'
import * as T from 'three/webgpu'

const loader = new T.TextureLoader()
const assets = []
function scan(name) {
  let map
  assets.push(
    new Promise((resolve, reject) => {
      map = loader.load('./materials/' + name + '.jpg', resolve, undefined, reject)
    }),
  )
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return texture(map)
}
const concrete = scan('rough_concrete_Diffuse'),
  plaster = scan('plastered_wall_02_Diffuse')
const stoneArm = scan('rough_concrete_arm'),
  masonryArm = scan('brick_wall_001_arm')
const stoneNormal = scan('rough_concrete_nor_gl'),
  wallNormal = scan('plastered_wall_02_nor_gl')
const masonry = scan('brick_wall_001_Diffuse'),
  masonryNormal = scan('brick_wall_001_nor_gl')
const meadow = scan('aerial_grass_rock_Diffuse'),
  road = scan('asphalt_02_Diffuse')
const skyMap = new HDRLoader().loadAsync('./materials/kloppenheim_06_hdri.hdr')
export async function daylight(scene) {
  const [env] = await Promise.all([skyMap, ...assets])
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 0.24
  scene.environmentRotation.y = -0.8
}

// All cladding is projected at fixed world scale so the modules line up across floors.
const up = abs(N.y)
const tangent = normalize(vec3(N.z, 0, N.x.negate()).add(vec3(0.0001, 0, 0)))
const wallUV = vec2(dot(P, tangent), P.y)
const topUV = vec2(P.x.mul(0.743).add(P.z.mul(0.669)), P.z.mul(0.743).sub(P.x.mul(0.669)))
const projected = mix(wallUV, topUV, smoothstep(0.6, 0.82, up))
const baseAO = smoothstep(0, 23, P.y).mul(0.43).add(0.57)
const runoff = plaster.sample(wallUV.div(vec2(38, 117))).r
const stain = clamp(runoff.sub(0.72).mul(1.65).add(0.98), 0.57, 1.15)

function surface(name, scale, albedo, mean, normal, strength, arm) {
  const m = new T.MeshStandardNodeMaterial({ roughness: 0.89 })
  m.name = name
  const coord = projected.div(scale)
  const tone = albedo.sample(coord).rgb.div(mean)
  const variation = clamp(pow(tone, vec3(1.64)), vec3(0.17), vec3(1.57))
  const grit = concrete.sample(projected.div(13.5)).r.sub(0.72)
  m.colorNode = materialColor
    .mul(variation)
    .mul(baseAO)
    .mul(mix(stain, 1, up))
    .mul(grit.mul(0.55).add(0.91))
  const bump = normal.sample(coord).xy.sub(0.5).mul(strength)
  const U = mix(tangent, vec3(0.743, 0, 0.669), up)
  const V = mix(vec3(0, 1, 0), vec3(-0.669, 0, 0.743), up)
  m.normalNode = transformNormalToView(normalize(N.add(U.mul(bump.x)).add(V.mul(bump.y))))
  if (arm) {
    const channels = arm.sample(coord)
    m.roughnessNode = channels.g.clamp(0.42, 1)
    m.aoNode = channels.r.mul(0.65).add(0.35)
  }
  return m
}
export const stucco = surface(
  'Lime plaster',
  39,
  plaster,
  vec3(0.73, 0.695, 0.645),
  wallNormal,
  0.82,
)
export const brickwork = surface(
  'Fired clay',
  15,
  masonry,
  vec3(0.411, 0.3, 0.233),
  masonryNormal,
  0.66,
  masonryArm,
)
export const concreteMat = surface(
  'Concrete',
  34,
  concrete,
  vec3(0.725, 0.71, 0.61),
  stoneNormal,
  0.74,
  stoneArm,
)
export const seawall = surface(
  'Tide-worn revetment',
  21,
  concrete,
  vec3(0.725, 0.71, 0.61),
  stoneNormal,
  1.1,
  stoneArm,
)
const wet = smoothstep(-9.7, -6.1, P.y.add(runoff.mul(1.6)))
seawall.colorNode = seawall.colorNode.mul(mix(vec3(0.64, 0.74, 0.73), vec3(1.38), wet))
seawall.roughnessNode = mix(0.24, 0.88, wet)
export const roof = surface(
  'Roof membrane',
  57,
  concrete,
  vec3(0.725, 0.71, 0.61),
  stoneNormal,
  0.49,
  stoneArm,
)
const edge = smoothstep(
  0.0,
  0.105,
  uv().x.mul(uv().x.oneMinus()).mul(uv().y.mul(uv().y.oneMinus())).mul(5),
)
const joint = abs(fract(topUV.x.div(5)).sub(0.5))
roof.colorNode = roof.colorNode
  .mul(edge.mul(0.29).add(0.76))
  .mul(smoothstep(0.46, 0.495, joint).mul(-0.14).add(1))

export function terrainMaterial(map) {
  const mat = new T.MeshLambertNodeMaterial({ vertexColors: !map })
  if (map) mat.map = map
  const base = materialColor.rgb
  const grass = map ? smoothstep(0.006, 0.08, base.g.sub(base.r)) : float(1)
  const asphalt = road.sample(P.xz.div(54)).r.mul(2.8)
  const patches = meadow.sample(P.xz.div(184)).g.mul(2.55)
  const blades = meadow.sample(P.xz.div(49)).r.mul(2.16)
  const rock = concrete.sample(vec2(P.x.add(P.z.mul(0.46)), P.y.add(P.z.mul(0.22))).div(24)).r
  const paving = concrete.sample(topUV.div(68)).r
  const urban = mix(
    asphalt.sub(1).mul(1.07).add(0.97),
    paving.sub(0.72).mul(1.7).add(0.94),
    smoothstep(0.15, 0.46, base.r),
  )
  const rural = patches.mul(0.5).add(blades.mul(0.27)).add(rock.sub(0.72).mul(1.5))
  mat.colorNode = base.mul(clamp(mix(urban.mul(0.93), rural, grass), 0.32, 1.53))
  return mat
}

// Reflect the orthographic viewing ray into a local map of the actual city.
// Different floors see different pieces of the streets, adjoining roofs and gardens.
export const urbanProbe = new T.RenderTarget(2048, 2048, {
  generateMipmaps: true,
  minFilter: T.LinearMipmapLinearFilter,
})
const eye = vec3(cameraViewMatrix[0].z, cameraViewMatrix[1].z, cameraViewMatrix[2].z)
const pane = vec2(floor(wallUV.x.div(4.2)), floor(P.y.div(9.9)))
const noise = fract(sin(dot(pane, vec2(11.51, 29.23))).mul(1377))
const facing = clamp(dot(N, eye), 0, 1)
const ray = reflect(eye.negate(), N)
const hit = P.xz.add(ray.xz.mul(P.y.div(eye.y.max(0.25)))).add(noise.sub(0.5).mul(6))
const probeUV = hit.sub(vec2(672, 840)).div(2340).add(0.5)
const surroundings = texture(urbanProbe.texture, probeUV).rgb
const blinds = smoothstep(0.62, 0.73, noise).mul(smoothstep(0.39, 0.47, fract(P.y.div(9.9))))
const facingSky = smoothstep(0.1, 0.75, up)
export const glass = new T.MeshStandardNodeMaterial({ roughness: 0.19, metalness: 0.13 })
glass.name = 'Insulated glazing'
glass.colorNode = materialColor.mul(noise.mul(0.59).add(0.34)).mul(baseAO)
const interiorShade = smoothstep(0.06, 0.42, fract(P.y.div(9.8)))
  .mul(0.19)
  .add(0.81)
glass.colorNode = glass.colorNode.mul(interiorShade)
const strength = pow(facing.oneMinus(), 4).mul(0.33).add(0.099).mul(facingSky.oneMinus())
glass.emissiveNode = surroundings
  .mul(vec3(0.68, 0.9, 0.97))
  .mul(strength)
  .add(blinds.mul(vec3(0.059, 0.056, 0.053)))
  .add(vec3(0.004, 0.009, 0.014))
glass.roughnessNode = noise.mul(0.115).add(0.138)
export function captureCity(renderer, scene) {
  const camera = new T.OrthographicCamera(-1170, 1170, 1170, -1170, 1, 1400)
  camera.position.set(672, 900, 840)
  camera.up.set(0, 0, -1)
  camera.lookAt(672, 0, 840)
  const glazing = []
  const proxy = new T.MeshLambertMaterial({ color: 0x485d63 })
  scene.traverse((o) => {
    if (o.isMesh && o.material.name === glass.name) {
      glazing.push([o, o.material])
      o.material = proxy
    }
  })
  renderer.setRenderTarget(urbanProbe)
  renderer.render(scene, camera)
  renderer.setRenderTarget(null)
  glazing.forEach(([o, mat]) => {
    o.material = mat
  })
  proxy.dispose()
}
