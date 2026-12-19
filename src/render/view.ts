import {
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  RingGeometry,
  Scene,
  WebGPUCoordinateSystem,
  WebGPURenderer,
} from 'three/webgpu'
import { beacons, type World } from '../game/world'
import { addLandscape } from './landscape'
import { createRover } from './rover'

export async function createView(canvas: HTMLCanvasElement, forceWebGL: boolean) {
  const renderer = new WebGPURenderer({ canvas, antialias: true, forceWebGL })
  await renderer.init()
  renderer.shadowMap.enabled = true
  const scene = new Scene()
  const camera = new PerspectiveCamera(52, 1, 0.1, 110)
  const sun = new DirectionalLight(0xffedd3, 2.3)
  sun.position.set(-14, 20, -8)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    near: 0.1,
    far: 58,
  })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.025
  scene.add(sun, new HemisphereLight(0xfff7f0, 0xffb89d, 1.62))
  addLandscape(scene)
  const { body, tires } = createRover()
  scene.add(body)

  const gemShape = new OctahedronGeometry(0.59)
  const crystal = new MeshStandardMaterial({
    color: 0x00ffed,
    emissive: 0x009685,
    flatShading: true,
    metalness: 0.13,
  })
  const ringShape = new RingGeometry(0.83, 0.93, 48)
  const base = new MeshBasicMaterial({ color: 0xfffada })
  const markers = beacons.map(({ x, z }) => {
    const gem = new Mesh(gemShape, crystal)
    gem.position.set(x, 1.41, z)
    gem.scale.y = 1.65
    gem.castShadow = true
    const ring = new Mesh(ringShape, base)
    ring.rotation.x = -Math.PI / 2
    ring.position.set(x, 0.02, z)
    scene.add(gem, ring)
    return { gem, ring }
  })
  function resize() {
    camera.aspect = canvas.clientWidth / Math.max(canvas.clientHeight, 1)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false)
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  function render(world: World, x: number, z: number, time: number, elapsed: number) {
    const delta = world.yaw - body.rotation.y
    if (elapsed === 0) body.rotation.y = world.yaw
    body.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-elapsed * 18))
    body.position.set(x, 0, z)
    for (const wheel of tires) wheel.rotation.x = -world.distance / 0.39
    camera.position.set(x, 3.9, z + 7.35 + MathUtils.clamp(1 / camera.aspect - 1, 0, 2) * 2)
    camera.rotation.x = -0.263
    markers.forEach(({ gem, ring }, i) => {
      gem.visible = ring.visible = !world.collected.has(i)
      gem.position.y = 1.45 + Math.sin(time * 2.5 + i) * 0.14
      gem.rotation.y = time * 1.3 + i
    })
    renderer.render(scene, camera)
  }
  function dispose() {
    observer.disconnect()
    const resources = new Set<{ dispose(): void }>()
    scene.traverse((node) => {
      if (node instanceof InstancedMesh) resources.add(node)
      if (node instanceof Mesh) {
        resources.add(node.geometry)
        for (const mat of [node.material].flat()) resources.add(mat)
      }
    })
    for (const resource of resources) resource.dispose()
    scene.backgroundNode?.dispose()
    sun.shadow.dispose()
    void renderer.dispose()
  }

  return {
    render,
    dispose,
    renderer,
    backend: renderer.coordinateSystem === WebGPUCoordinateSystem ? 'WebGPU' : 'WebGL 2',
  }
}
