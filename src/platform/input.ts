const bindings = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
}
type Direction = keyof typeof bindings

export function createInput(signal: AbortSignal, reset: () => void) {
  const keys = new Set<string>()
  const touches = new Map<number, string>()
  const supported = new Set(Object.values(bindings).flat())
  const pressed = (direction: Direction) =>
    Number(
      bindings[direction].some((key) => keys.has(key)) || [...touches.values()].includes(direction),
    )
  const clear = () => {
    keys.clear()
    touches.clear()
  }
  window.addEventListener('blur', clear, { signal })
  document.addEventListener('visibilitychange', clear, { signal })
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === 'KeyR' && !event.repeat) reset()
      if (supported.has(event.code)) {
        event.preventDefault()
        keys.add(event.code)
      }
    },
    { signal },
  )
  window.addEventListener('keyup', (event) => keys.delete(event.code), { signal })
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-direction]')) {
    button.addEventListener(
      'pointerdown',
      (event) => {
        button.setPointerCapture(event.pointerId)
        touches.set(event.pointerId, button.dataset.direction ?? '')
      },
      { signal },
    )
    button.addEventListener('lostpointercapture', (event) => touches.delete(event.pointerId), {
      signal,
    })
  }
  return () => ({ x: pressed('right') - pressed('left'), z: pressed('down') - pressed('up') })
}
