export const tick = 1 / 60

// Bound catch-up work on slow frames. The remainder drives visual interpolation.
export function createClock() {
  let remainder = 0
  return (elapsed: number, update: (dt: number) => void) => {
    remainder += Math.min(Math.max(0, elapsed), 0.1)
    while (remainder >= tick) {
      update(tick)
      remainder -= tick
    }
    return remainder / tick
  }
}
