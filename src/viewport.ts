export function viewport(width: number, height: number, pixelRatio: number) {
  return {
    width: Math.max(1, width),
    height: Math.max(1, height),
    pixelRatio: Math.min(pixelRatio, 2),
  }
}
