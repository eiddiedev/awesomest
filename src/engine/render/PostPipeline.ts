import type BloomNode from 'three/addons/tsl/display/BloomNode.js'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import {
  abs,
  cameraProjectionMatrixInverse,
  cameraWorldMatrix,
  clamp,
  dot,
  exp,
  Fn,
  float,
  fract,
  getViewPosition,
  If,
  interleavedGradientNoise,
  Loop,
  length,
  max,
  min,
  mix,
  normalize,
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

const exposed = Fn(([p]: [Node<'vec3'>]) => {
  const dz = p.z.add(13.58)
  const dx = float(6.77).sub(p.x).div(0.52)
  const t = min(dx, dz)
  const hit = p.add(vec3(0.52, 0.239, -1.0).mul(t))
  const rear = dz.lessThan(dx)
  const coord = rear.select(hit.x.add(6.8).div(1.943), hit.z.add(13.58).div(2.119))
  const edge = abs(fract(coord).sub(0.5))
  const power = float(1)
    .sub(smoothstep(0.424, 0.495, edge))
    .mul(smoothstep(0.029, 0.12, abs(hit.y.sub(3.68))))
  return power
    .mul(smoothstep(0.15, 0.42, hit.y))
    .mul(float(1).sub(smoothstep(3.27, 4.1, hit.y)))
    .mul(smoothstep(0.01, 0.15, t))
    .mul(float(1).sub(smoothstep(-5.92, -5.11, hit.z)))
})

export class PostPipeline {
  private readonly renderer: WebGPURenderer
  private readonly pipeline: RenderPipeline
  private readonly scenePass: ReturnType<typeof pass>
  private readonly daylightUniform = uniform(1)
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
    const depthNode = this.scenePass.getTextureNode('depth')
    if (includeBloom && !this.bloomNode) {
      this.bloomNode = bloom(sceneColor, 0.32, 0.45, 0.68)
    }
    const activeBloom = includeBloom ? this.bloomNode : null

    return Fn(() => {
      const base = sceneColor.rgb.toVar()
      const jitter = interleavedGradientNoise(screenCoordinate)
      const litColor = base.toVar()

      // Only run volumetric daylight raymarch on 36F; skip completely on other floors.
      If(this.daylightUniform.greaterThan(0.001), () => {
        const viewPos = getViewPosition(screenUV, depthNode, cameraProjectionMatrixInverse)
        const worldPos = cameraWorldMatrix.mul(vec4(viewPos, 1.0)).xyz
        const camPos = cameraWorldMatrix.mul(vec4(0.0, 0.0, 0.0, 1.0)).xyz
        const rayVec = worldPos.sub(camPos)
        const rayDist = length(rayVec)
        const rayDir = normalize(rayVec)

        // 36F volumetric daylight shafts through corner curtain wall.
        const finish = clamp(rayDist, 0.0, 16.0)
        const sunDir = normalize(vec3(0.52, 0.239, -1.0))
        const aspect = max(0.0, dot(rayDir, sunDir))
        const lit = float(0.0).toVar()

        Loop(12, ({ i }) => {
          const frac = float(i).add(jitter).div(12.0)
          const samplePoint = camPos.add(rayDir.mul(finish.mul(frac)))
          lit.addAssign(exposed(samplePoint))
        })

        const k = finish.div(12.0).mul(lit)
        const shaft = float(0.0016)
          .add(pow(aspect, 6.0).mul(0.009))
          .add(pow(aspect, 38.0).mul(0.057))
        const scattered = base
          .mul(exp(finish.mul(-0.008)))
          .add(vec3(1.0, 0.566, 0.219).mul(k).mul(shaft))
          .add(vec3(0.0011, 0.0015, 0.0029).mul(finish))

        litColor.assign(mix(base, scattered, this.daylightUniform))
      })

      const combined = activeBloom
        ? litColor.add(activeBloom.rgb.mul(this.bloomGainUniform))
        : litColor

      const graded = max(vec3(0.0), combined.mul(this.gradeUniform))
      // Filmic shoulder, neutral mid-tones and cool lifted shadows.
      const mapped = graded
        .mul(graded.mul(1.38).add(0.58))
        .div(graded.mul(graded.mul(1.33).add(0.94)).add(0.369))
      const contrasted = pow(mapped, vec3(float(1.128).add(this.daylightUniform.mul(0.079))))
      const luma = dot(contrasted, vec3(0.2126, 0.7152, 0.0722))
      const saturated = mix(vec3(luma), contrasted, float(1.0).add(this.daylightUniform.mul(0.069)))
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
    const isDaylight = floorId === '36F' ? 1 : 0
    this.daylightUniform.value = isDaylight
    this.gradeUniform.value = FLOOR_EXPOSURE[floorId] ?? 1
    this.bloomGainUniform.value = this.bloomEnabled ? (isDaylight ? 0.45 : 0.3) : 0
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
