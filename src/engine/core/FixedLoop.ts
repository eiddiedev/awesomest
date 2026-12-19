export interface LoopMetrics {
  fps: number
  frameMs: number
  fixedMs: number
  renderMs: number
  droppedSteps: number
}

export interface FixedLoopCallbacks {
  onFixedUpdate: (fixedDt: number, elapsed: number) => void
  onRender: (frameDt: number, alpha: number, nowMs: number) => void
  onVisibilityChange?: (hidden: boolean) => void
}

export interface FixedLoopOptions {
  fixedDt?: number
  maxFrameDt?: number
  maxSubSteps?: number
}

export class FixedLoop {
  readonly fixedDt: number
  readonly maxFrameDt: number
  readonly maxSubSteps: number

  private accumulator = 0
  private elapsed = 0
  private lastTimeMs: number | null = null
  private paused = false
  private running = false
  private fpsSamples = 0
  private fpsWindowMs = 0
  private readonly metricsState: LoopMetrics = {
    fps: 0,
    frameMs: 0,
    fixedMs: 0,
    renderMs: 0,
    droppedSteps: 0,
  }

  private readonly callbacks: FixedLoopCallbacks
  private readonly onVisibilityBound: () => void

  constructor(callbacks: FixedLoopCallbacks, options: FixedLoopOptions = {}) {
    this.callbacks = callbacks
    this.fixedDt = options.fixedDt ?? 1 / 60
    this.maxFrameDt = options.maxFrameDt ?? 0.1
    this.maxSubSteps = options.maxSubSteps ?? 4
    this.onVisibilityBound = () => {
      const hidden = typeof document !== 'undefined' && document.hidden
      if (hidden) {
        this.lastTimeMs = null
        this.accumulator = 0
      }
      this.callbacks.onVisibilityChange?.(hidden)
    }
  }

  get metrics(): Readonly<LoopMetrics> {
    return this.metricsState
  }

  get isRunning(): boolean {
    return this.running
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    if (paused) {
      this.lastTimeMs = null
      this.accumulator = 0
    }
  }

  attachVisibilityListener(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibilityBound)
    }
  }

  detachVisibilityListener(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityBound)
    }
  }

  start(): void {
    this.running = true
    this.lastTimeMs = null
    this.attachVisibilityListener()
  }

  stop(): void {
    this.running = false
    this.lastTimeMs = null
    this.accumulator = 0
    this.detachVisibilityListener()
  }

  /**
   * Executes a single animation tick. Exposed directly so FixedLoop can be driven
   * by WebGPURenderer.setAnimationLoop() in production and stepped deterministically in tests.
   */
  tick(nowMs: number): void {
    if (!this.running || this.paused) return
    if (typeof document !== 'undefined' && document.hidden) {
      this.lastTimeMs = null
      return
    }

    const rawDtMs = this.lastTimeMs === null ? 0 : Math.max(0, nowMs - this.lastTimeMs)
    this.lastTimeMs = nowMs

    const frameDt = Math.min(rawDtMs / 1000, this.maxFrameDt)
    this.accumulator += frameDt

    const fixedStart = performance.now()
    let steps = 0
    while (this.accumulator >= this.fixedDt && steps < this.maxSubSteps) {
      this.elapsed += this.fixedDt
      this.callbacks.onFixedUpdate(this.fixedDt, this.elapsed)
      this.accumulator -= this.fixedDt
      steps++
    }
    if (this.accumulator >= this.fixedDt) {
      this.metricsState.droppedSteps += Math.floor(this.accumulator / this.fixedDt)
      this.accumulator = 0
    }
    const fixedEnd = performance.now()

    const alpha = this.fixedDt > 0 ? this.accumulator / this.fixedDt : 0
    this.callbacks.onRender(frameDt, alpha, nowMs)
    const renderEnd = performance.now()

    this.metricsState.fixedMs = fixedEnd - fixedStart
    this.metricsState.renderMs = renderEnd - fixedEnd
    this.metricsState.frameMs = rawDtMs
    this.fpsSamples++
    this.fpsWindowMs += rawDtMs
    if (this.fpsWindowMs >= 500) {
      this.metricsState.fps = Math.round((this.fpsSamples * 1000) / this.fpsWindowMs)
      this.fpsSamples = 0
      this.fpsWindowMs = 0
    }
  }
}
