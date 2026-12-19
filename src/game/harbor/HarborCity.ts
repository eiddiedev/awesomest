import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { mix, pass, rand, screenCoordinate, vec4 } from 'three/tsl'
import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  MathUtils,
  type Node,
  type OrthographicCamera,
  PCFShadowMap,
  Plane,
  Raycaster,
  RenderPipeline,
  Vector2,
  Vector3,
} from 'three/webgpu'
import { disposeObject3D } from '../../engine/core/AssetManager'
import { QualityManager } from '../../engine/core/QualityManager'
import { GameRenderer } from '../../engine/render/GameRenderer'
import { showDeviceLostBanner } from '../../ui/deviceLostBanner'
import { architecture } from './buildings.js'
import { finish, pt, scene, V } from './core.js'
import { green } from './green.js'
import { base, ground } from './map.js'
import { harbor, sail } from './marina.js'
import { captureCity, daylight } from './materials.js'
import { publicSpace } from './public-space.js'
import { transit } from './transit.js'
import { ocean } from './water.js'

export async function startHarborCity(
  canvas: HTMLCanvasElement,
  camera: OrthographicCamera,
  visible: () => boolean,
  onFrame: () => void,
  project: () => void,
) {
  const quality = new QualityManager().preset
  const engine = new GameRenderer({
    canvas,
    quality,
    forceWebGL: GameRenderer.shouldForceWebGL(),
  })

  await Promise.all([engine.init(), daylight(scene)])
  const renderer = engine.renderer
  renderer.shadowMap.enabled = quality.shadows
  renderer.shadowMap.type = PCFShadowMap

  let dismissBanner: (() => void) | undefined
  engine.onDeviceLost((info) => {
    dismissBanner = showDeviceLostBanner({ ...info, isWebGPU: engine.isWebGPU })
  })

  scene.background = new Color(0xc8e1f1)
  scene.fog = new Fog(0xc0d9f4, 2550, 13400)

  const [cx, cz] = pt(672, 378)
  const center = V([cx, cz])
  const camS = 0.52
  const controls = new OrbitControls(camera, canvas)
  controls.target.copy(center)
  const polar = Math.acos(camS)
  const yawLimit = MathUtils.degToRad(3)
  const tiltLimit = MathUtils.degToRad(1.5)
  controls.enablePan = false
  controls.minAzimuthAngle = -yawLimit
  controls.maxAzimuthAngle = yawLimit
  controls.minPolarAngle = polar - tiltLimit
  controls.maxPolarAngle = polar + tiltLimit
  controls.rotateSpeed = 0.03
  controls.minZoom = 1
  controls.maxZoom = 1.08
  controls.zoomSpeed = 0.25
  controls.update()
  controls.saveState()

  const sun = new DirectionalLight(0xffefd5, 3.46)
  sun.position.copy(center).add(new Vector3(-1010, 1230, 354))
  sun.target.position.copy(center)
  sun.castShadow = quality.shadows
  Object.assign(sun.shadow.camera, {
    left: -1150,
    right: 1150,
    top: 1110,
    bottom: -1110,
    near: 30,
    far: 3400,
  })
  sun.shadow.mapSize.setScalar(Math.round(4096 * quality.shadowMapScale))
  sun.shadow.bias = -0.00009
  sun.shadow.normalBias = 0.29
  sun.shadow.radius = 2.1
  sun.shadow.autoUpdate = false
  sun.shadow.needsUpdate = true
  scene.add(sun, sun.target, new HemisphereLight(0xd1e5ff, 0xd1c1b9, 1.48))

  // Let the interactive map respond between expensive batches of geometry.
  const yieldFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
  base()
  await yieldFrame()
  architecture()
  await yieldFrame()
  green()
  await yieldFrame()
  const stepTransit = transit()
  harbor()
  publicSpace()
  ground()
  finish()
  await yieldFrame()
  captureCity(renderer, scene)
  await yieldFrame()
  const oceanSurface = ocean()

  const events = new AbortController()
  const options = { signal: events.signal }
  const ray = new Raycaster()
  const seaPlane = new Plane(new Vector3(0, 1, 0), 10)
  const pointer = new Vector2()
  const hitPoint = new Vector3()
  const ndc = new Vector2()

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      pointer.set(event.clientX, event.clientY)
    },
    options,
  )
  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (event.button !== 0 || pointer.distanceTo(ndc.set(event.clientX, event.clientY)) > 4) {
        return
      }
      ndc.set((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2)
      ray.setFromCamera(ndc, camera)
      if (ray.ray.intersectPlane(seaPlane, hitPoint)) {
        oceanSurface.disturb(hitPoint.x, hitPoint.z)
      }
    },
    options,
  )
  canvas.addEventListener('dblclick', () => controls.reset(), options)

  const pipeline = new RenderPipeline(renderer)
  const cityPass = pass(scene, camera, { samples: 4 })
  const occlusion = ao(cityPass.getTextureNode('depth'), null as unknown as Node, camera)
  occlusion.radius.value = 16
  occlusion.thickness.value = 32
  occlusion.samples.value = 18
  occlusion.scale.value = 2.3
  occlusion.resolutionScale = 0.72
  const grain = rand(screenCoordinate).sub(0.5).mul(0.056)
  const shade = mix(1, occlusion.getTextureNode().r, 0.72).add(grain)
  const radiance = cityPass.getTextureNode().rgb.mul(shade).mul(1.11)
  const highlights = radiance.sub(0.44).max(0)
  const film = radiance.min(0.44).add(highlights.div(highlights.mul(1.58).add(1)))
  pipeline.outputNode = vec4(film, 1)

  let controlsChanged = true
  let frame = 0
  let last = 0
  let elapsed = 0
  controls.addEventListener('change', () => {
    project()
    controlsChanged = true
  })

  engine.setAnimationLoop(() => {
    if (!visible() || document.hidden) {
      last = 0
      return
    }
    const timestamp = performance.now()
    const dt = last ? Math.min(0.125, (timestamp - last) / 1000) : 0
    last = timestamp
    elapsed += dt
    stepTransit(elapsed)
    oceanSurface.step(renderer, dt, elapsed, sail(elapsed))
    if (frame++ % 3 === 0 || controlsChanged) {
      oceanSurface.reflectScene(renderer, camera)
    }
    controlsChanged = false
    pipeline.render()
    if (frame === 1) onFrame()
  })

  return {
    reset: () => controls.reset(),
    dispose() {
      dismissBanner?.()
      events.abort()
      controls.dispose()
      disposeObject3D(scene)
      sun.shadow.dispose()
      engine.dispose()
    },
  }
}
