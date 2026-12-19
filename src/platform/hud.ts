import { beacons, radius, type World } from '../game/world'

function element(id: string) {
  const node = document.getElementById(id)
  if (!node) throw new Error(`Missing #${id}`)
  return node
}

function place(node: HTMLElement, x: number, z: number) {
  node.style.left = `${50 + (x * 46) / radius}%`
  node.style.top = `${50 + (z * 46) / radius}%`
}

export function createHud(backend: string, signal: AbortSignal, reset: () => void) {
  element('backend').textContent = backend
  element('reset').addEventListener('click', reset, { signal })
  const radar = element('radar')
  const player = element('player')
  const score = element('score')
  const complete = element('complete')
  const markers = beacons.map(({ x, z }) => {
    const node = document.createElement('i')
    place(node, x, z)
    radar.append(node)
    return node
  })
  signal.addEventListener(
    'abort',
    () => {
      for (const marker of markers) marker.remove()
    },
    { once: true },
  )
  let count = -1
  return (world: World) => {
    place(player, world.x, world.z)
    player.style.transform = `translate(-50%,-50%) rotate(${-world.yaw}rad)`
    if (world.collected.size === count) return
    count = world.collected.size
    score.textContent = `${count} / ${beacons.length}`
    complete.hidden = count !== beacons.length
    markers.forEach((marker, i) => {
      marker.hidden = world.collected.has(i)
    })
  }
}
