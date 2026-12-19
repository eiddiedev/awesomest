import {
  attribute,
  cameraProjectionMatrix,
  cameraViewMatrix,
  Fn,
  modelWorldMatrix,
  positionGeometry,
  texture,
  color as tslColor,
  uv,
  vec4,
} from 'three/tsl'
import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  DirectionalLight,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Mesh,
  MeshBasicNodeMaterial,
  Object3D,
  PlaneGeometry,
  PointLight,
  Scene,
  type Texture,
  TorusGeometry,
} from 'three/webgpu'
import type { ModelKey } from '../../engine/core/AssetManager'
import { createFloorGloss } from '../../engine/render/tsl/FloorGloss'
import { bay } from './bay'
import {
  add,
  applySceneAnisotropy,
  applyShadowScale,
  batch,
  box,
  contact,
  cyl,
  group,
  half,
  halo,
  instanceModel,
  type ModelPlacement,
  mesh,
  rod,
  seed,
  setDefaultAnisotropy,
  shine,
  solid,
} from './geo'
import { boards, coffee } from './objects'
import { desk, ink, label, metal, warm } from './studio'
import type { FloorBuildDeps, FloorRoom, RoomSign } from './types'
import type { RectBounds } from './walk'

const PI = Math.PI

function landscape(scene: Scene): (t: number) => void {
  const surf = group(scene, 0, -2.25, -13.6)
  surf.scale.setScalar(3.8)
  const move = bay(surf, 'office')
  const shore = group(surf, 8, -0.7, 4)
  shore.rotation.y = -Math.PI / 2
  shore.scale.set(0.92, 0.86, 0.91)
  for (const item of [...surf.children]) {
    if (item.userData.bayLayer === 'city' || item.userData.bayLayer === 'hills') {
      shore.add(item.clone())
    }
  }
  surf.traverse((o) => {
    o.userData.outside = true
  })
  return move
}

function createOfficeDust(rnd: () => number, glowMap: Texture): InstancedMesh {
  const count = 1650
  const origins = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    origins[i * 3] = rnd() * 12 - 6
    origins[i * 3 + 1] = rnd() * 4
    origins[i * 3 + 2] = -13 + rnd() * 11
  }
  const geo = new PlaneGeometry(1, 1)
  geo.setAttribute('aOrigin', new InstancedBufferAttribute(origins, 3))
  const aOrigin = attribute<'vec3'>('aOrigin', 'vec3')

  const mat = new MeshBasicNodeMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  mat.vertexNode = Fn(() => {
    const viewPos = cameraViewMatrix.mul(modelWorldMatrix.mul(vec4(aOrigin, 1.0))).toVar()
    viewPos.xy.addAssign(positionGeometry.xy.mul(0.027))
    return cameraProjectionMatrix.mul(viewPos)
  })()
  const sample = texture(glowMap, uv())
  mat.colorNode = sample.rgb.mul(tslColor(0xffdb94))
  mat.opacityNode = sample.a.mul(0.29)

  const motes = new InstancedMesh(geo, mat, count)
  const identity = new Object3D()
  identity.updateMatrix()
  for (let i = 0; i < count; i++) motes.setMatrixAt(i, identity.matrix)
  motes.instanceMatrix.needsUpdate = true
  motes.frustumCulled = false
  motes.raycast = () => {}
  return motes
}

