import './style.css'
import { PerspectiveCamera, Scene, WebGPUCoordinateSystem, WebGPURenderer } from 'three/webgpu'
import { viewport } from './viewport'

async function start() {
  const canvas = document.querySelector('canvas')
  if (!canvas) throw new Error('Missing canvas')

  const renderer = new WebGPURenderer({
    canvas,
    forceWebGL: new URLSearchParams(location.search).get('backend') === 'webgl',
  })
  await renderer.init()

  const scene = new Scene()
  const camera = new PerspectiveCamera()
  function render() {
    const { width, height, pixelRatio } = viewport(
      renderer.domElement.clientWidth,
      renderer.domElement.clientHeight,
      window.devicePixelRatio,
    )
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(pixelRatio)
    renderer.setSize(width, height, false)
    renderer.render(scene, camera)
  }

  render()
  canvas.dataset.backend =
    renderer.coordinateSystem === WebGPUCoordinateSystem ? 'webgpu' : 'webgl2'
  const observer = new ResizeObserver(render)
  observer.observe(canvas)
  import.meta.hot?.dispose(() => {
    observer.disconnect()
    void renderer.dispose()
  })
}

void start().catch((error) => {
  console.error(error)
  document.body.textContent = '渲染器初始化失败，请检查浏览器对 WebGPU 或 WebGL 2 的支持。'
})
