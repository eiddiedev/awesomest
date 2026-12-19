import type BloomNode from 'three/addons/tsl/display/BloomNode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import {
  dot,
  Fn,
  float,
  interleavedGradientNoise,
  max,
  mix,
  pass,
  pow,
  screenCoordinate,
  screenUV,
  smoothstep,
  uniform,
  vec3,
  vec4,
} from 'three/tsl'
import {
  type Camera,
  type Node,
  RenderPipeline,
  type Scene,
  type WebGPURenderer,
} from 'three/webgpu'
import type { QualityPreset } from '../core/QualityManager'

const FLOOR_EXPOSURE: Record<string, number> = {
  '36F': 0.793,
  '32F': 0.918,
  B3: 1.04,
  '8F': 1,
}

export class PostPipeline {
  private readonly renderer: WebGPURenderer
  private readonly pipeline: RenderPipeline
  private readonly scenePass: ReturnType<typeof pass>
  private readonly officeUniform = uniform(1)
  private readonly gradeUniform = uniform(0.793)
  private readonly bloomGainUniform = uniform(0.22)
  private bloomNode: BloomNode | null = null
  private plainOutputNode: Node<'vec4'> | null = null
  private bloomOutputNode: Node<'vec4'> | null = null
  private enabled: boolean
  private bloomEnabled: boolean

  constructor(
    renderer: WebGPURenderer,
    initialScene: Scene,
    initialCamera: Camera,
    quality: QualityPreset,
  ) {
    this.renderer = renderer
    this.enabled = quality.postProcessing
    this.bloomEnabled = quality.bloom

    this.scenePass = pass(initialScene, initialCamera)
    const initialOutput = this.getOutputNode(this.bloomEnabled)

    this.pipeline = new RenderPipeline(renderer, initialOutput)
    this.pipeline.outputColorTransform = true
  }

  private getOutputNode(includeBloom: boolean): Node<'vec4'> {
    if (includeBloom) {
      this.bloomOutputNode ??= this.buildOutputNode(true)
      return this.bloomOutputNode
    }
    this.plainOutputNode ??= this.buildOutputNode(false)
    return this.plainOutputNode
  }

  private buildOutputNode(includeBloom: boolean): Node<'vec4'> {
    const sceneColor = this.scenePass.getTextureNode('output')
    if (includeBloom && !this.bloomNode) {
      this.bloomNode = bloom(sceneColor, 0.32, 0.45, 0.68)
    }
    const activeBloom = includeBloom ? this.bloomNode : null

    return Fn(() => {
      const base = sceneColor.rgb.toVar()
      const jitter = interleavedGradientNoise(screenCoordinate)
      const combined = activeBloom ? base.add(activeBloom.rgb.mul(this.bloomGainUniform)) : base

      const graded = max(vec3(0.0), combined.mul(this.gradeUniform))
      // Filmic shoulder, neutral mid-tones and cool lifted shadows.
      const mapped = graded
        .mul(graded.mul(1.38).add(0.58))
        .div(graded.mul(graded.mul(1.33).add(0.94)).add(0.369))
      const contrasted = pow(mapped, vec3(float(1.128).add(this.officeUniform.mul(0.079))))
      const luma = dot(contrasted, vec3(0.2126, 0.7152, 0.0722))
      const saturated = mix(vec3(luma), contrasted, float(1.0).add(this.officeUniform.mul(0.069)))
      const lifted = saturated.add(
        vec3(0.003, 0.005, 0.009).mul(float(1.0).sub(smoothstep(0.0, 0.12, saturated.b))),
      )
      const delta = screenUV.sub(0.5)
      const vignetted = lifted.mul(float(1.026).sub(dot(delta, delta).mul(0.465)))
      const dithered = vignetted.add(jitter.sub(0.5).mul(0.008))
      return vec4(dithered, 1.0)
    })()
  }

  applyQuality(preset: QualityPreset): void {
    this.enabled = preset.postProcessing
    if (this.bloomEnabled !== preset.bloom) {
      this.bloomEnabled = preset.bloom
      const nextOutput = this.getOutputNode(this.bloomEnabled)
      if (this.pipeline.outputNode !== nextOutput) {
        this.pipeline.outputNode = nextOutput
        this.pipeline.needsUpdate = true
      }
    }
  }

  render(scene: Scene, camera: Camera, floorId: string): void {
    if (!this.enabled) {
      this.renderer.render(scene, camera)
      return
    }
    this.scenePass.scene = scene
    this.scenePass.camera = camera
    const isOffice = floorId === '36F' ? 1 : 0
    this.officeUniform.value = isOffice
    this.gradeUniform.value = FLOOR_EXPOSURE[floorId] ?? 1
    this.bloomGainUniform.value = this.bloomEnabled ? (isOffice ? 0.45 : 0.3) : 0
    this.pipeline.render()
  }

  dispose(): void {
    this.bloomNode?.dispose()
    this.bloomNode = null
    this.plainOutputNode = null
    this.bloomOutputNode = null
    this.scenePass.dispose()
    this.pipeline.dispose()
  }
}
