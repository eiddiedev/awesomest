import {
  AgXToneMapping,
  type Camera,
  NoToneMapping,
  PCFSoftShadowMap,
  type Scene,
  SRGBColorSpace,
  WebGPUCoordinateSystem,
  WebGPURenderer,
} from 'three/webgpu'
import { EventBus } from '../core/EventBus'
import type { QualityPreset } from '../core/QualityManager'
import { computeViewport, type ViewportSize } from '../core/Viewport'

export type BackendKind = 'webgpu' | 'webgl2'

export interface RendererOptions {
  canvas: HTMLCanvasElement
  forceWebGL?: boolean
  trackTimestamp?: boolean
  quality: QualityPreset
}

export interface DeviceLostInfo {
  reason: string
  message: string
}

export class GameRenderer {
  readonly renderer: WebGPURenderer
  readonly canvas: HTMLCanvasElement
  private readonly resizeObserver: ResizeObserver
  private readonly events = new EventBus<{
    resize: ViewportSize
    deviceLost: DeviceLostInfo
  }>()
  private quality: QualityPreset
  private currentViewport: ViewportSize
  private initialized = false
  private disposed = false

  constructor(options: RendererOptions) {
    this.canvas = options.canvas
    this.quality = options.quality
    this.renderer = new WebGPURenderer({
      canvas: options.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      forceWebGL: options.forceWebGL ?? false,
      trackTimestamp: options.trackTimestamp ?? false,
    })
    this.renderer.outputColorSpace = SRGBColorSpace
    this.renderer.toneMapping = options.quality.postProcessing ? NoToneMapping : AgXToneMapping
    this.renderer.shadowMap.enabled = options.quality.shadows
    this.renderer.shadowMap.type = PCFSoftShadowMap

    this.currentViewport = this.measureViewport()
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.canvas)
  }

  static shouldForceWebGL(
    search = typeof location !== 'undefined' ? location.search : '',
  ): boolean {
    const params = new URLSearchParams(search)
    return params.get('backend') === 'webgl' || params.get('forceWebGL') === '1'
  }

  get backend(): BackendKind {
    return this.renderer.coordinateSystem === WebGPUCoordinateSystem ? 'webgpu' : 'webgl2'
  }

  get isWebGPU(): boolean {
    return this.backend === 'webgpu'
  }

  get viewport(): ViewportSize {
    return this.currentViewport
  }

  get isInitialized(): boolean {
    return this.initialized
  }

  async init(): Promise<BackendKind> {
    await this.renderer.init()
    this.initialized = true
    this.canvas.dataset.backend = this.backend
    this.resize()
    this.attachDeviceLostHandler()
    return this.backend
  }

  private attachDeviceLostHandler(): void {
    const rawBackend = this.renderer.backend as unknown as {
      isWebGPUBackend?: boolean
      device?: GPUDevice
    }
    if (rawBackend?.isWebGPUBackend && rawBackend.device) {
      void rawBackend.device.lost.then((info) => {
        if (this.disposed) return
        this.events.emit('deviceLost', {
          reason: info.reason ?? 'unknown',
          message: info.message || 'WebGPU device lost',
        })
      })
    } else {
      this.canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault()
        if (this.disposed) return
        this.events.emit('deviceLost', {
          reason: 'webglcontextlost',
          message: 'WebGL 2 context lost',
        })
      })
    }
  }

  private measureViewport(): ViewportSize {
    const mobile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
    const cssWidth = this.canvas.clientWidth || window.innerWidth
    const cssHeight = this.canvas.clientHeight || window.innerHeight
    return computeViewport(cssWidth, cssHeight, window.devicePixelRatio || 1, {
      dprCap: this.quality.dprCap,
      pixelBudget: mobile ? this.quality.pixelBudgetMobile : this.quality.pixelBudgetDesktop,
      minScale: 1,
    })
  }

  applyQuality(preset: QualityPreset): void {
    this.quality = preset
    this.renderer.shadowMap.enabled = preset.shadows
    this.renderer.toneMapping = preset.postProcessing ? NoToneMapping : AgXToneMapping
    this.resize()
  }

  resize(): ViewportSize {
    const vp = this.measureViewport()
    this.currentViewport = vp
    this.renderer.setPixelRatio(vp.pixelRatio)
    this.renderer.setSize(vp.cssWidth, vp.cssHeight, false)
    this.events.emit('resize', vp)
    return vp
  }

  async warmup(scene: Scene, camera: Camera): Promise<void> {
    if (!this.initialized) return
    await this.renderer.compileAsync(scene, camera)
  }

  onResize(handler: (vp: ViewportSize) => void): () => void {
    return this.events.on('resize', handler)
  }

  onDeviceLost(handler: (info: DeviceLostInfo) => void): () => void {
    return this.events.on('deviceLost', handler)
  }

  setAnimationLoop(callback: ((timeMs: number) => void) | null): void {
    this.renderer.setAnimationLoop(callback)
  }

  dispose(): void {
    this.disposed = true
    this.resizeObserver.disconnect()
    this.renderer.setAnimationLoop(null)
    this.events.clear()
    this.renderer.dispose()
  }
}
