export interface ViewportSize {
  cssWidth: number
  cssHeight: number
  renderWidth: number
  renderHeight: number
  pixelRatio: number
  aspect: number
}

export interface ViewportOptions {
  dprCap?: number
  pixelBudget?: number
  minScale?: number
}

export function computeViewport(
  cssWidth: number,
  cssHeight: number,
  devicePixelRatio: number,
  options: ViewportOptions = {},
): ViewportSize {
  const safeWidth = Math.max(1, Math.round(cssWidth))
  const safeHeight = Math.max(1, Math.round(cssHeight))
  const dprCap = options.dprCap ?? 2
  const minScale = options.minScale ?? 1
  const pixelBudget = options.pixelBudget ?? 3_072_000

  const baseScale = Math.min(Math.max(devicePixelRatio, minScale), dprCap)
  const budgetScale = Math.sqrt(pixelBudget / (safeWidth * safeHeight))
  const pixelRatio = Math.max(0.5, Math.min(baseScale, budgetScale))

  return {
    cssWidth: safeWidth,
    cssHeight: safeHeight,
    renderWidth: Math.max(1, Math.round(safeWidth * pixelRatio)),
    renderHeight: Math.max(1, Math.round(safeHeight * pixelRatio)),
    pixelRatio,
    aspect: safeWidth / safeHeight,
  }
}
