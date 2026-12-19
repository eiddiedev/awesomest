export interface DeviceLostBannerOptions {
  reason: string
  message: string
  isWebGPU: boolean
  onReloadWebGL?: () => void
  onReload?: () => void
  onDismiss?: () => void
}

const CLOSE_ICON_PATH = 'M6 6l12 12m0-12L6 18'
const WARN_ICON_PATH = 'M12 3 2.5 19.5h19L12 3zm0 6.5v4.5m0 3h.01'

function createSvgIcon(d: string, size = 18): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('width', String(size))
  svg.setAttribute('height', String(size))
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.8')
  svg.setAttribute('stroke-linecap', 'round')
  svg.setAttribute('stroke-linejoin', 'round')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(ns, 'path')
  path.setAttribute('d', d)
  svg.append(path)
  return svg
}

/** 构造强制切换至 WebGL 2 后端的重载 URL，保留现有查询参数与 hash。 */
export function buildWebGLReloadUrl(href: string = globalThis.location?.href ?? ''): string {
  const base = href || 'http://localhost/'
  const url = new URL(base)
  url.searchParams.set('backend', 'webgl')
  return url.toString()
}

export class DeviceLostBanner {
  private el: HTMLDivElement | null = null
  private onKeydown: ((e: KeyboardEvent) => void) | null = null
  private onDismissCallback: (() => void) | undefined

  show(options: DeviceLostBannerOptions): () => void {
    this.dismiss(false)
    this.onDismissCallback = options.onDismiss

    const banner = document.createElement('div')
    banner.className = 'device-lost-banner'
    banner.setAttribute('role', 'alert')
    banner.setAttribute('aria-live', 'assertive')

    const body = document.createElement('div')
    body.className = 'device-lost-banner__body'

    const badge = document.createElement('span')
    badge.className = 'device-lost-banner__icon'
    badge.append(createSvgIcon(WARN_ICON_PATH, 20))

    const copy = document.createElement('div')
    copy.className = 'device-lost-banner__copy'

    const title = document.createElement('strong')
    title.className = 'device-lost-banner__title'
    title.textContent = options.isWebGPU ? 'WebGPU 渲染上下文已丢失' : 'WebGL 2 渲染上下文已丢失'

    const desc = document.createElement('p')
    desc.className = 'device-lost-banner__desc'
    const parts = [
      options.message.trim(),
      options.reason.trim() ? `原因：${options.reason.trim()}` : '',
    ].filter(Boolean)
    desc.textContent = parts.join(' · ') || '图形设备被系统重置或内存不足，请重新加载以恢复画面。'

    copy.append(title, desc)
    body.append(badge, copy)

    const actions = document.createElement('div')
    actions.className = 'device-lost-banner__actions'

    const handleReloadWebGL =
      options.onReloadWebGL ??
      (() => {
        globalThis.location?.assign(buildWebGLReloadUrl())
      })
    const handleReload =
      options.onReload ??
      (() => {
        globalThis.location?.reload()
      })

    if (options.isWebGPU) {
      const webglBtn = document.createElement('button')
      webglBtn.type = 'button'
      webglBtn.className = 'device-lost-banner__btn device-lost-banner__btn--primary'
      webglBtn.textContent = '切换至 WebGL 2 模式重载'
      webglBtn.addEventListener('click', handleReloadWebGL)
      actions.append(webglBtn)

      const reloadBtn = document.createElement('button')
      reloadBtn.type = 'button'
      reloadBtn.className = 'device-lost-banner__btn device-lost-banner__btn--secondary'
      reloadBtn.textContent = '重新加载页面'
      reloadBtn.addEventListener('click', handleReload)
      actions.append(reloadBtn)
    } else {
      const reloadBtn = document.createElement('button')
      reloadBtn.type = 'button'
      reloadBtn.className = 'device-lost-banner__btn device-lost-banner__btn--primary'
      reloadBtn.textContent = '重新加载页面'
      reloadBtn.addEventListener('click', handleReload)
      actions.append(reloadBtn)
    }

    const closeBtn = document.createElement('button')
    closeBtn.type = 'button'
    closeBtn.className = 'device-lost-banner__close'
    closeBtn.setAttribute('aria-label', '关闭提示')
    closeBtn.title = '关闭提示'
    closeBtn.append(createSvgIcon(CLOSE_ICON_PATH, 16))
    closeBtn.addEventListener('click', () => this.dismiss(true))

    banner.append(body, actions, closeBtn)
    document.body.append(banner)
    this.el = banner

    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.dismiss(true)
      }
    }
    this.onKeydown = onKeydown
    window.addEventListener('keydown', onKeydown)

    return () => this.dismiss(false)
  }

  dismiss(notify = false): void {
    if (this.onKeydown) {
      window.removeEventListener('keydown', this.onKeydown)
      this.onKeydown = null
    }
    if (this.el) {
      this.el.remove()
      this.el = null
    }
    const cb = this.onDismissCallback
    this.onDismissCallback = undefined
    if (notify) cb?.()
  }

  dispose(): void {
    this.dismiss(false)
  }
}

let activeBanner: DeviceLostBanner | null = null

/** 展示全局唯一的设备丢失恢复横幅，返回用于关闭/销毁的清理函数。 */
export function showDeviceLostBanner(options: DeviceLostBannerOptions): () => void {
  if (!activeBanner) activeBanner = new DeviceLostBanner()
  const instance = activeBanner
  return instance.show(options)
}