export function office({
  state,
  materials: m,
  units,
  floorReflection,
  shadowMapScale = 1,
  anisotropy = 4,
}: FloorBuildDeps): FloorRoom {
  setDefaultAnisotropy(anisotropy)
  const scene = new Scene()
  scene.environmentIntensity = 0.155
  const move = landscape(scene)
  const glow = halo()
  const rnd = seed(23482)
  const timber = m.walnut(2, 1, 0xbba99a)
  const chalk = m.plaster(3.2, 2, 0xac9b88)
  const slate = m.stone(2, 2, 0x483f3a)
  const brass = solid(0xad844d, 0.314, 0.77)
  const floor = m.oak(4.25, 4.25, 0x967462)
  floor.roughness = 0.54
  floor.normalScale.setScalar(0.32)
  const H = 4.37
  const gloss = createFloorGloss(scene, floor.normalMap, floorReflection ?? true)

  box(scene, floor, 13.6, 0.12, 13.61, 0, -0.06, -6.8)
  box(scene, chalk, 13.7, 0.18, 13.76, 0, H + 0.09, -6.8)
  box(scene, timber, 0.155, H, 13.72, -6.878, H * 0.5, -6.8)
  box(scene, slate, 0.18, H, 5.1, 6.89, H * 0.5, -2.55)
  box(scene, slate, 13.72, H - 2.55, 0.21, 0, (H + 2.55) / 2, 0.107)
  for (const s of [-1, 1] as const) {
    box(scene, slate, 5.82, 2.55, 0.216, s * 3.89, 1.275, 0.109)
    // Canopy over the elevator reveal and hallway.
    box(scene, timber, 4.76, H, 0.024, s * 4.29, H / 2, -0.024)
    box(scene, brass, 0.021, H, 0.032, s * 1.926, H / 2, -0.041)
  }

  const ribs = batch(scene, new BoxGeometry(), timber)
  const solids = batch(scene, new BoxGeometry(), ink)
  for (let i = 0; i < 78; i++) {
    ribs.put(-6.725, H * 0.5, -4.376 - i * 0.116, 0.095, H, 0.054)
    ribs.put(6.717, H * 0.5, -0.176 - i * 0.063, 0.092, H, 0.032)
  }
  for (let i = 0; i < 52; i++) {
    ribs.put(0, H - 0.04, -0.084 - i * 0.073, 13.65, 0.084, 0.031)
  }
  ribs.end()

  for (const s of [-1, 1] as const) {
    for (const z of [-1.21, -2.57]) {
      box(scene, ink, 4.72, 0.098, 0.25, 3.74 * s, H - 0.112, z)
      box(scene, warm, 4.67, 0.021, 0.052, 3.74 * s, H - 0.17, z)
    }
  }

  // Outer glazing, recessed tracks and a sharp return around the corner.
  function windows(root: Object3D, len: number, count: number): void {
    const winInk = batch(root, new BoxGeometry(), ink)
    const winBrass = batch(root, new BoxGeometry(), brass)
    for (let j = 0; j <= count; j++) {
      const x = (j / count - 0.5) * len
      winInk.put(x, H / 2, 0, 0.083, H, 0.167)
      winBrass.put(x - 0.027, H / 2, 0.086, 0.018, H, 0.011)
      winInk.put(x + 0.03, H / 2, 0.097, 0.032, H, 0.034)
    }
    for (const [y, h] of [
      [0.153, 0.274],
      [3.682, 0.061],
      [4.27, 0.211],
    ] as const) {
      winInk.put(0, y, 0, len, h, 0.174)
    }
    box(root, timber, len, 0.133, 0.39, 0, 0.308, 0)
    const slats = batch(root, new BoxGeometry(), ink)
    for (let j = 0; j < 8; j++)
      slats.put(0, H - 0.23 - j * 0.074, 0.041, len, 0.018, 0.117, null, -0.21)
    slats.end()
    for (const y of [0.216, 0.367]) winBrass.put(0, y, 0, len, 0.017, 0.226)
    winInk.end()
    winBrass.end()
    for (let j = 0; j < 10; j++) {
      const x = -len / 2 + 0.077 + j * 0.069
      box(
        root,
        m.fabric(1, 3, 0x91847a),
        0.085,
        4.014,
        0.127,
        x,
        2.174,
        0.234 + Math.sin(j * 1.96) * 0.06,
        0.031,
      )
    }
  }
  windows(group(scene, 0, 0, -13.58), 13.6, 7)
  const right = group(scene, 6.761, 0, -9.342)
  right.rotation.y = -half
  windows(right, 8.476, 4)

  for (let i = 0; i < 4; i++) {
    const z = -5.63 - i * 2.36
    solids.put(0, H - 0.053, z, 13.5, 0.103, 0.071)
  }
  const downlightHousings = batch(scene, new CylinderGeometry(0.079, 0.079, 0.171, 24), ink)
  const downlightLenses = batch(scene, new CylinderGeometry(0.067, 0.067, 0.012, 24), warm)
  for (const x of [-5.35, -3.45, 1.04, 5.27]) {
    solids.put(x, H - 0.121, -8.35, 0.046, 0.121, 9.44)
    for (let j = 0; j < 6; j++) {
      const z = -4.57 - j * 1.412
      downlightHousings.put(x, H - 0.24, z, 1, 1, 1)
      downlightLenses.put(x, H - 0.332, z, 1, 1, 1)
      shine(scene, glow, 0xffca85, 0.25, 0.49, 0.46, x, H - 0.351, z)
    }
  }
  downlightHousings.end()
  downlightLenses.end()
  solids.end()

  const columns = batch(scene, new BoxGeometry(), slate)
  const columnBrass = batch(scene, new BoxGeometry(), brass)
  const columnLights = batch(scene, new BoxGeometry(), warm)
  for (const x of [-6.452, 6.452]) {
    for (const z of [-5.16, -13.15]) {
      columns.put(x, H * 0.5, z, 0.623, H, 0.662)
      for (const y of [0.198, H - 0.166]) columnBrass.put(x, y, z, 0.649, 0.028, 0.686)
      columnLights.put(x + 0.195, H * 0.5, z + 0.345, 0.028, 3.96, 0.018)
    }
  }
  columns.end()
  columnBrass.end()
  columnLights.end()

  const ac = desk(scene, m, state, glow, shadowMapScale)
  const refreshBoard = boards(scene, m, state)
  const coffeeRun = coffee(scene, m, glow)

  function prop(id: ModelKey, x: number, y: number, z: number, r: number, scale = 1): Object3D {
    const object = add(scene, units[id].clone(true), x, y, z)
    object.rotation.y = r
    object.scale.setScalar(scale)
    if (y < 0.05) {
      contact(scene, glow, x, z, scale * (id === 'sofa' ? 4.2 : 2.2), scale * 1.96, 0.99, y + 0.007)
    }
    return object
  }

  // Conversation pit with wool rug, leather seating and a suspended orbital mobile.
  const rug = m.fabric(2, 2, 0x5c6967)
  box(scene, rug, 4.16, 0.027, 5.14, 3.68, 0.013, -8.536, 0.012)
  const rugTrim = batch(scene, new BoxGeometry(), solid(0xffffff))
  for (let i = 0; i < 3; i++) {
    const f = 0.117 + 0.037 * i
    const c = i === 1 ? 0x54524a : 0xada58c
    for (const s of [-1, 1] as const) {
      rugTrim.put(3.68 + s * (2.08 - f), 0.028, -8.536, 0.011, 0.002, 5.14 - 2 * f, c)
      rugTrim.put(3.68, 0.028, -8.536 + s * (2.57 - f), 4.16 - 2 * f, 0.002, 0.011, c)
    }
  }
  rugTrim.end()
  prop('sofa', 5.015, 0.035, -8.619, -half, 1.289)
  const chairPlacements: readonly ModelPlacement[] = [
    { x: 2.644, y: 0.035, z: -7.156, ry: 2.51, scale: 0.962 },
    { x: 2.692, y: 0.035, z: -9.904, ry: 0.683, scale: 0.962 },
  ]
  instanceModel(scene, units.chair, chairPlacements)
  for (const p of chairPlacements) {
    const scale = typeof p.scale === 'number' ? p.scale : 1
    contact(scene, glow, p.x, p.z, scale * 2.2, scale * 1.96, 0.99, p.y + 0.007)
  }
  prop('table', 3.765, 0.031, -8.517, 0, 1.146)
  const coffeeBooks = [ink, timber, metal] as const
  for (let j = 0; j < 3; j++) {
    box(
      scene,
      coffeeBooks[j]!,
      0.346,
      0.035,
      0.243,
      3.73,
      0.501 + 0.036 * j,
      -8.214,
      0.004,
    ).rotation.y = 0.079 * j
  }
  const plants: readonly (readonly [number, number, number, number])[] = [
    [5.732, -12.246, 0.4, 1.63],
    [-5.8, -12.071, 1.72, 1.34],
    [-5.449, -11.385, 0.47, 0.872],
    [5.873, -5.976, 1.11, 1.12],
    [-3.191, -1.111, 0.83, 1.255],
    [1.991, -1.299, 2.34, 1.16],
  ]
  const plantPlacements: ModelPlacement[] = [
    { x: 3.751, y: 0.481, z: -8.872, ry: 0.216, scale: 0.28 },
    ...plants.map(([x, z, r, k]) => ({ x, y: 0, z, ry: r, scale: k })),
  ]
  instanceModel(scene, units.plant, plantPlacements)
  for (const [x, z, , k] of plants) {
    contact(scene, glow, x, z, k * 2.2, k * 1.96, 0.99, 0.007)
  }
  for (let i = 0; i < 3; i++) {
    const y = 3.451 - i * 0.232
    const R = 1.408 - i * 0.244
    const loop = group(scene, 3.626, y, -8.58)
    loop.rotation.set(0.051 + i * 0.075, -0.258 + i * 0.33, 0.171 - i * 0.185)
    for (let j = 0; j < 3; j++) {
      const a = j * 2.094 + i * 0.471
      const k = Math.sin(a) * R
      const l = Math.cos(a) * R
      rod(loop, brass, 0.004, [k, 0, l], [k, 2.33, l])
    }
    mesh(loop, new TorusGeometry(R, 0.042, 10, 112), brass).rotation.x = half
    mesh(loop, new TorusGeometry(R, 0.021, 10, 112), warm, 0, -0.032, 0).rotation.x = half
  }

  // A stone gallery plinth, bronze sculpture and lit bookcases behind the desk.
  const exhibition = group(scene, 4.47, 0, -1.561)
  box(exhibition, m.marble(0.83, 0.6, 0x48454a), 1.4, 0.854, 1.15, 0, 0.445, 0, 0.041)
  box(exhibition, brass, 1.394, 0.024, 1.146, 0, 0.063, 0)
  prop('whale', 4.457, 0.878, -1.571, -0.862, 1.085)
  box(exhibition, brass, 0.538, 0.133, 0.014, 0, 0.61, -0.58)
  const text = label(
    exhibition,
    '01   /   LEVIATHAN',
    0.452,
    0.059,
    0,
    0.61,
    -0.591,
    '#17120d',
    710,
  )
  text.rotation.y = PI
  const word = group(scene, 4.29, 2.727, -0.105)
  word.rotation.y = PI
  label(word, 'F O L D     /     A I', 2.92, 0.41, 0, 0, 0.043, '#e3c899', 680)
  label(
    word,
    'SAN FRANCISCO     •     RESEARCH    &    DEVELOPMENT',
    2.58,
    0.096,
    0,
    -0.355,
    0.044,
    '#b7b7ac',
  )

  const shelves = group(scene, -6.62, 0, -10.843)
  shelves.rotation.y = half
  const cabinet = m.walnut(2, 2, 0x82634d)
  box(shelves, cabinet, 3.91, 3.29, 0.226, 0, 1.755, 0.002)
  const books = batch(shelves, new BoxGeometry(), solid(0xffffff, 0.66))
  const foils = batch(shelves, new BoxGeometry(), brass)
  const shelfTimber = batch(shelves, new BoxGeometry(), timber)
  const shelfLights = batch(shelves, new BoxGeometry(), warm)
  const bookColors = [
    0x886241, 0x2a2e2a, 0x735142, 0xd7b98c, 0x593029, 0x455969, 0x908472, 0x928870,
  ] as const
  for (let j = 0; j <= 3; j++) {
    shelfTimber.put(-1.92 + 1.28 * j, 1.763, 0.237, 0.077, 3.262, 0.479)
    if (j === 3) break
    for (let l = 0; l < 5; l++) {
      const x = -1.272 + 1.28 * j
      const y = 0.77 + l * 0.641
      shelfTimber.put(x, y, 0.238, 1.231, 0.054, 0.475)
      shelfLights.put(x, y - 0.028, 0.346, 1.14, 0.016, 0.013)
      if (l === 4) continue
      if ((j * 3 + l) % 4 === 1) {
        cyl(shelves, ink, 0.132, 0.33, x, y + 0.202, 0.256, 0.101)
        mesh(shelves, new TorusGeometry(0.136, 0.024, 12, 42), metal, x + 0.328, y + 0.195, 0.309)
      } else {
        let a = x - 0.556
        for (let i = 0; i < 10 + rnd() * 7; i++) {
          const w = 0.035 + 0.047 * rnd()
          const h = 0.245 + 0.217 * rnd()
          if (a + w > x + 0.554) break
          const c = bookColors[~~(rnd() * 8)]!
          books.put(a + w * 0.5, y + 0.025 + h * 0.5, 0.291, w, h, 0.283, c)
          for (const dy of [0.08, 0.24])
            foils.put(a + w * 0.5, y + dy, 0.436, w * 0.87, 0.006, 0.004)
          a += w + 0.005
        }
      }
    }
  }
  shelfTimber.end()
  shelfLights.end()
  books.end()
  foils.end()
  box(shelves, timber, 3.927, 0.697, 0.558, 0, 0.392, 0.168, 0.016)
  for (const x of [-1.279, 0, 1.279]) box(shelves, metal, 0.29, 0.018, 0.054, x, 0.684, 0.46)

  // Recessed ceiling return and practical light sources.
  for (const x of [-6.527, 6.527]) box(scene, warm, 0.054, 0.046, 13.42, x, 4.268, -6.8)
  for (const z of [-13.44, -0.149]) box(scene, warm, 13.46, 0.038, 0.052, 0, 4.286, z)
  const roomLights: readonly (readonly [number, number, number, number, number])[] = [
    [-5.29, 2.02, -2.56, 3.25, 4.2],
    [-5.3, 2.24, -10.3, 4.56, 4.5],
    [3.76, 2.97, -8.57, 3.26, 6.31],
    [4.23, 3.27, -1.96, 4.09, 5.2],
    [0, 2.94, -1.38, 2.18, 5],
  ]
  for (const [x, y, z, intensity, range] of roomLights) {
    add(scene, new PointLight(0xffc687, intensity, range, 1.79), x, y, z)
  }
  scene.add(new HemisphereLight(0xadc9e7, 0xffc388, 0.47))
  add(scene, new DirectionalLight(0x9ecbfd, 0.256), -2, 5, 3)
  const key = add(scene, new DirectionalLight(0xffc076, 6.42), 8.32, 4.19, -23.2)
  key.target = add(scene, new Object3D(), 0, 0.36, -7.2)
  key.castShadow = true
  const shadow = key.shadow
  Object.assign(shadow.camera, {
    left: -10.6,
    right: 10.6,
    bottom: -6.39,
    top: 6.39,
    near: 1,
    far: 37,
  })
  shadow.camera.updateProjectionMatrix()
  shadow.bias = -0.000065
  shadow.normalBias = 0.011
  applyShadowScale(key, 3072, 2048, shadowMapScale)
  shadow.autoUpdate = false
  shadow.needsUpdate = true

  scene.traverse((o) => {
    if (o.userData.outside || !(o instanceof Mesh)) return
    const mat = Array.isArray(o.material) ? o.material[0] : o.material
    if (!mat || !('isMeshStandardMaterial' in mat && mat.isMeshStandardMaterial)) return
    o.receiveShadow = true
    if (o.geometry.type !== 'PlaneGeometry') o.castShadow = true
  })

  // Fine particles in the western light are distributed in space, never fixed to the viewport.
  const motes = createOfficeDust(rnd, glow)
  scene.add(motes)
  applySceneAnisotropy(scene, anisotropy)

  const obstacles: RectBounds[] = [
    [-3.06, 0.973, -10.227, -8.302],
    [-1.648, -0.436, -8.38, -7.522],
    [-5.17, -2.936, -10.742, -8.666],
    [-6.83, -5.744, -4.605, -0.736],
    [-6.81, -5.82, -13.35, -8.593],
    [1.81, 3.479, -7.97, -6.419],
    [1.87, 3.54, -10.84, -9.073],
    [3.151, 4.42, -9.48, -7.514],
    [4.195, 5.889, -10.123, -7.094],
    [3.489, 5.45, -2.444, -0.719],
    [1.393, 2.595, -1.9, -0.69],
    [-3.78, -2.627, -1.731, -0.52],
    [5.087, 6.52, -12.938, -11.51],
    [-6.742, -4.894, -12.656, -10.919],
    [5.31, 6.6, -6.612, -4.881],
  ]
  const actions: RoomSign[] = [
    {
      id: 'sit',
      name: '坐到工位',
      point: [-1.05, 1.05, -8.36],
      range: 2.32,
      approach: [-0.18, -7.81],
    },
    {
      id: 'espresso',
      name: '冲一杯咖啡',
      point: [-6.22, 1.48, -2.67],
      range: 2.54,
      approach: [-4.96, -2.61],
    },
    {
      id: 'strategy',
      name: '查看战略白板',
      point: [-6.51, 1.6, -7.021],
      range: 2.87,
      approach: [-4.25, -7.021],
    },
    {
      id: 'rank',
      name: '查看模型榜',
      point: [-3.97, 1.62, -9.69],
      range: 2.78,
      approach: [-3.324, -8.21],
    },
  ]

  let start = -50
  return {
    scene,
    bounds: [-6.438, 6.35, -13.066, -0.296],
    obstacles,
    actions,
    chair: ac.chair,
    toggle: ac.toggle,
    coffee(t: number) {
      start = t
    },
    setFloorReflection(enabled: boolean) {
      gloss.setEnabled(enabled)
    },
    setShadowMapScale(scale: number) {
      applyShadowScale(key, 3072, 2048, scale)
      ac.setShadowMapScale(scale)
    },
    setAnisotropy(value: number) {
      setDefaultAnisotropy(value)
      applySceneAnisotropy(scene, value)
    },
    update(t: number) {
      move(t)
      ac.meter(t)
      refreshBoard()
      motes.position.set(
        0.13 * Math.sin(0.26 * t),
        0.15 * Math.cos(0.32 * t),
        0.095 * Math.sin(0.411 * t),
      )
      coffeeRun(t - start)
    },
  }
}
