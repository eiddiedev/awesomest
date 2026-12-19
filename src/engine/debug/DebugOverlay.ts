import type { AssetManager } from '../core/AssetManager'
import type { FixedLoop } from '../core/FixedLoop'
import { QUALITY_PRESETS, type QualityManager, type QualityTier } from '../core/QualityManager'
import type { GameRenderer } from '../render/GameRenderer'

export interface DebugOverlayDeps {
  renderer: GameRenderer
  loop: FixedLoop
  quality: QualityManager
  assets: AssetManager
  getFloor: () => string
  onSelectFloor: (floor: string) => void | Promise<void>
}

export class DebugOverlay {
  private readonly root: HTMLElement
  private readonly statsEl: HTMLPreElement
  private readonly deps: DebugOverlayDeps
  private timer: number | null = null

  constructor(deps: DebugOverlayDeps) {
    this.deps = deps
    this.root = document.createElement('aside')
    this.root.id = 'debug-hud'
    this.root.style.cssText = [
      'position:fixed',
      'right:12px',
      'top:68px',
      'z-index:9999',
      'width:270px',
      'padding:10px 12px',
      'border-radius:10px',
      'background:rgba(10,14,22,0.88)',
      'border:1px solid rgba(173,205,255,0.22)',
      'color:#e6eef8',
      'font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace',
      'backdrop-filter:blur(8px)',
      'box-shadow:0 8px 24px rgba(0,0,0,0.45)',
    ].join(';')

    const title = document.createElement('div')
    title.style.cssText =
      'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-weight:700;'
    const badge = deps.renderer.isWebGPU ? 'WebGPU' : 'WebGL 2'
    const badgeColor = deps.renderer.isWebGPU ? '#5eead4' : '#fbbf24'
    title.innerHTML = `<span>ENGINE DEBUG</span><span style="color:${badgeColor}">${badge}</span>`

    this.statsEl = document.createElement('pre')
    this.statsEl.style.cssText = 'margin:0 0 8px;white-space:pre-wrap;color:#b8c7dc;'

    const qualityRow = document.createElement('div')
    qualityRow.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;flex-wrap:wrap;'
    for (const tier of Object.keys(QUALITY_PRESETS) as QualityTier[]) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = tier.toUpperCase()
      btn.dataset.tier = tier
      btn.style.cssText = this.buttonStyle(tier === deps.quality.tier)
      btn.addEventListener('click', () => {
        deps.quality.setTier(tier)
        for (const child of qualityRow.querySelectorAll('button')) {
          child.style.cssText = this.buttonStyle(child.dataset.tier === tier)
        }
      })
      qualityRow.append(btn)
    }

    const floorRow = document.createElement('div')
    floorRow.style.cssText = 'display:flex;gap:4px;margin-bottom:6px;'
    for (const floor of ['36F', '32F', '8F', 'B3']) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.textContent = floor
      btn.style.cssText = this.buttonStyle(false)
      btn.addEventListener('click', () => {
        void deps.onSelectFloor(floor)
      })
      floorRow.append(btn)
    }

    const backendBtn = document.createElement('button')
    backendBtn.type = 'button'
    backendBtn.textContent = deps.renderer.isWebGPU
      ? 'Switch to WebGL 2 (?backend=webgl)'
      : 'Switch to Auto WebGPU'
    backendBtn.style.cssText = `${this.buttonStyle(false)};width:100%;`
    backendBtn.addEventListener('click', () => {
      const url = new URL(location.href)
      if (deps.renderer.isWebGPU) {
        url.searchParams.set('backend', 'webgl')
      } else {
        url.searchParams.delete('backend')
        url.searchParams.delete('forceWebGL')
      }
      location.href = url.toString()
    })

    this.root.append(title, this.statsEl, qualityRow, floorRow, backendBtn)
    document.body.append(this.root)
    this.refresh()
    this.timer = window.setInterval(() => this.refresh(), 250)
  }

  private buttonStyle(active: boolean): string {
    return [
      'padding:3px 7px',
      'border-radius:6px',
      'cursor:pointer',
      'font:inherit',
      active
        ? 'background:#3b82f6;color:#fff;border:1px solid #60a5fa'
        : 'background:rgba(255,255,255,0.08);color:#d7e3f4;border:1px solid rgba(255,255,255,0.14)',
    ].join(';')
  }

  private refresh(): void {
    const m = this.deps.loop.metrics
    const info = this.deps.renderer.renderer.info
    const vp = this.deps.renderer.viewport
    const tracked = this.deps.assets.trackedResourceCounts
    const renderStats = info.render as {
      drawCalls?: number
      calls?: number
      triangles?: number
    }
    const calls = renderStats.drawCalls ?? renderStats.calls ?? 0
    const triangles = renderStats.triangles ?? 0
    this.statsEl.textContent = [
      `Floor:     ${this.deps.getFloor()}`,
      `FPS:       ${m.fps} (${m.frameMs.toFixed(1)} ms)`,
      `Step/Rend: ${m.fixedMs.toFixed(2)} / ${m.renderMs.toFixed(2)} ms`,
      `Viewport:  ${vp.renderWidth}x${vp.renderHeight} (dpr ${vp.pixelRatio.toFixed(2)})`,
      `Draw/Tris: ${calls} / ${triangles.toLocaleString()}`,
      `Assets:    ${tracked.textures} tex, ${tracked.materials} mat, ${tracked.models} glb`,
    ].join('\n')
  }

  dispose(): void {
    if (this.timer !== null) {
      clearInterval(this.timer)
      this.timer = null
    }
    this.root.remove()
  }
}
