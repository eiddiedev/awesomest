import { MapControls } from 'three/addons/controls/MapControls.js'
import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
} from 'three/webgpu'
import { disposeObject3D } from '../../engine/core/AssetManager'
import { QualityManager } from '../../engine/core/QualityManager'
import { GameRenderer } from '../../engine/render/GameRenderer'
import { showDeviceLostBanner } from '../../ui/deviceLostBanner'
import { districts } from './buildings'
import { City } from './geometry'
import { harbor } from './harbor'
import { landscape, sea } from './landscape'
import { navigation } from './navigation'
import { streets } from './roads'

export async function startCity() {
  const canvas = document.querySelector('canvas')!
  const boot = document.getElementById('boot')!
  document.title = '旧金山湾 · 城市地图'
  boot.querySelector('h1')!.textContent = '旧金山湾'
  document.getElementById('loading')!.textContent = '正在载入城市地图'
  canvas.ariaLabel = '旧金山湾城市地图。拖动平移，右键拖动旋转，滚轮缩放。'
  const quality = new QualityManager().preset
  const engine = new GameRenderer({ canvas, quality, forceWebGL: GameRenderer.shouldForceWebGL() })
  await engine.init()
  const renderer = engine.renderer
  renderer.toneMapping = NoToneMapping
  renderer.shadowMap.type = PCFShadowMap
  const scene = new Scene()
  scene.background = new Color(0xfff0d2)
  const fog = new Fog(0xffedd4, 800, 2500)
  scene.fog = fog
  const sun = new DirectionalLight(0xffe3b9, 3.6)
  sun.position.set(-1440, 1240, 490)
  sun.castShadow = quality.shadows
  sun.shadow.mapSize.setScalar(4096 * quality.shadowMapScale)
  Object.assign(sun.shadow.camera, {
    left: -1300,
    right: 1300,
    top: 1300,
    bottom: -1300,
    near: 10,
    far: 4000,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.52
  sun.shadow.bias = -0.00014
  sun.shadow.radius = 2
  scene.add(sun, new HemisphereLight(0xd6e6ff, 0xc4b4b0, 1.45))
  const camera = new PerspectiveCamera(37, engine.viewport.aspect, 1, 9500)
  const controls = new MapControls(camera, canvas)

  controls.minDistance = 180
  controls.maxDistance = 2650
  controls.maxPolarAngle = 1.36
  controls.screenSpacePanning = false
  const nav = navigation(camera, controls)
  let dismiss: (() => void) | undefined
  engine.onDeviceLost((info) => {
    dismiss = showDeviceLostBanner({ ...info, isWebGPU: engine.isWebGPU })
  })
  const water = sea(scene)
  const traffic = buildMap(scene)
  engine.onResize((vp) => {
    camera.aspect = vp.aspect
    camera.updateProjectionMatrix()
  })
  await engine.warmup(scene, camera)
  renderer.render(scene, camera)
  sun.shadow.autoUpdate = false
  boot.hidden = true
  engine.setAnimationLoop((ms) => {
    nav.update(ms)
    const distance = controls.getDistance()
    fog.near = distance * 0.89
    fog.far = distance + 2110
    water.tick.value = ms / 1000
    traffic(ms / 1000)
    renderer.render(scene, camera)
  })
  return {
    dispose() {
      dismiss?.()
      nav.dispose()
      controls.dispose()
      disposeObject3D(scene)
      water.noise.dispose()
      sun.shadow.dispose()
      engine.dispose()
    },
  }
}

// Keep the temporary mesh builders out of the animation loop's closure.
function buildMap(scene: Scene) {
  const city = new City()
  landscape(scene, city)
  districts(scene, city)
  const traffic = streets(scene, city)
  traffic(0)
  harbor(city)
  city.finish(scene)
  return traffic
}
